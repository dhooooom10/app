import type { AppEnv } from "../env";
import { tierLimit } from "../meta/client";
import { AppError, DAY } from "./util";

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
  const r = await env.DB.prepare("SELECT (SELECT COALESCE(SUM(total),0) FROM campaigns WHERE started_at>=?1) m, (SELECT COALESCE(SUM(n),0) FROM daily_use WHERE day=?2 AND scope LIKE 'w:%') w").bind(day, day / DAY).first<{ m: number; w: number }>();
  const left = Math.max(0, share(env) - r!.m * FREE_DAY.message - r!.w);
  return { messages: Math.floor(left / FREE_DAY.message), contacts: Math.floor(left / FREE_DAY.contact) };
}

/**
 * لكل عميل نصيبان يوميان منفصلان: لجهات الاتصال، ويتسع لملف من 5,000 جهة، وللطلبات العادية (2,500 طلب).
 * فمن استورد حتى الحد يبقى قادراً على إعداد حملته، ومن كرر الطلبات لا يوقف غيره.
 */
const contactShare = (env: AppEnv) => Math.floor(share(env) * 0.85);
const requestShare = (env: AppEnv) => Math.floor(share(env) / 5);
const today = () => Math.floor(Date.now() / DAY);
/** الزيادة والشرط عبارة واحدة: طلبات متزامنة لا تتجاوز الحد. يرد false إن لم يتسع. */
export async function bump(env: AppEnv, scope: string, n: number, max: number) {
  const r = await env.DB.prepare("INSERT INTO daily_use SELECT ?1,?2,?3 WHERE ?3<=?4 ON CONFLICT(day,scope) DO UPDATE SET n=n+excluded.n WHERE n+excluded.n<=?4").bind(today(), scope, n, max).run();
  return r.meta.changes > 0;
}
export const COST = { created: FREE_DAY.contact, updated: 2, member: 3, removed: 8, request: 4 };
/** كتابات جهات الاتصال: تُحسب قبل الكتابة، من نصيب العميل ومن سعة المنصة كلها. */
export async function spend(env: AppEnv, tenantId: string, rows: number) {
  if (!onFree(env) || rows <= 0) return;
  if (rows > (await dailyRoom(env)).contacts * FREE_DAY.contact) throw new AppError("platform_daily", 503);
  if (!(await bump(env, `w:${tenantId}`, rows, contactShare(env)))) throw new AppError("tenant_daily", 429);
}
/** كل طلب يغيّر شيئاً. لا يُفحص مع سعة المنصة، فلا يتوقف عميل بسبب استهلاك غيره. */
export async function spendRequest(env: AppEnv, tenantId: string) {
  if (onFree(env) && !(await bump(env, `w:q:${tenantId}`, COST.request, requestShare(env)))) throw new AppError("tenant_daily", 429);
}
/** كم جهة يستطيع هذا العميل حفظها اليوم. */
export async function contactsLeft(env: AppEnv, tenantId: string) {
  if (!onFree(env)) return Infinity;
  const r = await env.DB.prepare("SELECT n FROM daily_use WHERE day=? AND scope=?").bind(today(), `w:${tenantId}`).first<{ n: number }>();
  return Math.floor(Math.max(0, contactShare(env) - (r?.n ?? 0)) / FREE_DAY.contact);
}
/** حملة بدأت في يوم سابق واستؤنفت اليوم: رسائلها الباقية من سعة اليوم. */
export async function spendResumed(env: AppEnv, campaignId: string, startedAt: number | null) {
  if (!onFree(env) || (startedAt ?? 0) >= today() * DAY) return;
  const scope = `w:r:${campaignId}`, left = (await env.DB.prepare("SELECT COUNT(*) n FROM campaign_messages WHERE campaign_id=? AND status='pending'").bind(campaignId).first<{ n: number }>())!.n;
  const had = (await env.DB.prepare("SELECT n FROM daily_use WHERE day=? AND scope=?").bind(today(), scope).first<{ n: number }>())?.n ?? 0, more = left * FREE_DAY.message - had;
  if (more <= 0) return;
  const room = (await dailyRoom(env)).messages;
  if (more > room * FREE_DAY.message) throw new AppError("platform_daily", 503, { max: room });
  await bump(env, scope, more, Number.MAX_SAFE_INTEGER);
}
