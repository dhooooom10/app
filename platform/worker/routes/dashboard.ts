import { Hono } from "hono";
import type { HonoEnv } from "../env";
import { planOf, usage } from "../lib/plan";
import { DAY } from "../lib/util";
import { tzOffset } from "../../shared/time";

export const dashboard = new Hono<HonoEnv>().get("/", async (c) => {
  const { tenantId: t, timezone } = c.get("auth");
  const days = [7, 30, 90].includes(Number(c.req.query("days"))) ? Number(c.req.query("days")) : 30;
  const now = Date.now(), off = tzOffset(timezone, now);
  const today = Math.floor((now + off) / DAY);
  const from = (today - days + 1) * DAY - off;
  const [totals, series, camps, plan, used] = await Promise.all([
    // الرسائل الفاشلة قد لا تُقبل أصلاً، لذا نحسبها بوقت الفشل
    c.env.DB.prepare(
      `SELECT SUM(accepted_at>=?1) sent, SUM(accepted_at>=?1 AND (delivered_at IS NOT NULL OR read_at IS NOT NULL)) delivered, SUM(accepted_at>=?1 AND read_at IS NOT NULL) "read",
         SUM(status='failed' AND failed_at>=?1) failed, SUM(COALESCE(accepted_at>=?1,0) OR (status='failed' AND failed_at>=?1)) attempted, COUNT(DISTINCT CASE WHEN accepted_at>=?1 THEN phone END) recipients
       FROM campaign_messages WHERE tenant_id=?2 AND (accepted_at>=?1 OR failed_at>=?1)`).bind(from, t).first<any>(),
    c.env.DB.prepare(
      `SELECT CAST((accepted_at+?1)/${DAY} AS INTEGER) d, COUNT(*) sent, SUM(delivered_at IS NOT NULL OR read_at IS NOT NULL) delivered, SUM(read_at IS NOT NULL) "read"
       FROM campaign_messages WHERE tenant_id=?2 AND accepted_at>=?3 GROUP BY d`).bind(off, t, from).all<any>(),
    c.env.DB.prepare("SELECT COUNT(*) total, SUM(started_at IS NOT NULL) launched, SUM(status IN ('running','scheduled')) active FROM campaigns WHERE tenant_id=? AND status<>'draft'").bind(t).first<any>(),
    planOf(c.env, t), usage(c.env, t),
  ]);
  const by = new Map(series.results.map((r) => [r.d, r]));
  return c.json({
    days, attempted: totals.attempted ?? 0, sent: totals.sent ?? 0, delivered: totals.delivered ?? 0, read: totals.read ?? 0, failed: totals.failed ?? 0, recipients: totals.recipients ?? 0,
    campaigns: camps.total, launched: camps.launched ?? 0, active: camps.active ?? 0, plan, used,
    series: Array.from({ length: days }, (_, i) => {
      const d = today - days + 1 + i, r = by.get(d);
      return { date: new Date(d * DAY).toISOString().slice(0, 10), sent: r?.sent ?? 0, delivered: r?.delivered ?? 0, read: r?.read ?? 0 };
    }),
  });
});
