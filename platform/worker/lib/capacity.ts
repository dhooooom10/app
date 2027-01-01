import type { AppEnv } from "../env";
import { tierLimit } from "../meta/client";
import { DAY } from "./util";

/** حد Meta خلال 24 ساعة وما استُهلك منه. */
export async function limitUsage(env: AppEnv, tenantId: string, accountId: string) {
  const a = await env.DB.prepare("SELECT business_id, limit_tier FROM wa_accounts WHERE id=? AND tenant_id=?").bind(accountId, tenantId).first<any>();
  // الحد مشترك بين كل أرقام المحفظة التجارية، فنجمع كل حساباتها المرتبطة لدينا.
  const r = await env.DB.prepare(
    `SELECT COUNT(DISTINCT phone) n FROM campaign_messages WHERE accepted_at>=? AND account_id IN
     (SELECT id FROM wa_accounts WHERE tenant_id=? AND (id=? OR (business_id IS NOT NULL AND business_id=?)))`,
  ).bind(Date.now() - DAY, tenantId, accountId, a?.business_id ?? "").first<{ n: number }>();
  return { limit: tierLimit(a?.limit_tier ?? null), used: r!.n };
}

/** الخطة المجانية من Cloudflare تحد العمل لكل تشغيل ولليوم. القيمة في wrangler.jsonc، وأي شيء غير "paid" يُعامل كمجانية. */
export const onFree = (env: AppEnv) => env.CLOUDFLARE_PLAN !== "paid";

/**
 * D1 المجانية: 100,000 صف مكتوب يومياً، وبعدها تتوقف القاعدة كلها حتى منتصف الليل بتوقيت UTC، ومعها الدخول وطلبات الإيقاف.
 * لذلك نمنع ما يتجاوزها قبل أن يبدأ، ونترك هامشاً لبقية العمل. الكلفة مقيسة (docs/meta-and-deploy.md) ومقربة إلى الأعلى.
 */
const FREE_DAY = { message: 20, contact: 8 };
/** الحد على الحساب كله، فنصيب رَسِل منه في الإعداد. قيمة غير صالحة تعني النصف. */
const share = (env: AppEnv) => { const n = Number(env.DAILY_WRITES); return n > 0 && n <= 85_000 ? n : 50_000; };
export const dailyMax = (env: AppEnv) => Math.floor(share(env) / FREE_DAY.message);
export async function dailyRoom(env: AppEnv, at = Date.now()) {
  if (!onFree(env)) return { messages: Infinity, contacts: Infinity };
  const day = Math.floor(at / DAY) * DAY;
  const r = await env.DB.prepare("SELECT (SELECT COALESCE(SUM(total),0) FROM campaigns WHERE started_at>=?1) m, (SELECT COALESCE(SUM(created_count+updated_count),0) FROM imports WHERE created_at>=?1) c").bind(day).first<{ m: number; c: number }>();
  const left = Math.max(0, share(env) - r!.m * FREE_DAY.message - r!.c * FREE_DAY.contact);
  return { messages: Math.floor(left / FREE_DAY.message), contacts: Math.floor(left / FREE_DAY.contact) };
}
