import { Hono } from "hono";
import { z } from "zod";
import type { HonoEnv } from "../env";
import { monthStart, planOf } from "../lib/plan";
import { AppError, body, need } from "../lib/util";
import { suggest } from "../lib/writer";

/** يقترح نصاً في المحرر فقط. لا يحفظ ولا يرسل، ولا تصل إلى النموذج أي بيانات من جهات الاتصال. */
export const assistant = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const { tenantId } = c.get("auth");
    const [{ limits }, r] = await Promise.all([planOf(c.env, tenantId), c.env.DB.prepare("SELECT used FROM ai_usage WHERE tenant_id=? AND month=?").bind(tenantId, monthStart()).first<{ used: number }>()]);
    return c.json({ ready: !!c.env.ANTHROPIC_API_KEY, used: r?.used ?? 0, max: limits.ai_per_month });
  })
  .post("/", async (c) => {
    const { tenantId, userId } = need(c, "operator");
    const b = await body(c, z.object({ goal: z.string().trim().min(8).max(600), language: z.enum(["ar", "en"]), category: z.enum(["MARKETING", "UTILITY"]) }));
    if (!c.env.ANTHROPIC_API_KEY) throw new AppError("ai_unavailable", 503);
    if (!(await c.env.AUTH_LIMITER.limit({ key: `ai:${tenantId}` })).success) throw new AppError("rate_limited", 429);
    const u = await c.env.DB.prepare("SELECT email_verified_at v FROM users WHERE id=?").bind(userId).first<any>();
    if (!u.v) throw new AppError("email_unverified", 403);
    const { limits } = await planOf(c.env, tenantId), month = monthStart(), max = limits.ai_per_month;
    // نحجز المحاولة قبل الاستدعاء، فلا تتجاوز الطلبات المتزامنة الحد
    const take = max > 0 && (await c.env.DB.prepare("INSERT INTO ai_usage (tenant_id,month,used) VALUES (?1,?2,1) ON CONFLICT DO UPDATE SET used=used+1 WHERE used<?3").bind(tenantId, month, max).run()).meta.changes;
    if (!take) throw new AppError("plan_ai", 403, { max });
    try {
      const r = await suggest(c.env, b);
      await c.env.DB.prepare("UPDATE ai_usage SET tokens_in=tokens_in+?, tokens_out=tokens_out+? WHERE tenant_id=? AND month=?").bind(r.tokensIn, r.tokensOut, tenantId, month).run();
      return c.json(r.suggestion);
    } catch (e) {
      // العطل لا يُحسب على العميل. أما الرد المرفوض أو غير الصالح فمدفوع التكلفة ويُحسب، وإلا أمكن تكراره بلا حد
      if (e instanceof AppError && e.detail === "unbilled") await c.env.DB.prepare("UPDATE ai_usage SET used=MAX(0,used-1) WHERE tenant_id=? AND month=?").bind(tenantId, month).run();
      throw e;
    }
  });
