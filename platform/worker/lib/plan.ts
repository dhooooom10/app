import type { Plan, PlanLimits, SubState } from "../../shared/billing";
import type { AppEnv } from "../env";
import { AppError, DAY } from "./util";

/** باقة من لا اشتراك له. */
export const FREE = "early";
/** بعد انتهاء المدة يبقى كل شيء يعمل أسبوعاً، ثم تُطبَّق حدود المجانية دون حذف أي بيانات. */
export const GRACE = 7 * DAY;
const LEAST: PlanLimits = { users: 1, numbers: 1, contacts: 0, messages_per_month: 0, campaigns_per_month: null, storage_mb: 0, scheduling: true, ai_per_month: 30 };
export const limitsOf = (json: string): PlanLimits => ({ ...LEAST, ...JSON.parse(json) });

export const toPlan = (r: any): Plan => ({
  id: r.id, nameAr: r.name_ar, nameEn: r.name_en, descriptionAr: r.description_ar, descriptionEn: r.description_en, priceMonth: r.price_month, priceYear: r.price_year,
  public: !!r.public, active: !!r.active, sort: r.sort, limits: limitsOf(r.limits), isFree: r.id === FREE,
});

const SUB = "SELECT s.*, p.name_ar, p.name_en FROM subscriptions s JOIN plans p ON p.id=s.plan_id WHERE s.tenant_id=? AND s.status='active'";
/** current: المدة السارية أو التي في المهلة. next: مدة مدفوعة لم تبدأ. */
export async function subscriptionOf(env: AppEnv, tenantId: string, now = Date.now()) {
  const rows = (await env.DB.prepare(`${SUB} ORDER BY starts_at`).bind(tenantId).all<any>()).results;
  const next = rows.find((r) => r.starts_at > now) ?? null;
  const last = rows.filter((r) => r.starts_at <= now).sort((a, b) => b.ends_at - a.ends_at)[0] ?? null;
  const state: SubState = !last ? "free" : last.ends_at > now ? "active" : last.ends_at + GRACE > now ? "grace" : "expired";
  return { current: state === "active" || state === "grace" ? last : null, last, next, state };
}

export async function planOf(env: AppEnv, tenantId: string) {
  const s = await subscriptionOf(env, tenantId);
  const r = s.current ?? (await env.DB.prepare("SELECT id plan_id, name_ar, name_en, limits FROM plans WHERE id=?").bind(FREE).first<any>());
  return { id: r.plan_id as string, nameAr: r.name_ar as string, nameEn: r.name_en as string, limits: limitsOf(r.limits), state: s.state, endsAt: (s.next?.ends_at ?? s.last?.ends_at ?? null) as number | null };
}

/** بداية الشهر الميلادي بتوقيت الرياض. */
const KSA = 3 * 3_600_000;
export const monthStart = (now = Date.now()) => { const d = new Date(now + KSA); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - KSA; };

export async function usage(env: AppEnv, tenantId: string) {
  const q = (sql: string, ...a: unknown[]) => env.DB.prepare(sql).bind(tenantId, ...a);
  const r = await env.DB.batch<{ n: number }>([
    q("SELECT COUNT(*) n FROM contacts WHERE tenant_id=?"),
    q("SELECT COUNT(*) n FROM wa_numbers WHERE tenant_id=?"),
    q("SELECT COUNT(*) n FROM campaign_messages WHERE tenant_id=? AND accepted_at>=?", monthStart()),
    q("SELECT COALESCE(SUM(size),0) n FROM media WHERE tenant_id=?"),
    q("SELECT COUNT(*) n FROM campaigns WHERE tenant_id=? AND is_test=0 AND started_at>=?", monthStart()),
    q("SELECT (SELECT COUNT(*) FROM memberships WHERE tenant_id=?1) + (SELECT COUNT(*) FROM invites WHERE tenant_id=?1 AND expires_at>?2) n", Date.now()),
  ]);
  const [contacts, numbers, messages, storage, campaigns, users] = r.map((x) => x.results[0]!.n) as [number, number, number, number, number, number];
  return { contacts, numbers, messages, storage, campaigns, users };
}

export function enforce(used: number, max: number, code: string) {
  if (used > max) throw new AppError(code, 403, { max });
}
