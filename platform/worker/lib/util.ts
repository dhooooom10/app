import type { Context } from "hono";
import type { z } from "zod";
import type { AppEnv, HonoEnv } from "../env";
import type { Role } from "../../shared/api";

/** خطأ متوقع يُعرض للمستخدم؛ الواجهة تترجم الرمز إلى رسالة مفهومة. */
export class AppError extends Error {
  constructor(public code: string, public status: 400 | 401 | 403 | 404 | 409 | 413 | 422 | 429 | 502 | 503 = 400, public detail?: unknown) {
    super(code);
  }
}
export const notFound = () => new AppError("not_found", 404);
export const id = () => crypto.randomUUID().replaceAll("-", "");
export const MINUTE = 60_000;
export const DAY = 86_400_000;

export async function body<T extends z.ZodType>(c: Context<HonoEnv>, schema: T): Promise<z.infer<T>> {
  const raw = await c.req.json().catch(() => null);
  const r = schema.safeParse(raw);
  if (!r.success) throw new AppError("invalid_input", 422, r.error.issues.map((i) => i.path.join(".")));
  return r.data;
}

/** مفتاح حد الزائر. في IPv6 نأخذ الشبكة /64 لأن المشترك الواحد يملكها كلها، بعد بسط «::» حتى لا تدخل بقية العنوان في المفتاح. */
export function ipKey(ip: string) {
  if (!ip.includes(":")) return ip;
  const [a, b] = ip.split("::"), head = a ? a.split(":") : [], tail = b ? b.split(":") : [];
  const all = b === undefined ? head : [...head, ...Array<string>(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  return all.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}

const LEVEL: Record<Role, number> = { viewer: 0, operator: 1, admin: 2, owner: 3 };
export function need(c: Context<HonoEnv>, role: Role) {
  const auth = c.get("auth");
  if (LEVEL[auth.role] < LEVEL[role]) throw new AppError("forbidden", 403);
  return auth;
}

/** سقف لعدد الصفوف التي يحفظها العميل الواحد، فلا يستهلك حساب واحد سعة قاعدة البيانات المشتركة. */
export async function room(env: AppEnv, tenantId: string, table: "campaigns" | "templates" | "groups" | "imports" | "suppressions", max: number) {
  const where = table === "campaigns" ? " AND status='draft'" : table === "templates" ? " AND status='DRAFT'" : "";
  const r = await env.DB.prepare(`SELECT COUNT(*) n FROM (SELECT 1 FROM ${table} WHERE tenant_id=?${where} LIMIT ?)`).bind(tenantId, max).first<{ n: number }>();
  if (r!.n >= max) throw new AppError("too_many", 409, { max });
}

export function audit(c: Context<HonoEnv>, action: string, targetId?: string | null, meta?: unknown) {
  const a = c.get("auth");
  return auditRaw(c.env, a.tenantId, a.userId, action, targetId, meta, c.req.header("cf-connecting-ip"));
}
export function auditRaw(env: AppEnv, tenantId: string, userId: string | null, action: string, targetId?: string | null, meta?: unknown, ip?: string) {
  return env.DB.prepare("INSERT INTO audit_logs VALUES (?,?,?,?,?,?,?,?)")
    .bind(id(), tenantId, userId, action, targetId ?? null, meta ? JSON.stringify(meta) : null, ip ?? null, Date.now())
    .run();
}
export function logIntegration(env: AppEnv, tenantId: string | null, source: string, message: string, meta?: unknown) {
  return env.DB.prepare("INSERT INTO integration_logs VALUES (?,?,?,?,?,?)")
    .bind(id(), tenantId, source, message.slice(0, 500), meta ? JSON.stringify(meta).slice(0, 2000) : null, Date.now())
    .run();
}
