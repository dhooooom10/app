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
