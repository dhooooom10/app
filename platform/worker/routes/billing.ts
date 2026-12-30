import { Hono } from "hono";
import { z } from "zod";
import { isVatNumber } from "../../shared/billing";
import { checkout, INVOICE_SQL, onWebhook, quote, settle, toInvoiceDoc } from "../billing/core";
import { PaymentError, provider } from "../billing/provider";
import type { HonoEnv } from "../env";
import { FREE, GRACE, planOf, subscriptionOf, toPlan, usage } from "../lib/plan";
import { sellerOf } from "../lib/settings";
import { AppError, audit, body, need, notFound } from "../lib/util";

const pick = z.object({ planId: z.string().max(40), period: z.enum(["month", "year"]), coupon: z.string().max(40).nullish() });
export const toSub = (r: any) => ({ id: r.id, planId: r.plan_id, planAr: r.name_ar, planEn: r.name_en, period: r.period, startsAt: r.starts_at, endsAt: r.ends_at, status: r.status, amount: r.amount, granted: !r.order_id });

export const paymentWebhook = new Hono<HonoEnv>().post("/moyasar", async (c) => {
  const b = await c.req.json().catch(() => null);
  return (await onWebhook(c.env, b)) ? c.text("ok") : c.text("forbidden", 401);
});

export const billing = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const { tenantId } = need(c, "admin");
    const db = c.env.DB;
    const [plans, history, payments, invoices, tenant, open] = await db.batch<any>([
      db.prepare("SELECT * FROM plans WHERE active=1 AND public=1 ORDER BY sort, price_month"),
      db.prepare("SELECT s.*, p.name_ar, p.name_en FROM subscriptions s JOIN plans p ON p.id=s.plan_id WHERE s.tenant_id=? ORDER BY s.created_at DESC LIMIT 50").bind(tenantId),
      db.prepare("SELECT id, status, amount, refunded, method, created_at createdAt FROM payments WHERE tenant_id=? ORDER BY created_at DESC LIMIT 50").bind(tenantId),
      db.prepare(`${INVOICE_SQL} WHERE i.tenant_id=? ORDER BY i.issued_at DESC, i.seq DESC LIMIT 100`).bind(tenantId),
      db.prepare("SELECT vat_number vatNumber, billing_address address FROM tenants WHERE id=?").bind(tenantId),
      db.prepare("SELECT id, pay_url payUrl, amount FROM orders WHERE tenant_id=? AND status='pending' AND pay_url IS NOT NULL AND expires_at>?").bind(tenantId, Date.now()),
    ]);
    const [plan, sub, used, seller] = await Promise.all([planOf(c.env, tenantId), subscriptionOf(c.env, tenantId), usage(c.env, tenantId), sellerOf(c.env)]);
    const mode = seller.nameAr ? provider.mode(c.env) : null;
    return c.json({
      plan, used, mode, freeId: FREE, graceEndsAt: sub.state === "grace" ? sub.current.ends_at + GRACE : null, vatRate: seller.vatRate, supportEmail: seller.supportEmail,
      current: sub.current && toSub(sub.current), next: sub.next && toSub(sub.next), plans: plans!.results.map(toPlan), history: history!.results.map(toSub),
      payments: payments!.results, invoices: invoices!.results.map((r) => { const { id, number, type, total, issuedAt } = toInvoiceDoc(r); return { id, number, type, total, issuedAt }; }), details: tenant!.results[0], pending: open!.results[0] ?? null,
    });
  })
  .post("/quote", async (c) => {
    const { tenantId } = need(c, "admin");
    const b = await body(c, pick);
    // يمنع تخمين رموز القسائم
    if (b.coupon && !(await c.env.AUTH_LIMITER.limit({ key: `coupon:${tenantId}` })).success) throw new AppError("rate_limited", 429);
    return c.json((await quote(c.env, tenantId, b.planId, b.period, b.coupon)).q);
  })
  .post("/checkout", async (c) => {
    const a = need(c, "admin");
    const b = await body(c, pick.extend({ total: z.number().int() }));
    if (b.coupon && !(await c.env.AUTH_LIMITER.limit({ key: `coupon:${a.tenantId}` })).success) throw new AppError("rate_limited", 429);
    const r = await checkout(c.env, a, b.planId, b.period, b.coupon ?? null, b.total).catch((e) => { throw e instanceof PaymentError ? new AppError("payment_gateway", 502) : e; });
    await audit(c, "billing.checkout", r.orderId, { plan: b.planId, period: b.period, total: b.total });
    return c.json(r);
  })
  .post("/orders/:id/refresh", async (c) => {
    const { tenantId } = need(c, "admin");
    const o = await c.env.DB.prepare("SELECT id FROM orders WHERE id=? AND tenant_id=?").bind(c.req.param("id"), tenantId).first<{ id: string }>();
    if (!o) throw notFound();
    await settle(c.env, o.id).catch((e) => { if (!(e instanceof PaymentError)) throw e; }); // تعذّر السؤال: نعيد آخر حالة معروفة
    const r = await c.env.DB.prepare("SELECT status, pay_url, (SELECT status FROM payments p WHERE p.order_id=o.id ORDER BY created_at DESC LIMIT 1) last FROM orders o WHERE id=?").bind(o.id).first<any>();
    return c.json({ status: r.status, lastPayment: r.last, payUrl: r.status === "pending" ? r.pay_url : null });
  })
  .get("/invoices/:id", async (c) => {
    const { tenantId } = need(c, "admin");
    const r = await c.env.DB.prepare(`${INVOICE_SQL} WHERE i.id=? AND i.tenant_id=?`).bind(c.req.param("id"), tenantId).first();
    if (!r) throw notFound();
    return c.json(toInvoiceDoc(r));
  })
  .put("/details", async (c) => {
    const { tenantId } = need(c, "admin");
    const b = await body(c, z.object({ vatNumber: z.string().trim().refine((v) => !v || isVatNumber(v)), address: z.string().trim().max(300) }));
    await c.env.DB.prepare("UPDATE tenants SET vat_number=?, billing_address=? WHERE id=?").bind(b.vatNumber, b.address, tenantId).run();
    await audit(c, "billing.details");
    return c.json({ ok: true });
  });
