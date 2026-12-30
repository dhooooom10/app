import { Hono } from "hono";
import type { Report, ReportRow } from "../../shared/api";
import type { HonoEnv } from "../env";
import { DAY } from "../lib/util";

const KEYS = ["accepted", "delivered", "read", "failed", "attempted", "replied", "stopped"] as const;
const SUMS = `SUM(m.accepted_at IS NOT NULL) accepted, SUM(m.delivered_at IS NOT NULL OR m.read_at IS NOT NULL) delivered, SUM(m.read_at IS NOT NULL) "read",
  SUM(m.status='failed') failed, SUM(m.accepted_at IS NOT NULL OR m.status='failed') attempted, SUM(m.replied_at IS NOT NULL) replied, SUM(m.stopped_at IS NOT NULL) stopped`;
const pick = (r: any) => Object.fromEntries(KEYS.map((k) => [k, r?.[k] ?? 0])) as Report["total"];

/** مقارنة الحملات الفعلية التي بدأت خلال الفترة، مع الفترة السابقة المساوية لها. التجريبية لا تدخل في النسب. */
export const reports = new Hono<HonoEnv>().get("/", async (c) => {
  const t = c.get("auth").tenantId, db = c.env.DB;
  const days = [30, 90, 365].includes(Number(c.req.query("days"))) ? Number(c.req.query("days")) : 30;
  const num = c.req.query("number")?.slice(0, 64) || null, to = Date.now(), from = to - days * DAY;
  const scope = "k.tenant_id=?1 AND k.is_test=0 AND k.started_at>=?2 AND k.started_at<?3 AND (?4 IS NULL OR k.number_id=?4)";
  const join = "FROM campaigns k JOIN campaign_messages m ON m.campaign_id=k.id AND m.tenant_id=k.tenant_id";
  const [rows, prev, errors] = await db.batch<any>([
    db.prepare(`SELECT k.id, k.name, k.number_id numberId, k.template_id templateId, k.started_at startedAt, ${SUMS} ${join} WHERE ${scope} GROUP BY k.id ORDER BY k.started_at DESC`).bind(t, from, to, num),
    db.prepare(`SELECT ${SUMS} ${join} WHERE ${scope}`).bind(t, from - days * DAY, from, num),
    db.prepare(`SELECT m.error_code code, COUNT(*) n ${join} WHERE ${scope} AND m.status='failed' GROUP BY m.error_code ORDER BY n DESC LIMIT 10`).bind(t, from, to, num),
  ]);
  const list = rows!.results as ReportRow[];
  return c.json<Report>({ rows: list, total: pick(Object.fromEntries(KEYS.map((k) => [k, list.reduce((s, r) => s + r[k], 0)]))), previous: pick(prev!.results[0]), errors: errors!.results, from, to });
});
