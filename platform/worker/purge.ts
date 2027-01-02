import type { AppEnv } from "./env";
import { COUNTS, toCounts } from "./routes/campaigns";
import { graph } from "./meta/client";
import { accountToken } from "./routes/whatsapp";
import { onFree } from "./lib/capacity";
import { DAY } from "./lib/util";

/** حذف كل بيانات العميل (حق المحو في نظام حماية البيانات الشخصية). تبقى الفواتير الصادرة وحدها لأنها سجل محاسبي للبائع. */
export async function purgeTenant(env: AppEnv, tenantId: string) {
  while (env.MEDIA) {
    const list = await env.MEDIA.list({ prefix: `${tenantId}/`, limit: 500 });
    if (list.objects.length) await env.MEDIA.delete(list.objects.map((o) => o.key));
    if (!list.truncated) break;
  }
  const users = "SELECT user_id FROM memberships WHERE tenant_id=?1 AND user_id NOT IN (SELECT user_id FROM memberships WHERE tenant_id<>?1)";
  const orphan = (await env.DB.prepare(users).bind(tenantId).all<{ user_id: string }>()).results.map((r) => r.user_id);
  const del = (t: string) => env.DB.prepare(`DELETE FROM ${t} WHERE tenant_id=?`).bind(tenantId);
  // نوقف وصول رسائل عملائه إلينا لدى Meta قبل حذف الرمز
  for (const a of (await env.DB.prepare("SELECT * FROM wa_accounts WHERE tenant_id=? AND token_enc IS NOT NULL").bind(tenantId).all<any>()).results)
    await accountToken(env, a).then((t) => graph(env, t, `${a.waba_id}/subscribed_apps`, { method: "DELETE" })).catch((e) => console.error("purge_unsubscribe", a.waba_id, String(e.message)));
  await env.DB.batch([
    env.DB.prepare("UPDATE coupons SET gone=gone+1 WHERE id IN (SELECT coupon_id FROM coupon_redemptions WHERE tenant_id=? AND status='used')").bind(tenantId),
    ...["campaign_messages", "campaigns", "templates", "media", "wa_numbers", "wa_costs", "wa_accounts", "group_members", "groups", "contacts",
      "suppressions", "imports", "ai_usage", "payments", "coupon_redemptions", "subscriptions", "orders", "invites", "audit_logs", "integration_logs", "sessions", "extensions", "memberships"].map(del),
    env.DB.prepare("DELETE FROM tenants WHERE id=?").bind(tenantId),
    env.DB.prepare("DELETE FROM users WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(orphan)),
  ]);
}

/** سياسة الاحتفاظ: تُطبَّق يومياً. بعد 12 شهراً تبقى الأرقام الإجمالية وتُمحى هوية المستلم. */
export async function retention(env: AppEnv, now = Date.now()) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM extensions WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM auth_tokens WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM invites WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM daily_use WHERE day<?").bind(Math.floor(now / DAY)),
    env.DB.prepare("DELETE FROM integration_logs WHERE created_at<?").bind(now - 90 * DAY),
    env.DB.prepare("DELETE FROM audit_logs WHERE created_at<?").bind(now - 730 * DAY),
    // حملة متوقفة منذ عام لن تُستكمل: تُلغى، فتدخل بيانات مستلميها في مهلة الحذف
    env.DB.prepare("UPDATE campaign_messages SET status='cancelled' WHERE status='pending' AND campaign_id IN (SELECT id FROM campaigns WHERE status='paused' AND COALESCE(resumed_at,started_at)<?)").bind(now - 365 * DAY),
    env.DB.prepare("UPDATE campaigns SET status='cancelled', finished_at=COALESCE(resumed_at,started_at) WHERE status='paused' AND COALESCE(resumed_at,started_at)<?").bind(now - 365 * DAY),
  ]);
  // دفعات قصيرة متتابعة: لا تحجز القاعدة طويلاً، وتلحق بحجم المنصة كلها
  // على المجانية دفعة صغيرة كل يوم: 10,000 صف تستهلك كتابات اليوم كله
  const size = onFree(env) ? 2000 : 10_000;
  for (let i = 0; i < (onFree(env) ? 1 : 25); i++) {
    const r = await env.DB.prepare(
      `UPDATE campaign_messages SET phone='x:'||id, name='', params='{}', error_detail=NULL, contact_id=NULL WHERE id IN
       (SELECT m.id FROM campaigns c JOIN campaign_messages m ON c.id=m.campaign_id
        WHERE c.finished_at<? AND m.phone NOT LIKE 'x:%' LIMIT ?)`).bind(now - 365 * DAY, size).run();
    if (r.meta.changes < size) break;
  }
  // نتائج ما انتهى قبل 30 يوماً لم تعد تتغير: تُحفظ مجمعة
  const done = (await env.DB.prepare("SELECT id FROM campaigns WHERE finished_at<? AND counts IS NULL LIMIT ?").bind(now - 30 * DAY, onFree(env) ? 50 : 500).all<{ id: string }>()).results;
  for (const { id } of done) {
    const r = await env.DB.prepare(`SELECT ${COUNTS} FROM campaign_messages WHERE campaign_id=?`).bind(id).first();
    await env.DB.prepare("UPDATE campaigns SET counts=? WHERE id=?").bind(JSON.stringify(toCounts(r)), id).run();
  }
}
