import { BRAND } from "../../shared/brand";
import { Hono } from "hono";
import { z } from "zod";
import type { HonoEnv } from "../env";
import { newToken, sha256 } from "../lib/crypto";
import { notice } from "../lib/mail";
import { enforce, planOf, usage } from "../lib/plan";
import { AppError, audit, body, DAY, id, need, notFound } from "../lib/util";

const role = z.enum(["admin", "operator", "viewer"]);

/** المدير يدير المشغّلين والمشاهدين، والمالك وحده يدير المديرين. */
export const team = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const { tenantId } = need(c, "admin");
    const [m, i] = await c.env.DB.batch<any>([
      c.env.DB.prepare("SELECT u.id, u.name, u.email, m.role FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.tenant_id=? ORDER BY u.created_at").bind(tenantId),
      c.env.DB.prepare("SELECT id, email, role, expires_at expiresAt FROM invites WHERE tenant_id=? ORDER BY created_at DESC").bind(tenantId),
    ]);
    return c.json({ members: m!.results, invites: i!.results, max: (await planOf(c.env, tenantId)).limits.users });
  })
  .post("/invites", async (c) => {
    const b = await body(c, z.object({ email: z.string().trim().toLowerCase().pipe(z.email().max(200)), role }));
    const a = need(c, b.role === "admin" ? "owner" : "admin");
    const u = await c.env.DB.prepare("SELECT u.name, u.email_verified_at v, t.name org FROM users u, tenants t WHERE u.id=? AND t.id=?").bind(a.userId, a.tenantId).first<any>();
    if (!u.v) throw new AppError("email_unverified", 403);
    if (await c.env.DB.prepare("SELECT 1 FROM users WHERE email=?").bind(b.email).first()) throw new AppError("invite_taken", 409);
    await c.env.DB.prepare("DELETE FROM invites WHERE tenant_id=? AND (email=? OR expires_at<?)").bind(a.tenantId, b.email, Date.now()).run();
    const [{ limits }, used] = await Promise.all([planOf(c.env, a.tenantId), usage(c.env, a.tenantId)]);
    enforce(used.users + 1, limits.users, "plan_users");
    if (!(await c.env.AUTH_LIMITER.limit({ key: `invite:${a.tenantId}` })).success) throw new AppError("rate_limited", 429);
    const token = newToken(), iid = id(), now = Date.now();
    const r = await c.env.DB.prepare("INSERT INTO invites SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE (SELECT COUNT(*) FROM memberships WHERE tenant_id=?3)+(SELECT COUNT(*) FROM invites WHERE tenant_id=?3 AND expires_at>?7)<?8").bind(iid, sha256(token), a.tenantId, b.email, b.role, now + 7 * DAY, now, limits.users).run();
    if (!r.meta.changes) throw new AppError("plan_users", 403, { max: limits.users });
    const org = u.org.slice(0, 80);
    await notice(c.env, b.email, "ar", "invite", [`دعوة للانضمام إلى ${org}`, `دعاك ${u.name} للعمل على حملات ${org} في ${BRAND.ar}. الرابط صالح 7 أيام.\n${u.name} invited you to ${org} on ${BRAND.en}. The link is valid for 7 days.`, "قبول الدعوة | Accept"], `${c.env.APP_URL}/join?token=${token}`);
    await audit(c, "team.invited", iid, { role: b.role });
    return c.json({ id: iid }, 201);
  })
  .delete("/invites/:id", async (c) => {
    const a = need(c, "admin");
    const r = await c.env.DB.prepare("DELETE FROM invites WHERE id=? AND tenant_id=? AND (role<>'admin' OR ?='owner')").bind(c.req.param("id"), a.tenantId, a.role).run();
    if (!r.meta.changes) throw notFound();
    return c.json({ ok: true });
  })
  .patch("/:userId", async (c) => {
    const b = await body(c, z.object({ role }));
    const a = need(c, b.role === "admin" ? "owner" : "admin");
    const r = await c.env.DB.prepare("UPDATE memberships SET role=? WHERE tenant_id=? AND user_id=? AND role<>'owner' AND (role<>'admin' OR ?='owner')").bind(b.role, a.tenantId, c.req.param("userId"), a.role).run();
    if (!r.meta.changes) throw notFound();
    await audit(c, "team.role", c.req.param("userId"), { role: b.role });
    return c.json({ ok: true });
  })
  .delete("/:userId", async (c) => {
    const a = need(c, "admin"), uid = c.req.param("userId");
    const r = await c.env.DB.prepare("DELETE FROM memberships WHERE tenant_id=? AND user_id=? AND role<>'owner' AND (role<>'admin' OR ?='owner')").bind(a.tenantId, uid, a.role).run();
    if (!r.meta.changes) throw notFound();
    // لكل مستخدم جهة واحدة، فإزالته منها تحذف حسابه وجلساته ويستطيع التسجيل من جديد
    await c.env.DB.prepare("DELETE FROM users WHERE id=? AND NOT EXISTS (SELECT 1 FROM memberships WHERE user_id=users.id)").bind(uid).run();
    await audit(c, "team.removed", uid);
    return c.json({ ok: true });
  });
