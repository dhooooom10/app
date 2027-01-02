import { Hono, type MiddlewareHandler } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import type { ExtMe, LinkedExtension, Role } from "../../shared/api";
import type { HonoEnv } from "../env";
import { spendRequest } from "../lib/capacity";
import { newToken, sha256 } from "../lib/crypto";
import { AppError, audit, auditRaw, body, DAY, id, ipKey, MINUTE } from "../lib/util";
import { planOf } from "../lib/plan";
import { campaigns } from "./campaigns";
import { contacts, groups } from "./contacts";
import { templates } from "./templates";
import { whatsapp } from "./whatsapp";

const CODE_TTL = 5 * MINUTE, KEY_TTL = 30 * DAY, MAX = 5;
// بلا حروف متشابهة (I O 0 1). 32 رمزاً، فلا انحياز عند أخذ خمس بتات من كل بايت
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => [...crypto.getRandomValues(new Uint8Array(10))].map((b) => ABC[b & 31]).join("");
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** ما يُسمح للإضافة به، ولا شيء غيره: لا إعدادات ولا ربط ولا فواتير ولا فريق ولا تصدير ولا حذف. */
const ALLOWED = [
  /^GET \/(me|templates|groups|campaigns|contacts|contacts\/fields|whatsapp\/accounts)$/,
  /^GET \/campaigns\/[0-9a-f]{32}$/,
  /^POST \/(contacts|campaigns|campaigns\/count|unlink)$/,
  /^PUT \/campaigns\/[0-9a-f]{32}$/,
  /^POST \/campaigns\/[0-9a-f]{32}\/(preflight|launch|pause|resume|cancel)$/,
];

const requireKey: MiddlewareHandler<HonoEnv> = async (c, next) => {
  const key = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(c.req.header("authorization") ?? "")?.[1];
  if (!key) throw new AppError("unauthenticated", 401);
  const now = Date.now(), hash = sha256(key);
  const s = await c.env.DB.prepare(
    `SELECT x.user_id, x.tenant_id, x.used_at, m.role, t.status, t.country, t.timezone FROM extensions x
     JOIN memberships m ON m.user_id=x.user_id AND m.tenant_id=x.tenant_id JOIN tenants t ON t.id=x.tenant_id
     WHERE x.secret_hash=? AND x.linked=1 AND x.expires_at>?`).bind(hash, now).first<{ user_id: string; tenant_id: string; used_at: number | null; role: Role; status: string; country: string; timezone: string }>();
  if (!s) throw new AppError("unauthenticated", 401);
  const path = c.req.path.replace(/^\/api\/ext/, "");
  if (!ALLOWED.some((r) => r.test(`${c.req.method} ${path}`))) throw new AppError("not_found", 404);
  if (s.status !== "active" && c.req.method !== "GET" && path !== "/unlink") throw new AppError("tenant_suspended", 403);
  if (!(await c.env.API_LIMITER.limit({ key: s.user_id })).success) throw new AppError("rate_limited", 429);
  if (c.req.method !== "GET" && !/\/(pause|cancel|unlink)$/.test(path)) await spendRequest(c.env, s.tenant_id);
  if (now - (s.used_at ?? 0) > DAY) await c.env.DB.prepare("UPDATE extensions SET used_at=? WHERE secret_hash=?").bind(now, hash).run();
  c.set("auth", { userId: s.user_id, tenantId: s.tenant_id, role: s.role, sessionHash: hash, country: s.country, timezone: s.timezone });
  await next();
};

/**
 * واجهة الإضافة. المصادقة بمفتاح في الترويسة لا بالكوكي، فلا يستطيع موقع آخر استعمال جلسة المستخدم هنا،
 * ولا تطلب الإضافة صلاحية الوصول إلى أي موقع.
 */
export const extension = new Hono<HonoEnv>()
  .use("*", cors({ origin: (o) => (/^chrome-extension:\/\/[a-p]{32}$/.test(o) ? o : null), allowHeaders: ["authorization", "content-type"], allowMethods: ["GET", "POST", "PUT"], maxAge: 600 }))
  .use("*", async (c, next) => { await next(); c.header("cache-control", "no-store"); })
  .post("/link", async (c) => {
    const b = await body(c, z.object({ code: z.string().max(40), browser: z.enum(["Chrome", "Edge"]) }));
    if (!(await c.env.AUTH_LIMITER.limit({ key: `ext:${ipKey(c.req.header("cf-connecting-ip") ?? "local")}` })).success) throw new AppError("rate_limited", 429);
    const key = newToken(), now = Date.now();
    // الرمز يُستبدل بالمفتاح في العبارة نفسها: استعمال ثانٍ أو متزامن لا يجد سطراً
    const r = await c.env.DB.prepare("UPDATE extensions SET secret_hash=?, linked=1, browser=?, used_at=?, expires_at=? WHERE secret_hash=? AND linked=0 AND expires_at>? RETURNING id, tenant_id, user_id")
      .bind(sha256(key), b.browser, now, now + KEY_TTL, sha256(`code:${clean(b.code)}`), now).first<{ id: string; tenant_id: string; user_id: string }>();
    if (!r) throw new AppError("link_code", 400);
    await auditRaw(c.env, r.tenant_id, r.user_id, "extension.linked", r.id, { browser: b.browser }, c.req.header("cf-connecting-ip"));
    return c.json({ key }, 201);
  })
  .use("*", requireKey)
  .get("/me", async (c) => {
    const a = c.get("auth"), plan = await planOf(c.env, a.tenantId);
    const r = await c.env.DB.prepare("SELECT u.name, u.email_verified_at v, t.name org, t.status, x.expires_at FROM users u, tenants t, extensions x WHERE u.id=? AND t.id=? AND x.secret_hash=?").bind(a.userId, a.tenantId, a.sessionHash).first<any>();
    return c.json<ExtMe>({ name: r.name, org: r.org, role: a.role, status: r.status, timezone: a.timezone, emailVerified: !!r.v, planAr: plan.nameAr, planEn: plan.nameEn, expiresAt: r.expires_at });
  })
  .post("/unlink", async (c) => {
    await c.env.DB.prepare("DELETE FROM extensions WHERE secret_hash=?").bind(c.get("auth").sessionHash).run();
    await audit(c, "extension.unlinked");
    return c.json({ ok: true });
  })
  .route("/campaigns", campaigns).route("/contacts", contacts).route("/groups", groups).route("/templates", templates).route("/whatsapp", whatsapp)
  .all("*", () => { throw new AppError("not_found", 404); });

/** إدارة الإضافات من المنصة نفسها، بجلسة المستخدم. */
export const extensions = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const a = c.get("auth");
    const { results } = await c.env.DB.prepare("SELECT id, browser, created_at createdAt, used_at usedAt, expires_at expiresAt FROM extensions WHERE user_id=? AND tenant_id=? AND linked=1 AND expires_at>? ORDER BY created_at DESC").bind(a.userId, a.tenantId, Date.now()).all<LinkedExtension>();
    return c.json(results);
  })
  .post("/code", async (c) => {
    const a = c.get("auth"), code = newCode(), now = Date.now();
    const r = await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM extensions WHERE user_id=? AND (linked=0 OR expires_at<?)").bind(a.userId, now),
      c.env.DB.prepare("INSERT INTO extensions (id,tenant_id,user_id,secret_hash,created_at,expires_at) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM extensions WHERE user_id=?)<?").bind(id(), a.tenantId, a.userId, sha256(`code:${code}`), now, now + CODE_TTL, a.userId, MAX),
    ]);
    if (!r[1]!.meta.changes) throw new AppError("too_many", 409, { max: MAX });
    return c.json({ code: `${code.slice(0, 5)}-${code.slice(5)}`, expiresAt: now + CODE_TTL }, 201);
  })
  .delete("/:id", async (c) => {
    const a = c.get("auth");
    const r = await c.env.DB.prepare("DELETE FROM extensions WHERE id=? AND user_id=? AND tenant_id=?").bind(c.req.param("id"), a.userId, a.tenantId).run();
    if (!r.meta.changes) throw new AppError("not_found", 404);
    await audit(c, "extension.unlinked", c.req.param("id"));
    return c.json({ ok: true });
  });
