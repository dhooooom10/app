import { getCountries, getCountryCallingCode } from "libphonenumber-js/max";
import type { Cost } from "../../shared/api";
import type { AppEnv } from "../env";
import { DAY, logIntegration } from "../lib/util";
import { accountToken } from "../routes/whatsapp";
import { graph, MetaError } from "./client";

interface Point { country?: string; pricing_type?: string; pricing_category?: string; volume?: number; cost?: number }
/** متوسط السعر الفعلي لكل بلد وفئة. الرسائل المجانية تُستبعد حتى لا يبدو السعر أقل مما هو. */
export function ratesFrom(points: Point[]): Record<string, number> {
  const sum = new Map<string, { v: number; c: number }>();
  for (const p of points) {
    if (p.pricing_type !== "REGULAR" || !p.volume || !p.cost || !p.country) continue;
    const k = `${p.country}:${p.pricing_category}`, s = sum.get(k) ?? { v: 0, c: 0 };
    s.v += p.volume; s.c += p.cost; sum.set(k, s);
  }
  return Object.fromEntries([...sum].map(([k, s]) => [k, s.c / s.v]));
}

let codes: Map<string, string[]> | null = null;
/** البلدان المحتملة لبادئة رقم دولي. رمز مثل 1 تشترك فيه عدة بلدان. */
export function countriesOf(prefix: string): string[] {
  if (!codes) { codes = new Map(); for (const c of getCountries()) { const k = getCountryCallingCode(c); codes.set(k, [...(codes.get(k) ?? []), c]); } }
  for (const n of [3, 2, 1]) { const m = codes.get(prefix.slice(0, n)); if (m) return m; }
  return [];
}

export function costOf(rates: Record<string, number>, currency: string, category: string, by: { p: string; n: number }[]): Cost | null {
  let amount = 0, covered = 0, uncovered = 0;
  for (const { p, n } of by) {
    // عند اشتراك الرمز نأخذ الأعلى سعراً، فلا يفاجأ العميل بأكثر من التقدير
    const r = Math.max(0, ...countriesOf(p).map((c) => rates[`${c}:${category}`] ?? 0));
    if (r) { amount += r * n; covered += n; } else uncovered += n;
  }
  return covered ? { amount: Math.round(amount * 100) / 100, currency, covered, uncovered } : null;
}

/** لا تعلن Meta سعراً قبل الإرسال، فنقدّر مما دفعه هذا الحساب نفسه خلال 90 يوماً. */
export async function estimate(env: AppEnv, tenantId: string, a: { account_id: string; waba_id: string; token_enc: string | null }, category: string, by: { p: string; n: number }[]): Promise<Cost | null> {
  const now = Date.now();
  let row = await env.DB.prepare("SELECT currency, rates, fetched_at FROM wa_costs WHERE account_id=? AND tenant_id=?").bind(a.account_id, tenantId).first<any>();
  if (!row || row.fetched_at < now - DAY) {
    const sec = (t: number) => Math.floor(t / 1000);
    let currency: string | null = row?.currency ?? null, rates: Record<string, number> = row ? JSON.parse(row.rates) : {}, at = now;
    try {
      const r = await graph(env, await accountToken(env, { ...a, tenant_id: tenantId }), a.waba_id, {
        query: { fields: `currency,pricing_analytics.start(${sec(now - 90 * DAY)}).end(${sec(now)}).granularity(MONTHLY).metric_types([COST,VOLUME]).dimensions([COUNTRY,PRICING_CATEGORY,PRICING_TYPE])` }, timeout: 8000,
      });
      currency = r.currency ?? null;
      rates = ratesFrom((r.pricing_analytics?.data ?? []).flatMap((d: any) => d.data_points ?? []));
    } catch (e) {
      if (!(e instanceof MetaError)) throw e;
      await logIntegration(env, tenantId, "meta.pricing", e.message, { code: e.code });
      at = now - DAY + 3_600_000; // نعيد المحاولة بعد ساعة، لا مع كل فحص
    }
    await env.DB.prepare("INSERT INTO wa_costs VALUES (?,?,?,?,?) ON CONFLICT(account_id) DO UPDATE SET currency=excluded.currency, rates=excluded.rates, fetched_at=excluded.fetched_at")
      .bind(a.account_id, tenantId, currency, JSON.stringify(rates), at).run();
    row = { currency, rates: JSON.stringify(rates) };
  }
  return row.currency ? costOf(JSON.parse(row.rates), row.currency, category, by) : null;
}
