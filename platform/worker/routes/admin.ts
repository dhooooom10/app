import { dailyRoom, FREE_DAY, onFree } from "../lib/capacity";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { isVatNumber, normalizeCode, type PlanLimits } from "../../shared/billing";
import { INVOICE_SQL, refund, settle, toInvoiceDoc } from "../billing/core";
import { PaymentError, provider } from "../billing/provider";
import type { HonoEnv } from "../env";
import { FREE, GRACE, limitsOf, monthStart, subscriptionOf, toPlan, usage } from "../lib/plan";
import { saveSeller, sellerOf } from "../lib/settings";
import { redact } from "../lib/redact";
import { AppError, auditRaw, body, DAY, id, notFound } from "../lib/util";
import { isPlatformAdmin, signupsOpen } from "./auth";
import { toSub } from "./billing";

// لوحة مالك المنصة. كل استعلام هنا يقرأ أعداداً وحالات فقط: لا أسماء مستلمين ولا أرقامهم ولا نصوص رسائل ولا أسماء حملات.

type C = Context<HonoEnv>;
const log = (c: C, action: string, target?: string | null, meta?: unknown) =>
  c.env.DB.prepare("INSERT INTO admin_logs VALUES (?,?,?,?,?,?)").bind(id(), c.get("adminEmail"), action, target ?? null, meta ? JSON.stringify(meta) : null, Date.now()).run();
const paging = (c: C, size = 50) => { const page = Math.max(1, Math.floor(Number(c.req.query("page")) || 1)); return { size, offset: (page - 1) * size }; };
const like = (s: string) => `%${s.trim().toLowerCase().replace(/[\\%_]/g, "\\$&")}%`;

const lim = z.number().int().min(0).max(1_000_000_000);
const planInput = z.object({
  nameAr: z.string().trim().min(1).max(40), nameEn: z.string().trim().min(1).max(40), descriptionAr: z.string().trim().max(120), descriptionEn: z.string().trim().max(120),
  priceMonth: z.number().int().min(100).max(100_000_000).nullable(), priceYear: z.number().int().min(100).max(100_000_000).nullable(),
  public: z.boolean(), active: z.boolean(), sort: z.number().int().min(0).max(999),
  limits: z.object({ users: lim.min(1), numbers: lim.min(1), contacts: lim, messages_per_month: lim, campaigns_per_month: lim.nullable(), storage_mb: lim, scheduling: z.boolean(), ai_per_month: lim }) satisfies z.ZodType<PlanLimits>,
});
const couponInput = z.object({
  name: z.string().trim().min(1).max(80), kind: z.enum(["percent", "fixed"]), value: z.number().int().min(1).max(100_000_000),
  startsAt: z.number().int().nullable(), endsAt: z.number().int().nullable(), maxCustomers: z.number().int().min(1).nullable(), cycles: z.number().int().min(1).max(120).nullable(),
  minAmount: z.number().int().min(0), planIds: z.array(z.string().max(40)).min(1).nullable(), restricted: z.boolean(), active: z.boolean(),
  targets: z.array(z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("tenant"), value: z.string().max(40) }),
    z.object({ kind: z.literal("email"), value: z.string().trim().toLowerCase().pipe(z.email().max(200)) }),
    z.object({ kind: z.literal("phone"), value: z.string().transform((v) => v.replace(/\D/g, "").replace(/^00/, "").replace(/^0(5\d{8})$/, "966$1")).pipe(z.string().regex(/^\d{8,15}$/)) }),
  ])).max(500),
}).refine((b) => b.kind === "fixed" || b.value <= 100, { path: ["value"] })
  .refine((b) => !b.restricted || b.targets.length > 0, { path: ["targets"] })
  .refine((b) => !b.startsAt || !b.endsAt || b.startsAt < b.endsAt, { path: ["endsAt"] });
type CouponIn = z.infer<typeof couponInput>;
const couponCols = (b: CouponIn) => [b.name, b.kind, b.value, b.startsAt, b.endsAt, b.maxCustomers, b.cycles, b.minAmount, b.planIds && JSON.stringify(b.planIds), Number(b.restricted), Number(b.active)];
const targetRows = (c: C, cid: string, b: CouponIn) => b.restricted ? [c.env.DB.prepare(
  "INSERT OR IGNORE INTO coupon_targets SELECT ?, json_extract(value,'$.kind'), json_extract(value,'$.value') FROM json_each(?)").bind(cid, JSON.stringify(b.targets))] : [];
const planCols = (b: z.infer<typeof planInput>) => [b.nameAr, b.nameEn, b.descriptionAr, b.descriptionEn, b.priceMonth, b.priceYear, Number(b.public), Number(b.active), b.sort, JSON.stringify(b.limits)];

// آخر مدة سارية أو منتهية لكل عميل
const LAST_SUB = "SELECT tenant_id, plan_id, ends_at, amount, order_id, ROW_NUMBER() OVER (PARTITION BY tenant_id ORDER BY ends_at DESC) rn FROM subscriptions WHERE status='active' AND starts_at<=?1";
const STATE = `CASE WHEN s.ends_at IS NULL THEN 'free' WHEN s.ends_at>?1 THEN 'active' WHEN s.ends_at>?1-${GRACE} THEN 'grace' ELSE 'expired' END`;
const OWNER = "(SELECT u.email FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.tenant_id=t.id AND m.role='owner' LIMIT 1)";

export const admin = new Hono<HonoEnv>()
  .use(async (c, next) => {
    const u = await c.env.DB.prepare("SELECT email, email_verified_at FROM users WHERE id=?").bind(c.get("auth").userId).first<any>();
    if (!isPlatformAdmin(c.env, u)) throw notFound(); // لا نكشف وجود اللوحة لغير المالك
    c.set("adminEmail", u.email);
    await next();
  })
  .get("/overview", async (c) => {
    const db = c.env.DB, now = Date.now(), ms = monthStart(now);
    const d = new Date(now), from = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 11, 1);
    const live = provider.mode(c.env) === "test" ? 0 : 1; // في وضع الاختبار تظهر المدفوعات التجريبية بوصفها كذلك
    const net = "SUM(CASE WHEN type='credit_note' THEN -total ELSE total END)";
    const [t, s, rev, series, msg, q, lastHook, vis, seller, room] = await Promise.all([
      db.prepare("SELECT COUNT(*) total, COALESCE(SUM(status='suspended'),0) suspended, COALESCE(SUM(EXISTS (SELECT 1 FROM campaigns k WHERE k.tenant_id=t.id AND k.started_at>=?)),0) active FROM tenants t").bind(now - 30 * DAY).first<any>(),
      db.prepare(`SELECT COALESCE(SUM(st='active' AND order_id IS NOT NULL),0) paid, COALESCE(SUM(st='active' AND order_id IS NULL),0) granted, COALESCE(SUM(st='grace'),0) grace, COALESCE(SUM(st='expired'),0) expired
        FROM (SELECT s.order_id, ${STATE} st FROM (${LAST_SUB}) s WHERE s.rn=1)`).bind(now).first<any>(),
      db.prepare(`SELECT COALESCE(${net},0) n FROM invoices WHERE live=? AND issued_at>=?`).bind(live, ms).first<any>(),
      db.prepare(`SELECT strftime('%Y-%m',issued_at/1000,'unixepoch') m, ${net} n FROM invoices WHERE live=? AND issued_at>=? GROUP BY m`).bind(live, from).all<any>(),
      db.prepare("SELECT COUNT(*) total, COALESCE(SUM(accepted_at>=?),0) month FROM campaign_messages WHERE accepted_at IS NOT NULL").bind(ms).first<any>(),
      db.prepare(`SELECT COUNT(*) numbers, COALESCE(SUM(a.status<>'connected'),0) disconnected, COALESCE(SUM(a.status='connected' AND n.quality='GREEN'),0) green, COALESCE(SUM(a.status='connected' AND n.quality='YELLOW'),0) yellow, COALESCE(SUM(a.status='connected' AND n.quality='RED'),0) red
        FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id`).first<any>(),
      db.prepare("SELECT value FROM settings WHERE key='payment_webhook_at'").first<any>(),
      db.prepare("SELECT COUNT(*) n FROM integration_logs WHERE created_at>=?").bind(now - DAY).first<any>(), sellerOf(c.env), dailyRoom(c.env),
    ]);
    const by = new Map(series.results.map((r) => [r.m, r.n]));
    const e = c.env;
    return c.json({
      customers: t, subscriptions: s, revenueMonth: rev.n, live: !!live, messages: msg, whatsapp: q, errors24h: vis.n,
      today: onFree(c.env) ? { left: room.messages, max: FREE_DAY.writes / FREE_DAY.message } : null,
      revenue: Array.from({ length: 12 }, (_, i) => { const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 11 + i, 1)).toISOString().slice(0, 7); return { month: m, total: by.get(m) ?? 0 }; }),
      setup: {
        meta: (["META_APP_ID", "META_CONFIG_ID", "META_APP_SECRET", "META_WEBHOOK_VERIFY_TOKEN", "TOKEN_KEY"] as const).every((k) => e[k]),
        payments: provider.mode(e), paymentWebhookAt: lastHook ? Number(lastHook.value) : null, seller: !!seller.nameAr, mail: !!(e.RESEND_API_KEY && e.MAIL_FROM && !e.MAIL_FROM.includes("resend.dev")), signups: signupsOpen(e),
      },
    });
  })

  // ————— العملاء —————
  .get("/customers", async (c) => {
    const { size, offset } = paging(c), now = Date.now();
    const q = c.req.query("q") ?? "", state = c.req.query("state") ?? "";
    const from = `FROM tenants t LEFT JOIN (${LAST_SUB}) s ON s.tenant_id=t.id AND s.rn=1 LEFT JOIN plans p ON p.id=s.plan_id
      WHERE (?2='' OR lower(t.name) LIKE ?3 ESCAPE '\\' OR t.id=?2 OR EXISTS (SELECT 1 FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.tenant_id=t.id AND m.role='owner' AND u.email LIKE ?3 ESCAPE '\\'))
        AND (?4='' OR (?4='suspended' AND t.status='suspended') OR ${STATE}=?4)`;
    const args = [now, q.trim(), like(q), state];
    const [rows, n] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`SELECT t.id, t.name, t.kind, t.status, t.created_at createdAt, ${OWNER} email, p.name_ar planAr, p.name_en planEn, s.ends_at endsAt, ${STATE} state,
        (SELECT COUNT(*) FROM campaign_messages m WHERE m.tenant_id=t.id AND m.accepted_at>=?7) messages ${from} ORDER BY t.created_at DESC LIMIT ?5 OFFSET ?6`).bind(...args, size, offset, monthStart(now)),
      c.env.DB.prepare(`SELECT COUNT(*) n ${from}`).bind(...args),
    ]);
    return c.json({ items: rows!.results, total: n!.results[0].n, size });
  })
  .get("/customers/:id", async (c) => {
    const t = c.req.param("id"), db = c.env.DB;
    const row = await db.prepare(`SELECT t.id, t.name, t.kind, t.status, t.country, t.created_at createdAt, ${OWNER} email FROM tenants t WHERE t.id=?`).bind(t).first<any>();
    if (!row) throw notFound();
    const [subs, orders, numbers, logs] = await db.batch<any>([
      db.prepare("SELECT s.*, p.name_ar, p.name_en FROM subscriptions s JOIN plans p ON p.id=s.plan_id WHERE s.tenant_id=? ORDER BY s.created_at DESC LIMIT 50").bind(t),
      db.prepare(`${ORDERS} WHERE o.tenant_id=? ORDER BY o.created_at DESC LIMIT 50`).bind(t),
      db.prepare(`${NUMBERS} WHERE n.tenant_id=?2 ORDER BY n.created_at`).bind(Date.now() - 30 * DAY, t),
      db.prepare("SELECT id, source, message, created_at createdAt FROM integration_logs WHERE tenant_id=? ORDER BY created_at DESC LIMIT 20").bind(t),
    ]);
    const s = await subscriptionOf(c.env, t);
    const free = s.current ? null : await db.prepare("SELECT limits FROM plans WHERE id=?").bind(FREE).first<any>();
    return c.json({
      ...row, state: s.state, used: await usage(c.env, t), limits: limitsOf(s.current?.limits ?? free.limits), history: subs!.results.map((r) => ({ ...toSub(r), note: r.note })),
      orders: orders!.results, numbers: numbers!.results, logs: logs!.results.map((l) => ({ ...l, message: redact(l.message) })),
    });
  })
  .post("/customers/:id/status", async (c) => {
    const b = await body(c, z.object({ status: z.enum(["active", "suspended"]), reason: z.string().trim().max(300) })), t = c.req.param("id");
    if (b.status === "suspended" && t === c.get("auth").tenantId) throw new AppError("own_account", 409);
    const r = await c.env.DB.prepare("UPDATE tenants SET status=? WHERE id=?").bind(b.status, t).run();
    if (!r.meta.changes) throw notFound();
    await log(c, `customer.${b.status}`, t, { reason: b.reason });
    await auditRaw(c.env, t, null, `platform.${b.status}`);
    return c.json({ ok: true });
  })
  // اتفاق خاص أو تعويض: اشتراك يمنحه المالك دون دفع إلكتروني، ويحل محل الحالي
  .post("/customers/:id/grant", async (c) => {
    const b = await body(c, z.object({ planId: z.string().max(40), endsAt: z.number().int(), note: z.string().trim().max(300) })), t = c.req.param("id"), now = Date.now();
    if (b.endsAt < now + DAY || b.endsAt > now + 3700 * DAY) throw new AppError("invalid_input", 422, ["endsAt"]);
    const p = await c.env.DB.prepare("SELECT limits FROM plans WHERE id=? AND id<>?").bind(b.planId, FREE).first<any>();
    if (!p || !(await c.env.DB.prepare("SELECT 1 FROM tenants WHERE id=?").bind(t).first())) throw notFound();
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE subscriptions SET status='replaced', ends_at=MIN(ends_at,MAX(starts_at,?)) WHERE tenant_id=? AND status='active'").bind(now, t),
      c.env.DB.prepare("INSERT INTO subscriptions (id,tenant_id,plan_id,period,limits,amount,starts_at,ends_at,note,created_at) VALUES (?,?,?,'custom',?,0,?,?,?,?)").bind(id(), t, b.planId, p.limits, now, b.endsAt, b.note, now),
    ]);
    await log(c, "subscription.granted", t, { plan: b.planId, endsAt: b.endsAt, note: b.note });
    await auditRaw(c.env, t, null, "platform.granted");
    return c.json({ ok: true });
  })

  // ————— الباقات —————
  .get("/plans", async (c) => {
    const r = await c.env.DB.prepare(`SELECT p.*, (SELECT COUNT(DISTINCT tenant_id) FROM subscriptions s WHERE s.plan_id=p.id AND s.status='active' AND s.ends_at>?) n FROM plans p ORDER BY p.active DESC, p.sort, p.price_month`).bind(Date.now()).all<any>();
    return c.json(r.results.map((p) => ({ ...toPlan(p), subscribers: p.n })));
  })
  .post("/plans", async (c) => {
    const b = await body(c, planInput), pid = id();
    await c.env.DB.prepare("INSERT INTO plans (id,name_ar,name_en,description_ar,description_en,price_month,price_year,public,active,sort,limits) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(pid, ...planCols(b)).run();
    await log(c, "plan.created", pid, { name: b.nameAr });
    return c.json({ id: pid }, 201);
  })
  .put("/plans/:id", async (c) => {
    const b = await body(c, planInput), pid = c.req.param("id");
    if (pid === FREE) Object.assign(b, { priceMonth: null, priceYear: null, active: true });
    const r = await c.env.DB.prepare("UPDATE plans SET name_ar=?,name_en=?,description_ar=?,description_en=?,price_month=?,price_year=?,public=?,active=?,sort=?,limits=? WHERE id=?").bind(...planCols(b), pid).run();
    if (!r.meta.changes) throw notFound();
    await log(c, "plan.updated", pid, { name: b.nameAr, month: b.priceMonth, year: b.priceYear });
    return c.json({ ok: true });
  })

  // ————— القسائم —————
  .get("/coupons", async (c) => {
    const [k, tg] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`SELECT k.*, COUNT(DISTINCT CASE WHEN r.status='used' THEN r.tenant_id END) customers, COALESCE(SUM(r.status='used'),0) uses, COALESCE(SUM(CASE WHEN r.status='used' THEN r.amount END),0) saved
        FROM coupons k LEFT JOIN coupon_redemptions r ON r.coupon_id=k.id GROUP BY k.id ORDER BY k.created_at DESC LIMIT 500`),
      c.env.DB.prepare("SELECT g.*, t.name FROM coupon_targets g LEFT JOIN tenants t ON g.kind='tenant' AND t.id=g.value"),
    ]);
    return c.json(k!.results.map((r) => ({
      id: r.id, code: r.code, name: r.name, kind: r.kind, value: r.value, startsAt: r.starts_at, endsAt: r.ends_at, maxCustomers: r.max_customers, cycles: r.cycles, minAmount: r.min_amount,
      planIds: r.plan_ids ? JSON.parse(r.plan_ids) : null, restricted: !!r.restricted, active: !!r.active, customers: r.customers, uses: r.uses, saved: r.saved,
      targets: tg!.results.filter((x) => x.coupon_id === r.id).map((x) => ({ kind: x.kind, value: x.value, name: x.name })),
    })));
  })
  .post("/coupons", async (c) => {
    const raw: any = await c.req.json().catch(() => null);
    const code = z.string().transform(normalizeCode).pipe(z.string().regex(/^[\p{L}\p{N}_-]{3,30}$/u)).safeParse(raw?.code);
    if (!code.success) throw new AppError("invalid_input", 422, ["code"]);
    const b = await body(c, couponInput), cid = id();
    if (await c.env.DB.prepare("SELECT 1 FROM coupons WHERE code=?").bind(code.data).first()) throw new AppError("coupon_exists", 409);
    await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO coupons (id,code,name,kind,value,starts_at,ends_at,max_customers,cycles,min_amount,plan_ids,restricted,active,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(cid, code.data, ...couponCols(b), Date.now()),
      ...targetRows(c, cid, b),
    ]);
    await log(c, "coupon.created", cid, { code: code.data, kind: b.kind, value: b.value });
    return c.json({ id: cid }, 201);
  })
  .put("/coupons/:id", async (c) => {
    const b = await body(c, couponInput), cid = c.req.param("id");
    if (!(await c.env.DB.prepare("SELECT 1 FROM coupons WHERE id=?").bind(cid).first())) throw notFound();
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE coupons SET name=?,kind=?,value=?,starts_at=?,ends_at=?,max_customers=?,cycles=?,min_amount=?,plan_ids=?,restricted=?,active=? WHERE id=?").bind(...couponCols(b), cid),
      c.env.DB.prepare("DELETE FROM coupon_targets WHERE coupon_id=?").bind(cid), ...targetRows(c, cid, b),
    ]);
    await log(c, "coupon.updated", cid, { kind: b.kind, value: b.value, active: b.active });
    return c.json({ ok: true });
  })
  .get("/coupons/:id/redemptions", async (c) => {
    const r = await c.env.DB.prepare("SELECT r.order_id id, r.amount, r.status, r.created_at createdAt, t.id tenantId, t.name FROM coupon_redemptions r JOIN tenants t ON t.id=r.tenant_id WHERE r.coupon_id=? ORDER BY r.created_at DESC LIMIT 500").bind(c.req.param("id")).all();
    return c.json(r.results);
  })

  // ————— المدفوعات والفواتير —————
  .get("/orders", async (c) => {
    const { size, offset } = paging(c), st = c.req.query("status") ?? "";
    // «فاشل»: طلب غير مدفوع فيه محاولة دفع مرفوضة
    const w = "WHERE (?1='' OR (?1='failed' AND o.paid_at IS NULL AND EXISTS (SELECT 1 FROM payments f WHERE f.order_id=o.id AND f.status='failed')) OR (?1<>'failed' AND o.status=?1))";
    const [rows, n] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`${ORDERS} ${w} ORDER BY o.created_at DESC LIMIT ?2 OFFSET ?3`).bind(st, size, offset),
      c.env.DB.prepare(`SELECT COUNT(*) n FROM orders o ${w}`).bind(st),
    ]);
    return c.json({ items: rows!.results, total: n!.results[0].n, size });
  })
  .post("/orders/:id/check", async (c) => {
    try { return c.json(await settle(c.env, c.req.param("id"))); }
    catch (e) { throw e instanceof PaymentError ? new AppError("payment_gateway", 502) : e; }
  })
  .post("/orders/:id/refund", async (c) => {
    const b = await body(c, z.object({ amount: z.number().int().min(1), reason: z.string().trim().min(1).max(300) })), oid = c.req.param("id");
    await log(c, "payment.refund_requested", oid, b); // يُسجَّل قبل التنفيذ حتى يبقى أثره إن انقطع الاتصال
    try { await refund(c.env, oid, b.amount); }
    catch (e) { throw e instanceof PaymentError ? new AppError("payment_gateway", 502) : e; }
    return c.json({ ok: true });
  })
  .get("/invoices", async (c) => {
    const { size, offset } = paging(c, Math.min(1000, Math.max(1, Number(c.req.query("size")) || 50)));
    const [rows, n] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`${INVOICE_SQL} ORDER BY i.issued_at DESC, i.seq DESC LIMIT ? OFFSET ?`).bind(size, offset), c.env.DB.prepare("SELECT COUNT(*) n FROM invoices"),
    ]);
    return c.json({ items: rows!.results.map(toInvoiceDoc), total: n!.results[0].n, size });
  })
  .get("/invoices/:id", async (c) => {
    const r = await c.env.DB.prepare(`${INVOICE_SQL} WHERE i.id=?`).bind(c.req.param("id")).first();
    if (!r) throw notFound();
    return c.json(toInvoiceDoc(r));
  })

  // ————— واتساب والسجلات والإعدادات —————
  .get("/whatsapp", async (c) => {
    const r = await c.env.DB.prepare(`${NUMBERS} ORDER BY (a.status<>'connected') DESC, CASE n.quality WHEN 'RED' THEN 0 WHEN 'YELLOW' THEN 1 ELSE 2 END, n.created_at DESC LIMIT 500`).bind(Date.now() - 30 * DAY).all();
    return c.json(r.results);
  })
  .get("/logs", async (c) => {
    const [i, a] = await c.env.DB.batch<any>([
      c.env.DB.prepare("SELECT l.id, l.source, l.message, l.created_at createdAt, l.tenant_id tenantId, t.name FROM integration_logs l LEFT JOIN tenants t ON t.id=l.tenant_id ORDER BY l.created_at DESC LIMIT 200"),
      c.env.DB.prepare("SELECT l.id, l.user_email email, l.action, l.target, l.meta, l.created_at createdAt, t.name FROM admin_logs l LEFT JOIN tenants t ON t.id=l.target ORDER BY l.created_at DESC LIMIT 200"),
    ]);
    return c.json({ integration: i!.results.map((l) => ({ ...l, message: redact(l.message) })), admin: a!.results.map((l) => ({ ...l, meta: l.meta ? JSON.parse(l.meta) : null })) });
  })
  .get("/settings", async (c) => c.json(await sellerOf(c.env)))
  .put("/settings", async (c) => {
    const s = z.string().trim();
    const b = await body(c, z.object({
      nameAr: s.min(2).max(120), nameEn: s.max(120), vatNumber: s.refine((v) => !v || isVatNumber(v)), crNumber: s.max(20), address: s.max(300), supportEmail: z.union([z.literal(""), z.email().max(200)]), vatRate: z.number().int().min(0).max(30),
    }).refine((v) => !v.vatRate || v.vatNumber, { path: ["vatNumber"] })); // لا ضريبة على الفاتورة دون رقم ضريبي
    await saveSeller(c.env, b);
    await log(c, "settings.updated", null, b);
    return c.json({ ok: true });
  });

const ORDERS = `SELECT o.id, o.tenant_id tenantId, t.name, p.name_ar planAr, p.name_en planEn, o.period, o.kind, o.list_amount list, o.discount, o.credit, o.amount, o.refunded, o.status, o.provider, o.live, o.created_at createdAt, o.paid_at paidAt, k.code coupon,
  (SELECT x.method FROM payments x WHERE x.order_id=o.id ORDER BY x.created_at DESC LIMIT 1) method, (SELECT x.message FROM payments x WHERE x.order_id=o.id AND x.status='failed' ORDER BY x.created_at DESC LIMIT 1) failure,
  (SELECT i.id FROM invoices i WHERE i.order_id=o.id AND i.type='invoice') invoiceId
  FROM orders o JOIN tenants t ON t.id=o.tenant_id JOIN plans p ON p.id=o.plan_id LEFT JOIN coupons k ON k.id=o.coupon_id`;
const NUMBERS = `SELECT n.id, n.tenant_id tenantId, t.name, n.display_phone phone, n.verified_name verifiedName, n.quality, n.status, a.status accountStatus, a.status_reason statusReason, a.limit_tier tier, n.synced_at syncedAt,
  (SELECT COUNT(*) FROM campaign_messages m JOIN campaigns c ON c.id=m.campaign_id WHERE c.number_id=n.id AND m.accepted_at>=?1) sent,
  (SELECT COUNT(*) FROM campaign_messages m JOIN campaigns c ON c.id=m.campaign_id WHERE c.number_id=n.id AND m.status='failed' AND m.failed_at>=?1) failed
  FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id JOIN tenants t ON t.id=n.tenant_id`;
