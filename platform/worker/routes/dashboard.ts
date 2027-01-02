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
  const [series, fails, camps, people, blocked, plan, used] = await Promise.all([
    // مرور واحد على رسائل الفترة يكفي الأيام والمراحل وأوقات القراءة: الحد اليومي للقراءة من القاعدة مشترك
    c.env.DB.prepare(
      `SELECT CAST((accepted_at+?1)/${DAY} AS INTEGER) d, CAST((read_at+?1)/${DAY / 8} AS INTEGER)%56 slot, COUNT(*) sent, SUM(delivered_at IS NOT NULL OR read_at IS NOT NULL) delivered, SUM(replied_at IS NOT NULL) replied
       FROM campaign_messages WHERE tenant_id=?2 AND accepted_at>=?3 GROUP BY d, slot`).bind(off, t, from).all<{ d: number; slot: number | null; sent: number; delivered: number; replied: number }>(),
    // الرسائل الفاشلة قد لا تُقبل أصلاً، لذا نحسبها بوقت الفشل
    c.env.DB.prepare(
      `SELECT error_code code, COUNT(*) n, SUM(accepted_at IS NULL OR accepted_at<?2) apart FROM campaign_messages
       WHERE tenant_id=?1 AND failed_at>=?2 AND status='failed' GROUP BY error_code ORDER BY n DESC`).bind(t, from).all<{ code: number | null; n: number; apart: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) total, SUM(started_at IS NOT NULL) launched, SUM(status IN ('running','scheduled')) active FROM campaigns WHERE tenant_id=? AND status<>'draft'").bind(t).first<any>(),
    c.env.DB.prepare("SELECT COUNT(*) total, SUM(consent='granted') granted, SUM(consent='none') none FROM contacts WHERE tenant_id=?").bind(t).first<any>(),
    c.env.DB.prepare("SELECT SUM(c.consent='granted') granted, SUM(c.consent='none') none FROM suppressions s JOIN contacts c ON c.tenant_id=s.tenant_id AND c.phone=s.phone WHERE s.tenant_id=?").bind(t).first<any>(),
    planOf(c.env, t), usage(c.env, t),
  ]);
  const by = new Map<number, { sent: number; delivered: number; read: number }>(), sum = { sent: 0, delivered: 0, read: 0, replied: 0 };
  // 7 أيام × 8 فترات، واليوم الأول الأحد
  const reads = Array.from({ length: 7 }, () => Array<number>(8).fill(0));
  for (const r of series.results) {
    const read = r.slot === null ? 0 : r.sent, x = by.get(r.d) ?? { sent: 0, delivered: 0, read: 0 };
    x.sent += r.sent; x.delivered += r.delivered; x.read += read; by.set(r.d, x);
    sum.sent += r.sent; sum.delivered += r.delivered; sum.read += read; sum.replied += r.replied;
    // بداية العدّ 1 يناير 1970 كانت خميساً
    if (r.slot !== null) reads[(Math.floor(r.slot / 8) + 4) % 7]![r.slot % 8]! += read;
  }
  const failed = fails.results.reduce((n, r) => n + r.n, 0), apart = fails.results.reduce((n, r) => n + r.apart, 0);
  const ready = (people.granted ?? 0) - (blocked.granted ?? 0), none = (people.none ?? 0) - (blocked.none ?? 0);
  return c.json({
    days, ...sum, failed, attempted: sum.sent + apart, errors: fails.results.slice(0, 3).map(({ code, n }) => ({ code, n })), reads,
    audience: { ready, none, blocked: people.total - ready - none },
    campaigns: camps.total, launched: camps.launched ?? 0, active: camps.active ?? 0, plan, used,
    series: Array.from({ length: days }, (_, i) => {
      const d = today - days + 1 + i, r = by.get(d);
      return { date: new Date(d * DAY).toISOString().slice(0, 10), sent: r?.sent ?? 0, delivered: r?.delivered ?? 0, read: r?.read ?? 0 };
    }),
  });
});
