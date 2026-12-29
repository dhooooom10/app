import type { AppEnv } from "../env";
import { AppError } from "./util";

export interface PlanLimits { numbers: number; contacts: number; messages_per_month: number; storage_mb: number }

export async function planOf(env: AppEnv, tenantId: string) {
  const r = await env.DB.prepare("SELECT p.* FROM plans p JOIN tenants t ON t.plan_id=p.id WHERE t.id=?").bind(tenantId).first<any>();
  return { nameAr: r.name_ar as string, nameEn: r.name_en as string, limits: JSON.parse(r.limits) as PlanLimits };
}

/** بداية الشهر الميلادي الحالي (UTC). */
export const monthStart = (now = Date.now()) => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };

export async function usage(env: AppEnv, tenantId: string) {
  const [contacts, numbers, messages, storage] = await env.DB.batch<{ n: number }>([
    env.DB.prepare("SELECT COUNT(*) n FROM contacts WHERE tenant_id=?").bind(tenantId),
    env.DB.prepare("SELECT COUNT(*) n FROM wa_numbers WHERE tenant_id=?").bind(tenantId),
    env.DB.prepare("SELECT COUNT(*) n FROM campaign_messages WHERE tenant_id=? AND accepted_at>=?").bind(tenantId, monthStart()),
    env.DB.prepare("SELECT COALESCE(SUM(size),0) n FROM media WHERE tenant_id=?").bind(tenantId),
  ]);
  const n = (r: typeof contacts) => r!.results[0]!.n;
  return { contacts: n(contacts), numbers: n(numbers), messages: n(messages), storage: n(storage) };
}

export function enforce(used: number, max: number, code: string) {
  if (used > max) throw new AppError(code, 403, { max });
}
