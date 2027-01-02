import { onFree } from "../lib/capacity";
import { addPeriod, discountOf, normalizeCode, payable, unusedCredit, vatInside, type Invoice, type Period, type Quote } from "../../shared/billing";
import type { AppEnv } from "../env";
import { notice } from "../lib/mail";
import { GRACE, subscriptionOf, toPlan } from "../lib/plan";
import { sellerOf } from "../lib/settings";
import { AppError, auditRaw, DAY, id, logIntegration, MINUTE, notFound } from "../lib/util";
import { PaymentError, provider, type ProviderInvoice } from "./provider";

const ORDER_TTL = 2 * 60 * MINUTE;

// ————— القسائم —————

/** أهلية القسيمة. الهوية تُثبت بحساب محدد، أو بريد مؤكد لمالك الحساب، أو رقم واتساب ربطه عبر Meta؛ لا باسم الجهة لأنه يُغيَّر بحرية. */
async function eligible(env: AppEnv, tenantId: string, couponId: string) {
  return !!(await env.DB.prepare(
    `SELECT 1 FROM coupon_targets t WHERE t.coupon_id=?1 AND (
       (t.kind='tenant' AND t.value=?2)
       OR (t.kind='email' AND t.value IN (SELECT u.email FROM users u JOIN memberships m ON m.user_id=u.id WHERE m.tenant_id=?2 AND m.role='owner' AND u.email_verified_at IS NOT NULL))
       OR (t.kind='phone' AND t.value IN (SELECT replace(replace(replace(replace(replace(n.display_phone,'+',''),' ',''),'-',''),'(',''),')','') FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id WHERE n.tenant_id=?2 AND a.status='connected'))
     ) LIMIT 1`).bind(couponId, tenantId).first());
}
async function checkCoupon(env: AppEnv, tenantId: string, k: any, planId: string, list: number, now: number) {
  const fail = (code: string, detail?: unknown): never => { throw new AppError(code, 422, detail); };
  if (!k || !k.active) fail("coupon_invalid");
  const u = await env.DB.prepare(
    `SELECT COALESCE(SUM(tenant_id=?2 AND status='used'),0) mine, COUNT(DISTINCT CASE WHEN tenant_id<>?2 THEN tenant_id END) others
     FROM coupon_redemptions WHERE coupon_id=?1 AND status IN ('used','reserved')`).bind(k.id, tenantId).first<{ mine: number; others: number }>();
  if (k.cycles !== null && u!.mine >= k.cycles) fail("coupon_used");
  // من بدأ خصماً متكرراً يكمله حتى لو انتهى العرض أو اكتمل عدده
  if (!u!.mine) {
    if (k.starts_at && k.starts_at > now) fail("coupon_not_started", { at: k.starts_at });
    if (k.ends_at && k.ends_at <= now) fail("coupon_expired");
    if (k.max_customers !== null && u!.others + k.gone >= k.max_customers) fail("coupon_exhausted");
  }
  if (k.restricted && !(await eligible(env, tenantId, k.id))) fail("coupon_not_eligible");
  if (k.plan_ids && !JSON.parse(k.plan_ids).includes(planId)) fail("coupon_plan");
  if (list < k.min_amount) fail("coupon_min", { min: k.min_amount });
  return discountOf(k, list);
}

// ————— التسعير —————

export async function quote(env: AppEnv, tenantId: string, planId: string, period: Period, code: string | null | undefined, now = Date.now()) {
  const { current, last, next, state } = await subscriptionOf(env, tenantId, now);
  if (next) throw new AppError("subscription_queued", 409, { startsAt: next.starts_at });
  const prow = await env.DB.prepare("SELECT * FROM plans WHERE id=? AND active=1").bind(planId).first<any>();
  const plan = prow && toPlan(prow);
  const list = plan && (period === "month" ? plan.priceMonth : plan.priceYear);
  if (!plan || !list || (!plan.public && current?.plan_id !== planId)) throw new AppError("plan_unavailable", 422);

  let kind: Quote["kind"] = "new", credit = 0;
  if (current) {
    if (current.plan_id === planId) kind = "renew";
    else {
      const monthly = (p: any) => p.price_month ?? (p.price_year ? p.price_year / 12 : null);
      const cur = monthly(await env.DB.prepare("SELECT price_month, price_year FROM plans WHERE id=?").bind(current.plan_id).first<any>());
      kind = state === "active" && cur !== null && monthly(prow) > cur ? "upgrade" : "change";
      // ما استُرد لا يُحتسب رصيداً مرة أخرى
      const back = kind === "upgrade" ? (await env.DB.prepare("SELECT refunded FROM orders WHERE id=?").bind(current.order_id).first<{ refunded: number }>())?.refunded ?? 0 : 0;
      if (kind === "upgrade") credit = unusedCredit({ amount: Math.max(0, current.amount - back), startsAt: current.starts_at, endsAt: current.ends_at }, now);
    }
  }
  let k: any = null, discount = 0;
  if (code) {
    k = await env.DB.prepare("SELECT * FROM coupons WHERE code=?").bind(normalizeCode(code)).first<any>();
    discount = await checkCoupon(env, tenantId, k, planId, list, now);
  } else if (code === undefined) {
    // خصم متكرر من اشتراك سابق: يُطبَّق تلقائياً ما بقيت له دورات
    k = await env.DB.prepare("SELECT k.* FROM coupon_redemptions r JOIN coupons k ON k.id=r.coupon_id WHERE r.tenant_id=? AND r.status='used' AND k.cycles IS NOT 1 ORDER BY r.created_at DESC LIMIT 1").bind(tenantId).first<any>();
    if (k) try { discount = await checkCoupon(env, tenantId, k, planId, list, now); } catch (e) { if (!(e instanceof AppError)) throw e; k = null; }
  }
  const total = payable(list, discount, credit);
  if (total === null) throw new AppError("credit_exceeds", 422, { credit });
  const { vatRate } = await sellerOf(env);
  const startsAt = kind === "upgrade" ? now : startAfter(last, now);
  const q: Quote = { planId, period, kind, list, discount, credit, total, vatRate, vat: vatInside(total, vatRate), coupon: k?.code ?? null, startsAt, endsAt: addPeriod(startsAt, period) };
  return { q, plan, couponId: (k?.id ?? null) as string | null, replaces: kind === "upgrade" ? (current.id as string) : null };
}
/** التجديد يكمل من نهاية المدة السابقة ما دامت سارية أو في المهلة، وإلا يبدأ الآن. */
const startAfter = (last: any, now: number) => (last && last.ends_at + GRACE > now ? last.ends_at : now);

// ————— الطلب والدفع —————

const release = (env: AppEnv, orderId: string) => env.DB.prepare("UPDATE coupon_redemptions SET status='released' WHERE order_id=? AND status='reserved'").bind(orderId);
async function close(env: AppEnv, orderId: string, status: "cancelled" | "expired") {
  await env.DB.batch([env.DB.prepare("UPDATE orders SET status=? WHERE id=? AND status='pending'").bind(status, orderId), release(env, orderId)]);
}

export async function checkout(env: AppEnv, a: { tenantId: string; userId: string }, planId: string, period: Period, code: string | null, expected: number) {
  const mode = provider.mode(env), seller = await sellerOf(env);
  if (!mode || !seller.nameAr) throw new AppError("payments_unavailable", 503);

  const open = await env.DB.prepare("SELECT * FROM orders WHERE tenant_id=? AND status='pending'").bind(a.tenantId).first<any>();
  if (open) {
    // قد يكون العميل دفع في تبويب آخر ولم يصلنا الإشعار بعد
    if ((await settle(env, open.id)).paid) throw new AppError("already_paid", 409);
    if (open.provider_ref) await provider.cancel(env, open.provider_ref).catch(async (e: PaymentError) => {
      if (e.ambiguous) throw new AppError("payment_gateway", 502);
      // رفض الإلغاء قد يعني أنها دُفعت في هذه اللحظة
      if ((await settle(env, open.id)).paid) throw new AppError("already_paid", 409);
      // وما دامت مفتوحة في البوابة يمكن أن تُدفع، فلا نحرر قسيمتها ولا نفتح غيرها
      if ((await provider.fetch(env, open.provider_ref)).status === "open") throw new AppError("payment_gateway", 502);
    });
    else if (open.created_at > Date.now() - MINUTE) throw new AppError("checkout_busy", 409);
    await close(env, open.id, "cancelled");
  }

  const { q, plan, couponId, replaces } = await quote(env, a.tenantId, planId, period, code);
  // السعر الذي وافق عليه العميل هو ما يُدفع؛ إن تغيّر نعرض الجديد أولاً
  if (q.total !== expected) throw new AppError("price_changed", 409);
  const oid = id(), now = Date.now(), free = q.total === 0;
  const st: D1PreparedStatement[] = [];
  if (couponId) st.push(env.DB.prepare(
    `INSERT INTO coupon_redemptions (order_id,coupon_id,tenant_id,amount,status,created_at)
     SELECT ?1,k.id,?2,?3,'reserved',?4 FROM coupons k WHERE k.id=?5 AND k.active=1
       AND (k.cycles IS NULL OR (SELECT COUNT(*) FROM coupon_redemptions r WHERE r.coupon_id=k.id AND r.tenant_id=?2 AND r.status IN ('used','reserved'))<k.cycles)
       AND (k.max_customers IS NULL OR EXISTS (SELECT 1 FROM coupon_redemptions r WHERE r.coupon_id=k.id AND r.tenant_id=?2 AND r.status='used')
            OR (SELECT COUNT(DISTINCT r.tenant_id) FROM coupon_redemptions r WHERE r.coupon_id=k.id AND r.tenant_id<>?2 AND r.status IN ('used','reserved'))+k.gone<k.max_customers)`).bind(oid, a.tenantId, q.discount, now, couponId));
  st.push(env.DB.prepare(
    `INSERT INTO orders (id,tenant_id,plan_id,period,kind,replaces,limits,list_amount,discount,credit,amount,vat_rate,coupon_id,provider,live,created_by,created_at,expires_at)
     SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18 WHERE ?13 IS NULL OR EXISTS (SELECT 1 FROM coupon_redemptions WHERE order_id=?1)`)
    .bind(oid, a.tenantId, planId, period, q.kind, replaces, JSON.stringify(plan.limits), q.list, q.discount, q.credit, q.total, q.vatRate, couponId, free ? "none" : provider.name, mode === "live" ? 1 : 0, a.userId, now, now + ORDER_TTL));
  const res = await env.DB.batch(st).catch((e) => { if (/UNIQUE/.test(String(e))) throw new AppError("checkout_busy", 409); throw e; });
  if (!res.at(-1)!.meta.changes) throw new AppError("coupon_exhausted", 422);
  if (free) { await activate(env, oid, null); return { orderId: oid, url: null }; }

  try {
    const inv = await provider.create(env, {
      orderId: oid, tenantId: a.tenantId, amount: q.total, description: `${plan.nameAr} | ${plan.nameEn}`, expiresAt: now + ORDER_TTL,
      successUrl: `${env.APP_URL}/billing?order=${oid}`, backUrl: `${env.APP_URL}/billing`,
    });
    await env.DB.prepare("UPDATE orders SET provider_ref=?, pay_url=? WHERE id=?").bind(inv.ref, inv.url, oid).run();
    return { orderId: oid, url: inv.url };
  } catch (e) {
    // إن أُنشئت الفاتورة ولم يصلنا الرد فلا أحد يملك رابطها، فلا خطر من تركها
    await close(env, oid, "cancelled");
    if (!(e instanceof PaymentError)) throw e;
    await logIntegration(env, a.tenantId, "moyasar.create", e.message, { status: e.status });
    throw new AppError("payment_gateway", 502);
  }
}

/** يفعّل اشتراك طلب مدفوع: الاشتراك والفاتورة والقسيمة في معاملة واحدة، ومرة واحدة مهما تكرر الاستدعاء. */
async function activate(env: AppEnv, orderId: string, method: string | null): Promise<boolean> {
  for (let i = 0; i < 4; i++) {
    const o = await env.DB.prepare("SELECT o.*, p.name_ar, p.name_en, t.name tname, t.vat_number, t.billing_address FROM orders o JOIN plans p ON p.id=o.plan_id JOIN tenants t ON t.id=o.tenant_id WHERE o.id=?").bind(orderId).first<any>();
    if (!o || o.paid_at) return false;
    const now = Date.now();
    const { current, last, next } = await subscriptionOf(env, o.tenant_id, now);
    const upgrade = o.kind === "upgrade" && current?.id === o.replaces && !next;
    const tail = next ?? last;
    const starts = upgrade ? now : startAfter(tail, now), ends = addPeriod(starts, o.period);
    const seller = await sellerOf(env), run = id();
    const per = o.period === "year" ? ["سنة", "1 year"] : ["شهر", "1 month"];
    const day = (t: number) => new Date(t).toISOString().slice(0, 10);
    const lines = [
      { ar: `باقة ${o.name_ar}، ${per[0]} (${day(starts)} – ${day(ends)})`, en: `${o.name_en} plan, ${per[1]} (${day(starts)} – ${day(ends)})`, amount: o.list_amount },
      ...(o.discount ? [{ ar: "خصم", en: "Discount", amount: -o.discount }] : []),
      ...(o.credit ? [{ ar: "رصيد المدة غير المستخدمة من الباقة السابقة", en: "Unused time on previous plan", amount: -o.credit }] : []),
    ];
    const round = o.amount - lines.reduce((s, l) => s + l.amount, 0);
    if (round) lines.push({ ar: "إعفاء ما دون الريال", en: "Rounding", amount: round });
    const mine = "FROM orders o WHERE o.id=?1 AND o.run=?2";
    const st = [
      // قفل تفاؤلي: إن تغيّرت اشتراكات العميل منذ القراءة نعيد الحساب
      env.DB.prepare(`UPDATE orders SET status='paid', paid_at=?3, run=?2 WHERE id=?1 AND paid_at IS NULL
        AND COALESCE((SELECT MAX(ends_at) FROM subscriptions WHERE tenant_id=orders.tenant_id AND status='active'),0)=?4`).bind(orderId, run, now, tail?.ends_at ?? 0),
      ...(upgrade ? [env.DB.prepare(`UPDATE subscriptions SET status='replaced', ends_at=?3 WHERE id=(SELECT o.replaces ${mine})`).bind(orderId, run, now)] : []),
      env.DB.prepare(`INSERT INTO subscriptions (id,tenant_id,plan_id,period,limits,amount,starts_at,ends_at,order_id,created_at)
        SELECT ?3,o.tenant_id,o.plan_id,o.period,o.limits,o.amount+o.credit,?4,?5,o.id,?6 ${mine}`).bind(orderId, run, id(), starts, ends, now),
      env.DB.prepare(`INSERT INTO invoices (id,live,seq,type,tenant_id,order_id,seller,buyer,lines,total,vat_rate,vat,method,issued_at)
        SELECT ?3,o.live,(SELECT COALESCE(MAX(seq),0)+1 FROM invoices WHERE live=o.live),'invoice',o.tenant_id,o.id,?4,?5,?6,o.amount,o.vat_rate,?7,?8,?9 ${mine}`)
        .bind(orderId, run, id(), JSON.stringify(seller), JSON.stringify({ name: o.tname, vatNumber: o.vat_number, address: o.billing_address }), JSON.stringify(lines), vatInside(o.amount, o.vat_rate), method ?? "", now),
      env.DB.prepare(`UPDATE coupon_redemptions SET status='used' WHERE order_id=(SELECT o.id ${mine})`).bind(orderId, run),
    ];
    const r = await env.DB.batch(st);
    if (!r[0]!.meta.changes) continue;
    await auditRaw(env, o.tenant_id, o.created_by, "billing.activated", orderId, { plan: o.plan_id, period: o.period, amount: o.amount });
    await notify(env, o.tenant_id, "paid", { ar: o.name_ar, en: o.name_en }, ends);
    return true;
  }
  throw new Error("activation_conflict");
}

/** المصدر الوحيد لتغيير حالة الدفع: يسأل البوابة عن الفاتورة ثم يطابقها ويطبق ما تغيّر. آمن للتكرار. */
export async function settle(env: AppEnv, orderId: string): Promise<{ paid: boolean }> {
  const o = await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(orderId).first<any>();
  if (!o) throw notFound();
  if (!o.provider_ref) return { paid: !!o.paid_at };
  const inv = await provider.fetch(env, o.provider_ref);
  await env.DB.prepare("UPDATE orders SET checked_at=? WHERE id=?").bind(Date.now(), o.id).run();
  await savePayments(env, o, inv);

  const p = inv.payments.find((x) => ["paid", "refunded", "voided"].includes(x.status));
  if (!o.paid_at && p?.status === "paid") {
    if (inv.currency !== "SAR" || inv.amount !== o.amount || p.amount !== o.amount || (inv.orderId && inv.orderId !== o.id)) {
      // يُغلق الطلب ويظهر في سجل المالك ليعالجه يدوياً
      if (o.status === "pending") await close(env, o.id, "cancelled");
      await logIntegration(env, o.tenant_id, "moyasar.mismatch", "paid invoice does not match the order; not activated", { order: o.id, expected: o.amount, got: p.amount, currency: inv.currency });
      return { paid: false };
    }
    await activate(env, o.id, p.method);
    return { paid: true };
  }
  if (o.paid_at && p && p.refunded > o.refunded) await creditNote(env, o, Math.min(p.refunded, o.amount), p.method);
  if (!o.paid_at && o.status === "pending") {
    if (inv.status === "closed") await close(env, o.id, "expired");
    else if (o.expires_at + 10 * MINUTE < Date.now()) { await provider.cancel(env, o.provider_ref).catch(() => {}); await close(env, o.id, "expired"); }
  }
  return { paid: !!o.paid_at };
}
async function savePayments(env: AppEnv, o: any, inv: ProviderInvoice) {
  if (!inv.payments.length) return;
  await env.DB.batch(inv.payments.slice(0, 30).map((p) => env.DB.prepare(
    `INSERT INTO payments (id,tenant_id,order_id,status,amount,refunded,method,message,created_at) VALUES (?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET status=excluded.status, refunded=excluded.refunded, method=excluded.method, message=excluded.message`)
    .bind(p.id, o.tenant_id, o.id, p.status, p.amount, p.refunded, p.method, p.message, p.createdAt)));
}
/** إشعار دائن بالفرق المسترد. الاسترداد الكامل ينهي الاشتراك، والجزئي لا يمسه. */
async function creditNote(env: AppEnv, o: any, refunded: number, method: string) {
  const delta = refunded - o.refunded, full = refunded >= o.amount, now = Date.now(), run = id();
  const mine = "FROM orders o WHERE o.id=?1 AND o.run=?2";
  await env.DB.batch([
    env.DB.prepare("UPDATE orders SET refunded=?3, run=?2, status=CASE WHEN ?4 THEN 'refunded' ELSE status END WHERE id=?1 AND refunded=?5").bind(o.id, run, refunded, full ? 1 : 0, o.refunded),
    env.DB.prepare(`INSERT INTO invoices (id,live,seq,type,related_id,tenant_id,order_id,seller,buyer,lines,total,vat_rate,vat,method,issued_at)
      SELECT ?3,i.live,(SELECT MAX(seq)+1 FROM invoices WHERE live=i.live),'credit_note',i.id,i.tenant_id,i.order_id,i.seller,i.buyer,?4,?5,i.vat_rate,?6,?7,?8
      FROM invoices i WHERE i.type='invoice' AND i.order_id=(SELECT o.id ${mine})`)
      .bind(o.id, run, id(), JSON.stringify([{ ar: full ? "استرداد كامل" : "استرداد جزئي", en: full ? "Full refund" : "Partial refund", amount: delta }]), delta, vatInside(delta, o.vat_rate), method, now),
    ...(full ? [env.DB.prepare(`UPDATE subscriptions SET status='refunded', ends_at=MIN(ends_at,MAX(starts_at,?3)) WHERE status='active' AND order_id=(SELECT o.id ${mine})`).bind(o.id, run, now)] : []),
  ]);
}

export async function refund(env: AppEnv, orderId: string, amount: number) {
  await settle(env, orderId);
  const o = await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(orderId).first<any>();
  const p = await env.DB.prepare("SELECT * FROM payments WHERE order_id=? AND status IN ('paid','refunded') ORDER BY created_at DESC LIMIT 1").bind(orderId).first<any>();
  if (!o.paid_at || !p || amount > o.amount - o.refunded) throw new AppError("refund_invalid", 422, { max: o.paid_at ? o.amount - o.refunded : 0 });
  try { await provider.refund(env, p.id, amount); }
  catch (e) {
    if (!(e instanceof PaymentError)) throw e;
    await logIntegration(env, o.tenant_id, "moyasar.refund", e.message, { order: o.id, status: e.status });
    // قد يكون الاسترداد نُفّذ رغم الخطأ: نقرأ الحقيقة من البوابة ولا نعيد المحاولة
    await settle(env, orderId).catch(() => {});
    const now = await env.DB.prepare("SELECT refunded FROM orders WHERE id=?").bind(orderId).first<any>();
    if (now.refunded === o.refunded) throw new AppError(e.ambiguous ? "refund_unknown" : "refund_rejected", 502, { message: e.message });
    return;
  }
  await settle(env, orderId);
}

export async function onWebhook(env: AppEnv, body: any): Promise<boolean> {
  const w = provider.webhook(env, body);
  if (!w) return false;
  await env.DB.prepare("INSERT INTO settings VALUES ('payment_webhook_at',?1) ON CONFLICT(key) DO UPDATE SET value=?1").bind(String(Date.now())).run();
  if (w.note) await logIntegration(env, null, "moyasar.webhook", w.note);
  if (w.ref) {
    const o = await env.DB.prepare("SELECT id FROM orders WHERE provider=? AND provider_ref=?").bind(provider.name, w.ref).first<{ id: string }>();
    if (o) await settle(env, o.id); // خطأ هنا يعيد 500 فتكرر Moyasar الإشعار
  }
  return true;
}

// ————— الدوري —————

/** شبكة أمان: يسأل عن الطلبات المعلقة إن ضاع الإشعار، ويغلق المنتهية. */
export async function reconcile(env: AppEnv, now = Date.now()) {
  const rows = (await env.DB.prepare("SELECT id, provider_ref, created_at FROM orders WHERE status='pending' AND created_at<? ORDER BY checked_at LIMIT ?").bind(now - 2 * MINUTE, onFree(env) ? 5 : 20).all<any>()).results;
  for (const o of rows) {
    if (!o.provider_ref) { await close(env, o.id, "cancelled"); continue; }
    await settle(env, o.id).catch((e) => console.error("reconcile_failed", o.id, String(e)));
  }
}

const STAGES = [ // [المرحلة، الشرط الزمني قبل/بعد النهاية]
  { n: 4, kind: "ended", at: GRACE }, { n: 3, kind: "grace", at: 0 }, { n: 2, kind: "tomorrow", at: -DAY }, { n: 1, kind: "week", at: -7 * DAY },
] as const;
export async function remind(env: AppEnv, now = Date.now()) {
  for (const s of STAGES) {
    // المدد القصيرة (أقل من 14 يوماً) لا تستحق تذكير الأسبوع. من جدّد لا يُذكَّر.
    const due = (await env.DB.prepare(
      `UPDATE subscriptions SET reminded=?1 WHERE id IN (SELECT s.id FROM subscriptions s WHERE s.status='active' AND s.reminded<?1 AND s.ends_at+?2<=?3 AND s.ends_at>?3-30*${DAY}
         AND (?1<>1 OR s.ends_at-s.starts_at>14*${DAY})
         AND NOT EXISTS (SELECT 1 FROM subscriptions n WHERE n.tenant_id=s.tenant_id AND n.status='active' AND n.ends_at>s.ends_at) LIMIT ${onFree(env) ? 5 : 50})
       RETURNING tenant_id, plan_id, ends_at`).bind(s.n, s.at, now).all<any>()).results;
    for (const d of due) {
      const p = await env.DB.prepare("SELECT name_ar ar, name_en en FROM plans WHERE id=?").bind(d.plan_id).first<any>();
      await notify(env, d.tenant_id, s.kind, p, d.ends_at).catch((e) => console.error("remind_failed", String(e)));
    }
  }
}
async function notify(env: AppEnv, tenantId: string, kind: "paid" | (typeof STAGES)[number]["kind"], plan: { ar: string; en: string }, at: number) {
  const to = (await env.DB.prepare("SELECT u.email, u.locale FROM users u JOIN memberships m ON m.user_id=u.id WHERE m.tenant_id=? AND m.role IN ('owner','admin') AND u.email_verified_at IS NOT NULL").bind(tenantId).all<any>()).results;
  const d = (l: string) => new Intl.DateTimeFormat(l === "en" ? "en-GB" : "ar-SA-u-nu-latn-ca-gregory", { dateStyle: "long", timeZone: "Asia/Riyadh" }).format(at);
  const g = (l: string) => new Intl.DateTimeFormat(l === "en" ? "en-GB" : "ar-SA-u-nu-latn-ca-gregory", { dateStyle: "long", timeZone: "Asia/Riyadh" }).format(at + GRACE);
  const T: Record<string, { ar: [string, string, string]; en: [string, string, string] }> = {
    paid: { ar: ["تم تفعيل اشتراكك", `باقة ${plan.ar} سارية حتى ${d("ar")}. تجد الفاتورة في صفحة الاشتراك.`, "عرض الفاتورة"], en: ["Your subscription is active", `The ${plan.en} plan runs until ${d("en")}. Your invoice is on the billing page.`, "View invoice"] },
    week: { ar: ["اشتراكك ينتهي قريباً", `تنتهي باقة ${plan.ar} في ${d("ar")}. جدّدها الآن وتُضاف المدة إلى نهاية اشتراكك الحالي.`, "تجديد الاشتراك"], en: ["Your subscription ends soon", `The ${plan.en} plan ends on ${d("en")}. Renew now and the time is added to your current period.`, "Renew"] },
    tomorrow: { ar: ["اشتراكك ينتهي خلال يوم", `تنتهي باقة ${plan.ar} في ${d("ar")}.`, "تجديد الاشتراك"], en: ["Your subscription ends within a day", `The ${plan.en} plan ends on ${d("en")}.`, "Renew"] },
    grace: { ar: ["انتهى اشتراكك", `يستمر حسابك كما هو حتى ${g("ar")}، ثم تُطبَّق حدود الباقة المجانية. لا نحذف شيئاً من بياناتك.`, "تجديد الاشتراك"], en: ["Your subscription has ended", `Your account keeps working until ${g("en")}, then the Free plan's limits apply. None of your data is deleted.`, "Renew"] },
    ended: { ar: ["حسابك الآن على الباقة المجانية", "بياناتك وتقاريرك محفوظة. جدّد في أي وقت لتستعيد حدود باقتك.", "عرض الباقات"], en: ["You're now on the Free plan", "Your data and reports are safe. Renew any time to restore your plan's limits.", "See plans"] },
  };
  for (const u of to) await notice(env, u.email, u.locale, `billing_${kind}`, T[kind]![u.locale === "en" ? "en" : "ar"], `${env.APP_URL}/billing`);
}

export const invoiceNumber = (live: number | boolean, seq: number) => `${live ? "INV" : "TEST"}-${String(seq).padStart(6, "0")}`;
export const toInvoiceDoc = (r: any): Invoice => ({
  id: r.id, number: invoiceNumber(r.live, r.seq), type: r.type, relatedNumber: r.related_seq ? invoiceNumber(r.live, r.related_seq) : null, seller: JSON.parse(r.seller), buyer: JSON.parse(r.buyer),
  lines: JSON.parse(r.lines), total: r.total, vatRate: r.vat_rate, vat: r.vat, method: r.method, issuedAt: r.issued_at, live: !!r.live,
});
export const INVOICE_SQL = "SELECT i.*, r.seq related_seq FROM invoices i LEFT JOIN invoices r ON r.id=i.related_id";
