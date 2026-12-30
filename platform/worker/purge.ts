import type { AppEnv } from "./env";
import { DAY } from "./lib/util";

/** حذف كل بيانات العميل (حق المحو في نظام حماية البيانات الشخصية). تبقى الفواتير الصادرة وحدها لأنها سجل محاسبي للبائع. */
export async function purgeTenant(env: AppEnv, tenantId: string) {
  for (;;) {
    const list = await env.MEDIA.list({ prefix: `${tenantId}/`, limit: 500 });
    if (list.objects.length) await env.MEDIA.delete(list.objects.map((o) => o.key));
    if (!list.truncated) break;
  }
  const users = "SELECT user_id FROM memberships WHERE tenant_id=?1 AND user_id NOT IN (SELECT user_id FROM memberships WHERE tenant_id<>?1)";
  const orphan = (await env.DB.prepare(users).bind(tenantId).all<{ user_id: string }>()).results.map((r) => r.user_id);
  const del = (t: string) => env.DB.prepare(`DELETE FROM ${t} WHERE tenant_id=?`).bind(tenantId);
  await env.DB.batch([
    ...["campaign_messages", "campaigns", "templates", "media", "wa_numbers", "wa_costs", "wa_accounts", "group_members", "groups", "contacts",
      "suppressions", "imports", "ai_usage", "payments", "coupon_redemptions", "subscriptions", "orders", "invites", "audit_logs", "integration_logs", "sessions", "memberships"].map(del),
    env.DB.prepare("DELETE FROM tenants WHERE id=?").bind(tenantId),
    env.DB.prepare("DELETE FROM users WHERE id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(orphan)),
  ]);
}

/** سياسة الاحتفاظ: تُطبَّق يومياً. بعد 12 شهراً تبقى الأرقام الإجمالية وتُمحى هوية المستلم. */
export async function retention(env: AppEnv, now = Date.now()) {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM auth_tokens WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM invites WHERE expires_at<?").bind(now),
    env.DB.prepare("DELETE FROM integration_logs WHERE created_at<?").bind(now - 90 * DAY),
    env.DB.prepare("DELETE FROM audit_logs WHERE created_at<?").bind(now - 730 * DAY),
    env.DB.prepare(
      `UPDATE campaign_messages SET phone='x:'||id, name='', params='{}', contact_id=NULL WHERE id IN
       (SELECT m.id FROM campaign_messages m JOIN campaigns c ON c.id=m.campaign_id
        WHERE c.finished_at<? AND m.phone NOT LIKE 'x:%' LIMIT 20000)`).bind(now - 365 * DAY),
  ]);
}
