import type { AppEnv } from "../env";
import { sha256 } from "../lib/crypto";
import { PaymentError, type PaymentProvider, type ProviderInvoice, type ProviderPayment } from "./provider";

// https://docs.moyasar.com — الفواتير المستضافة: العميل يدخل بطاقته في صفحة Moyasar ولا تمر بنا.
async function call(env: AppEnv, method: string, path: string, json?: unknown) {
  let r: Response;
  try {
    r = await fetch(`${env.MOYASAR_BASE_URL}${path}`, {
      method, signal: AbortSignal.timeout(15_000),
      headers: { authorization: `Basic ${btoa(`${env.MOYASAR_SECRET_KEY}:`)}`, ...(json !== undefined && { "content-type": "application/json" }) },
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  } catch (e) { throw new PaymentError(String((e as Error).message), true); }
  const b: any = await r.json().catch(() => null);
  if (!r.ok) throw new PaymentError(`${b?.type ?? "http"}: ${b?.message ?? r.status}`, r.status >= 500, r.status);
  if (!b) throw new PaymentError("empty response", true);
  return b;
}
const STATUS: Record<string, ProviderPayment["status"]> = { paid: "paid", captured: "paid", failed: "failed", refunded: "refunded", voided: "voided", expired: "failed" };
const toPayment = (p: any): ProviderPayment => ({
  id: String(p.id), status: STATUS[p.status] ?? "pending", amount: Number(p.amount), refunded: p.status === "voided" ? Number(p.amount) : Number(p.refunded ?? 0),
  method: String(p.source?.type === "creditcard" ? (p.source.company ?? "card") : (p.source?.type ?? "")).slice(0, 30), message: String(p.source?.message ?? "").slice(0, 200), createdAt: Date.parse(p.created_at) || Date.now(),
});
const toInvoice = (i: any): ProviderInvoice => ({
  ref: String(i.id), url: String(i.url), status: i.status === "paid" ? "paid" : ["canceled", "expired", "voided", "refunded"].includes(i.status) ? "closed" : "open",
  amount: Number(i.amount), currency: String(i.currency), orderId: i.metadata?.order_id ?? null, payments: (i.payments ?? []).map(toPayment),
});
const at = (ref: string) => `/invoices/${encodeURIComponent(ref)}`;

export const moyasar: PaymentProvider = {
  name: "moyasar",
  mode: (env) => (!env.MOYASAR_SECRET_KEY || !env.MOYASAR_WEBHOOK_SECRET ? null : env.MOYASAR_SECRET_KEY.startsWith("sk_live_") ? "live" : "test"),
  async create(env, o) {
    return toInvoice(await call(env, "POST", "/invoices", {
      amount: o.amount, currency: "SAR", description: o.description, success_url: o.successUrl, back_url: o.backUrl,
      expired_at: new Date(o.expiresAt).toISOString(), metadata: { order_id: o.orderId, tenant_id: o.tenantId },
    }));
  },
  fetch: async (env, ref) => toInvoice(await call(env, "GET", at(ref))),
  async cancel(env, ref) { await call(env, "PUT", `${at(ref)}/cancel`); },
  async refund(env, paymentId, amount) { await call(env, "POST", `/payments/${encodeURIComponent(paymentId)}/refund`, { amount }); },
  webhook(env, b) {
    // Moyasar لا توقّع الإشعار، بل ترسل السر المشترك داخله. نقارن التجزئتين حتى لا يكشف الزمن شيئاً.
    if (!env.MOYASAR_WEBHOOK_SECRET || typeof b?.secret_token !== "string" || sha256(b.secret_token) !== sha256(env.MOYASAR_WEBHOOK_SECRET)) return null;
    if (b.type === "webhook_verification") return { ref: null, note: `verification code: ${b.data?.verification_code}` };
    return { ref: typeof b.data?.invoice_id === "string" ? b.data.invoice_id : null };
  },
};
