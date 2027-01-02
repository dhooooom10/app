import { Hono } from "hono";
import { z } from "zod";
import { MAX_RATE, TEST_MAX, type Audience, type Campaign, type Check, type Counts, type Preflight, type VarMap } from "../../shared/api";
import { extractAll, templateVars } from "../../shared/template";
import { normalizeText } from "../../shared/text";
import type { AppEnv, HonoEnv } from "../env";
import { monthStart, planOf } from "../lib/plan";
import { toCampaign, toTemplate } from "../lib/rows";
import { AppError, audit, body, DAY, id, logIntegration, MINUTE, need, notFound, room } from "../lib/util";
import { dailyRoom, limitUsage, spendResumed } from "../lib/capacity";
import { MetaError } from "../meta/client";
import { estimate } from "../meta/costs";
import { tzOffset } from "../../shared/time";
import { accountToken, refreshNumber } from "./whatsapp";
import { ownMedia, syncTemplates } from "./templates";

const ref = z.string().max(64);
const varSource = z.discriminatedUnion("type", [
  z.object({ type: z.literal("field"), key: z.string().min(1).max(60), fallback: z.string().max(300) }),
  z.object({ type: z.literal("text"), value: z.string().max(300) }),
]);
/** منطقة زمنية يعرفها المتصفح والخادم، وإلا تعطل حساب الموعد والفحص. */
const zone = z.string().max(60).refine((v) => { try { new Intl.DateTimeFormat("en", { timeZone: v }); return true; } catch { return false; } });
const input = z.object({
  name: z.string().trim().min(1).max(120), description: z.string().max(500).default(""),
  numberId: ref.nullable(), templateId: ref.nullable(), headerMediaId: ref.nullable(),
  audience: z.discriminatedUnion("type", [
    z.object({ type: z.literal("none") }), z.object({ type: z.literal("all") }),
    z.object({ type: z.literal("groups"), ids: z.array(ref).max(200) }), z.object({ type: z.literal("contacts"), ids: z.array(ref).max(1000) }),
  ]),
  varMap: z.record(z.string().max(60), varSource).refine((m) => Object.keys(m).length <= 20),
  isTest: z.boolean(), rate: z.number().int().min(1).max(MAX_RATE), timezone: zone,
  scheduledAt: z.number().int().nullable(),
});

/** شرط SQL لاختيار الجمهور على الجدول c. كل استخدام له يقيّد tenant_id صراحةً. */
function audienceSql(t: string, a: Audience): { sql: string; args: unknown[] } {
  if (a.type === "all") return { sql: "c.tenant_id=?", args: [t] };
  if (a.type === "groups") return { sql: "c.tenant_id=? AND c.id IN (SELECT contact_id FROM group_members WHERE tenant_id=? AND group_id IN (SELECT value FROM json_each(?)))", args: [t, t, JSON.stringify(a.ids)] };
  if (a.type === "contacts") return { sql: "c.tenant_id=? AND c.id IN (SELECT value FROM json_each(?))", args: [t, JSON.stringify(a.ids)] };
  return { sql: "c.tenant_id=? AND 0", args: [t] };
}
const NOT_SUPPRESSED = "NOT EXISTS (SELECT 1 FROM suppressions s WHERE s.tenant_id=c.tenant_id AND s.phone=c.phone)";
const ELIGIBLE = `c.consent='granted' AND ${NOT_SUPPRESSED}`;

function countAudience(env: AppEnv, tenantId: string, a: Audience) {
  const w = audienceSql(tenantId, a);
  return env.DB.prepare(
    `SELECT COUNT(*) total, COALESCE(SUM(sup),0) suppressed, COALESCE(SUM(NOT sup AND consent<>'granted'),0) no_consent, COALESCE(SUM(NOT sup AND consent='granted'),0) eligible
     FROM (SELECT c.consent, NOT (${NOT_SUPPRESSED}) sup FROM contacts c WHERE ${w.sql})`).bind(...w.args).first<any>();
}

const BUILTIN: Record<string, string> = { __proto__: null as never, name: "c.name", org: "c.org", email: "c.email", phone: "c.phone" };
function valueSql(key: string): { sql: string; args: unknown[] } {
  const col = BUILTIN[key];
  return col ? { sql: `trim(${col})`, args: [] } : { sql: "trim(COALESCE((SELECT j.value FROM json_each(c.fields) j WHERE j.key=?),''))", args: [key] };
}

/** ما استُهلك من رسائل الشهر: ما قبلته Meta وما ينتظر في حملات قائمة. */
const SPENT = `((SELECT COUNT(*) FROM campaign_messages WHERE tenant_id=? AND accepted_at>=?) +
  (SELECT COUNT(*) FROM campaign_messages m JOIN campaigns k ON k.id=m.campaign_id WHERE m.tenant_id=? AND k.status IN ('running','paused') AND m.status IN ('pending','sending')))`;

/** فحص ما قبل الإطلاق. live: يحدّث حالة الرقم والقالب من Meta قبل الحكم. */
export async function preflight(env: AppEnv, tenantId: string, cam: Campaign, live: boolean): Promise<Preflight> {
  const checks: Check[] = [];
  const add = (code: string, level: Check["level"], value?: Check["value"], extra?: string) => checks.push({ code, level, value, extra });

  // الرقم والاتصال
  let limit: number | null = null, limitUsed = 0;
  if (live && cam.numberId) await refreshNumber(env, cam.numberId, tenantId);
  const num = cam.numberId ? await env.DB.prepare(
    "SELECT n.*, a.status astatus, a.waba_id, a.token_enc FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id WHERE n.id=? AND n.tenant_id=?").bind(cam.numberId, tenantId).first<any>() : null;
  if (!num) add("number_missing", "block");
  else if (num.astatus !== "connected") add("number_disconnected", "block", num.astatus);
  else if (num.status && num.status !== "CONNECTED") add("number_not_ready", "block", num.status);
  else {
    add("number_ok", "ok", num.display_phone);
    if (num.quality === "RED") add("quality_red", "block");
    else if (num.quality === "YELLOW") add("quality_yellow", "warn");
  }

  // القالب
  if (live && num?.astatus === "connected" && cam.templateId) {
    try { await syncTemplates(env, tenantId, num.account_id, num.waba_id, await accountToken(env, num)); }
    catch (e) { if (!(e instanceof MetaError)) throw e; await logIntegration(env, tenantId, "meta.template_sync", e.message, { code: e.code }); }
  }
  const trow = cam.templateId ? await env.DB.prepare("SELECT * FROM templates WHERE id=? AND tenant_id=?").bind(cam.templateId, tenantId).first<any>() : null;
  const tpl = trow && toTemplate(trow);
  if (!tpl) add("template_missing", "block");
  else {
    if (tpl.status !== "APPROVED") add("template_not_approved", "block", tpl.status);
    else if (!tpl.supported) add("template_unsupported", "block");
    else if (num && tpl.accountId !== num.account_id) add("template_other_account", "block");
    else add("template_ok", "ok", tpl.title);
    if (!["NONE", "TEXT"].includes(tpl.headerType) && !(cam.headerMediaId ?? tpl.headerMediaId)) add("media_missing", "block");
  }

  // المستلمون والموافقات
  const w = audienceSql(tenantId, cam.audience);
  const r = await countAudience(env, tenantId, cam.audience);
  const memberships = cam.audience.type === "groups"
    ? (await env.DB.prepare("SELECT COUNT(*) n FROM group_members WHERE tenant_id=? AND group_id IN (SELECT value FROM json_each(?))").bind(tenantId, JSON.stringify(cam.audience.ids)).first<any>()).n : r.total;
  const overlap = memberships - r.total;
  if (!r.total) add("audience_empty", "block");
  else if (!r.eligible) add("none_eligible", "block");
  else add("eligible", "ok", r.eligible);
  if (overlap) add("overlap", "ok", overlap);
  if (r.no_consent) add("no_consent", "warn", r.no_consent);
  if (r.suppressed) add("suppressed", "warn", r.suppressed);
  if (cam.isTest && r.eligible > TEST_MAX) add("test_too_many", "block", TEST_MAX);

  let invalid = 0;
  if (cam.audience.type === "groups") invalid = (await env.DB.prepare("SELECT COALESCE(SUM(invalid_count),0) n FROM imports WHERE tenant_id=? AND group_id IN (SELECT value FROM json_each(?))").bind(tenantId, JSON.stringify(cam.audience.ids)).first<any>()).n;
  if (r.eligible) {
    const seen = (x: string, ...args: unknown[]) => env.DB.prepare(`SELECT COUNT(*) n FROM contacts c WHERE ${w.sql} AND ${ELIGIBLE} AND EXISTS (SELECT 1 FROM campaign_messages m WHERE m.contact_id=c.id AND m.tenant_id=c.tenant_id AND ${x})`).bind(...w.args, ...args);
    const [bad, recent] = await env.DB.batch<any>([seen("m.error_code=131026"), seen("m.accepted_at>=?", Date.now() - DAY)]);
    if (bad!.results[0].n) add("not_on_whatsapp", "warn", bad!.results[0].n);
    if (recent!.results[0].n && !cam.isTest) add("recent", "warn", recent!.results[0].n);
  }

  // التوقيت
  const at = cam.scheduledAt ?? Date.now(), hour = new Date(at + tzOffset(cam.timezone, at)).getUTCHours();
  if (!cam.isTest && (hour >= 22 || hour < 8)) add("quiet_hours", "warn", hour);
  if (cam.scheduledAt !== null && cam.numberId) {
    const near = await env.DB.prepare("SELECT name FROM campaigns WHERE tenant_id=? AND number_id=? AND status='scheduled' AND id<>? AND scheduled_at BETWEEN ? AND ? LIMIT 1").bind(tenantId, cam.numberId, cam.id, at - 30 * MINUTE, at + 30 * MINUTE).first<any>();
    if (near) add("schedule_overlap", "warn", undefined, near.name);
  }

  // المتغيرات: كل متغير يحتاج مصدراً، وكل مستلم يحتاج قيمة أو بديلاً
  let varsOk = true;
  if (tpl) for (const v of templateVars(tpl)) {
    const s = cam.varMap[v];
    if (!s || (s.type === "text" && !s.value.trim())) { add("var_unmapped", "block", undefined, v); varsOk = false; continue; }
    if (s.type === "field" && !s.fallback.trim()) {
      const x = valueSql(s.key);
      const m = await env.DB.prepare(`SELECT COUNT(*) n FROM contacts c WHERE ${w.sql} AND ${ELIGIBLE} AND ${x.sql}=''`).bind(...w.args, ...x.args).first<any>();
      if (m.n) { add("var_missing", "block", m.n, v); varsOk = false; }
    }
  }
  if (tpl && varsOk && templateVars(tpl).length) add("vars_ok", "ok");

  // طول النص بعد تعبئة المتغيرات: ترفض Meta ما زاد عن 1024 حرفاً للنص و60 للعنوان
  if (tpl && varsOk && r.eligible) {
    const size = (text: string) => {
      const used = extractAll(text), args: unknown[] = [text.length - used.reduce((n, v) => n + v.raw, 0)];
      const sql = used.map(({ name }) => {
        const s = cam.varMap[name]!;
        if (s.type === "text") { args.push(s.value.length); return "+?"; }
        const x = valueSql(s.key); args.push(...x.args, s.fallback); return `+length(COALESCE(NULLIF(${x.sql},''),?))`;
      });
      return { sql: `(?${sql.join("")})`, args };
    };
    const parts = [{ ...size(tpl.body), max: 1024 }, ...(tpl.headerType === "TEXT" ? [{ ...size(tpl.headerText), max: 60 }] : [])];
    const m = await env.DB.prepare(`SELECT COUNT(*) n FROM contacts c WHERE ${w.sql} AND ${ELIGIBLE} AND (${parts.map((p) => `${p.sql}>${p.max}`).join(" OR ")})`).bind(...w.args, ...parts.flatMap((p) => p.args)).first<any>();
    if (m.n) add("too_long", m.n === r.eligible ? "block" : "warn", m.n);
  }

  // الحدود
  if (num) {
    ({ limit, used: limitUsed } = await limitUsage(env, tenantId, num.account_id));
    const left = limit === null ? Infinity : Math.max(0, limit - limitUsed);
    if (r.eligible > left) add("limit_exceeded", "warn", left, String(limit));
    else if (r.eligible) add("limit_ok", "ok", limit ?? -1);
    const busy = await env.DB.prepare("SELECT name FROM campaigns WHERE tenant_id=? AND number_id=? AND status='running' AND id<>? LIMIT 1").bind(tenantId, num.id, cam.id).first<any>();
    if (busy) add("number_busy", "warn", undefined, busy.name);
  }
  const { limits } = await planOf(env, tenantId);
  const month = await env.DB.prepare(`SELECT ${SPENT} n`).bind(tenantId, monthStart(at), tenantId).first<any>();
  if (month.n + r.eligible > limits.messages_per_month) add("plan_messages", "block", Math.max(0, limits.messages_per_month - month.n));
  const today = (await dailyRoom(env, at)).messages;
  if (r.eligible > today) add("platform_daily", "block", today);
  if (!cam.isTest && limits.campaigns_per_month !== null) {
    const m = await env.DB.prepare("SELECT COUNT(*) n FROM campaigns WHERE tenant_id=? AND is_test=0 AND started_at>=?").bind(tenantId, monthStart(at)).first<any>();
    if (m.n >= limits.campaigns_per_month) add("plan_campaigns", "block", limits.campaigns_per_month);
  }
  if (cam.scheduledAt !== null && !limits.scheduling) add("plan_scheduling", "block");
  if (num) {
    // بعد خفض الباقة تبقى الأرقام مرتبطة، ويُرسل من الأقدم ضمن الحد
    const m = await env.DB.prepare("SELECT COUNT(*) n FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id WHERE n.tenant_id=? AND a.status='connected' AND (n.created_at<? OR (n.created_at=? AND n.id<?))").bind(tenantId, num.created_at, num.created_at, num.id).first<any>();
    if (m.n >= limits.numbers) add("plan_number", "block", limits.numbers);
  }

  // التكلفة تقدير لا يمنع الإطلاق ولا يعطّله إن تعذّر
  let cost: Preflight["cost"] = null;
  if (live && num?.astatus === "connected" && tpl && r.eligible) {
    const by = (await env.DB.prepare(`SELECT substr(c.phone,1,4) p, COUNT(*) n FROM contacts c WHERE ${w.sql} AND ${ELIGIBLE} GROUP BY p`).bind(...w.args).all<{ p: string; n: number }>()).results;
    cost = await estimate(env, tenantId, num, tpl.category, by).catch((e) => { console.error("cost_failed", e); return null; });
  }

  return {
    invalid, cost, audience: r.total, eligible: r.eligible, overlap, noConsent: r.no_consent, suppressed: r.suppressed, limit, limitUsed,
    canLaunch: !checks.some((x) => x.level === "block"), checks, checkedAt: Date.now(),
  };
}

export const kick = (env: AppEnv, numberId: string) => env.SENDER.get(env.SENDER.idFromName(numberId)).kick(numberId);

/** يبدأ الحملة: لقطة المستلمين المؤهلين وتغيير الحالة في معاملة واحدة، فلا يُنشأ الطابور مرتين. */
export async function start(env: AppEnv, tenantId: string, cam: Campaign, from: "draft" | "scheduled", pf: Preflight) {
  const w = audienceSql(tenantId, cam.audience);
  const [{ limits }, t] = await Promise.all([planOf(env, tenantId), env.DB.prepare("SELECT * FROM templates WHERE id=? AND tenant_id=?").bind(cam.templateId, tenantId).first<any>()]);
  const parts: string[] = [], pargs: unknown[] = [];
  for (const k of t ? templateVars(toTemplate(t)) : []) {
    const s = cam.varMap[k];
    if (!s) continue;
    if (s.type === "text") { parts.push("?,?"); pargs.push(k, s.value); continue; }
    const x = valueSql(s.key);
    parts.push(`?,COALESCE(NULLIF(${x.sql},''),?)`); pargs.push(k, ...x.args, s.fallback);
  }
  const now = Date.now(), run = id();
  const res = await env.DB.batch([
    // scheduled_at شرط أيضاً: إن غيّر العميل الموعد أثناء الفحص فلا تنطلق في الموعد القديم
    // وحد الباقة شرط هنا أيضاً: حملتان تنطلقان معاً لا تتجاوزانه وإن اجتازت كل منهما الفحص وحدها
    env.DB.prepare(`UPDATE campaigns SET status='running', reason=?, started_at=?, resumed_at=?, preflight=?, updated_at=? WHERE id=? AND tenant_id=? AND status=? AND scheduled_at IS ?
        AND ${SPENT}+?<=? AND (is_test=1 OR ? IS NULL OR (SELECT COUNT(*) FROM campaigns x WHERE x.tenant_id=? AND x.is_test=0 AND x.started_at>=?)<?)`)
      .bind(run, now, now, JSON.stringify(pf), now, cam.id, tenantId, from, cam.scheduledAt, tenantId, monthStart(now), tenantId, pf.eligible, limits.messages_per_month,
        limits.campaigns_per_month, tenantId, monthStart(now), limits.campaigns_per_month),
    // الحد: جهة أُضيفت بعد الفحص لا تدخل، فلا تُتجاوز الباقة ولا سعة اليوم
    env.DB.prepare(
      `INSERT OR IGNORE INTO campaign_messages (id,tenant_id,campaign_id,account_id,contact_id,phone,name,params)
       SELECT lower(hex(randomblob(16))), c.tenant_id, k.id, n.account_id, c.id, c.phone, c.name, json_object(${parts.join(",")})
       FROM contacts c, campaigns k JOIN wa_numbers n ON n.id=k.number_id
       WHERE k.id=? AND k.tenant_id=? AND k.status='running' AND k.reason=? AND ${w.sql} AND ${ELIGIBLE} LIMIT ?`).bind(...pargs, cam.id, tenantId, run, ...w.args, pf.eligible),
    env.DB.prepare("UPDATE campaigns SET reason=NULL, total=(SELECT COUNT(*) FROM campaign_messages WHERE campaign_id=?1) WHERE id=?1 AND reason=?2").bind(cam.id, run),
  ]);
  if (!res[0]!.meta.changes) {
    const again = await preflight(env, tenantId, cam, false);
    throw again.canLaunch ? new AppError("campaign_state", 409) : new AppError("preflight_failed", 409, again);
  }
  await kick(env, cam.numberId!);
}

export const COUNTS = `COUNT(*) total, SUM(status IN ('pending','sending')) pending, SUM(accepted_at IS NOT NULL) accepted,
  SUM(delivered_at IS NOT NULL OR read_at IS NOT NULL) delivered, SUM(read_at IS NOT NULL) "read", SUM(status='failed') failed, SUM(accepted_at IS NOT NULL OR status='failed') attempted,
  SUM(status='unknown') unknown, SUM(status='skipped') skipped, SUM(status='cancelled') cancelled,
  SUM(replied_at IS NOT NULL) replied, SUM(stopped_at IS NOT NULL) stopped`;
export const toCounts = (r: any): Counts => Object.fromEntries(["total", "pending", "accepted", "delivered", "read", "failed", "attempted", "unknown", "skipped", "cancelled", "replied", "stopped"].map((k) => [k, r?.[k] ?? 0])) as unknown as Counts;

async function get(env: AppEnv, tenantId: string, cid: string) {
  const r = await env.DB.prepare("SELECT * FROM campaigns WHERE id=? AND tenant_id=?").bind(cid, tenantId).first<any>();
  if (!r) throw notFound();
  return { ...toCampaign(r), preflight: r.preflight ? (JSON.parse(r.preflight) as Preflight) : null };
}

async function checkRefs(env: AppEnv, t: string, b: z.infer<typeof input>) {
  const own = async (table: string, v: string | null) => {
    if (v && !(await env.DB.prepare(`SELECT 1 FROM ${table} WHERE id=? AND tenant_id=?`).bind(v, t).first())) throw notFound();
  };
  await Promise.all([own("wa_numbers", b.numberId), own("templates", b.templateId)]);
  if (b.headerMediaId) await ownMedia(env, t, b.headerMediaId);
}

/** تصفية مستلمي الحملة، للجدول والتصدير وحفظ المجموعة. */
function msgWhere(t: string, cid: string, q: { status?: string; q?: string; button?: string }) {
  const w = ["campaign_id=?", "tenant_id=?"], args: unknown[] = [cid, t];
  if (q.status && MSG_FILTER[q.status]) w.push(MSG_FILTER[q.status]!);
  if (q.button) { w.push("reply_button=?"); args.push(q.button); }
  if (q.q) { const s = q.q.trim().replace(/[\\%_]/g, "\\$&"); w.push("(name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')"); args.push(`%${s}%`, `%${normalizeText(s).replace(/[^\d]/g, "") || "—"}%`); }
  return { sql: w.join(" AND "), args };
}

const MSG_FILTER: Record<string, string> = {
  __proto__: null as never,
  pending: "status IN ('pending','sending')", accepted: "accepted_at IS NOT NULL", delivered: "(delivered_at IS NOT NULL OR read_at IS NOT NULL)",
  read: "read_at IS NOT NULL", failed: "status='failed'", unknown: "status='unknown'", skipped: "status='skipped'", cancelled: "status='cancelled'",
  replied: "replied_at IS NOT NULL", stopped: "stopped_at IS NOT NULL",
};

export const campaigns = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const t = c.get("auth").tenantId;
    const [list, counts] = await c.env.DB.batch<any>([
      c.env.DB.prepare("SELECT * FROM campaigns WHERE tenant_id=? ORDER BY created_at DESC LIMIT 200").bind(t),
      c.env.DB.prepare(`SELECT campaign_id, ${COUNTS} FROM campaign_messages WHERE tenant_id=?1 AND campaign_id IN (SELECT id FROM campaigns WHERE tenant_id=?1 ORDER BY created_at DESC LIMIT 200) AND campaign_id NOT IN (SELECT id FROM campaigns WHERE tenant_id=?1 AND counts IS NOT NULL) GROUP BY campaign_id`).bind(t),
    ]);
    const m = new Map(counts!.results.map((r) => [r.campaign_id, toCounts(r)]));
    return c.json(list!.results.map((r) => ({ ...toCampaign(r), audience: { type: "none" }, counts: r.counts ? JSON.parse(r.counts) : m.get(r.id) ?? toCounts(null) })));
  })
  .get("/:id", async (c) => {
    const t = c.get("auth").tenantId;
    const cam = await get(c.env, t, c.req.param("id"));
    const counts = toCounts(await c.env.DB.prepare(`SELECT ${COUNTS} FROM campaign_messages WHERE campaign_id=? AND tenant_id=?`).bind(cam.id, t).first());
    // كل استعلام يمر على رسائل الحملة كلها والصفحة تتحدث تلقائياً، فلا نطلب تفصيل ما لم يحدث
    const none = { results: [] };
    const [errors, buttons] = await Promise.all([
      !counts.failed ? none : c.env.DB.prepare("SELECT error_code code, COUNT(*) n FROM campaign_messages WHERE campaign_id=? AND tenant_id=? AND status='failed' GROUP BY error_code ORDER BY n DESC LIMIT 20").bind(cam.id, t).all(),
      !counts.replied ? none : c.env.DB.prepare("SELECT reply_button text, COUNT(*) n FROM campaign_messages WHERE campaign_id=? AND tenant_id=? AND reply_button IS NOT NULL GROUP BY reply_button ORDER BY n DESC LIMIT 10").bind(cam.id, t).all(),
    ]);
    return c.json({ ...cam, counts, errors: errors.results, buttons: buttons.results });
  })
  .get("/:id/messages", async (c) => {
    const t = c.get("auth").tenantId;
    const q = c.req.query();
    const size = Math.min(Math.max(Number(q.size) || 50, 1), 1000), page = Math.max(Number(q.page) || 1, 1);
    const { sql, args } = msgWhere(t, c.req.param("id"), q);
    const [rows, n] = await c.env.DB.batch<any>([
      c.env.DB.prepare(`SELECT id, CASE WHEN phone LIKE 'x:%' THEN '' ELSE phone END phone, name, status, attempts, error_code errorCode, error_detail errorDetail, accepted_at acceptedAt, sent_at sentAt, delivered_at deliveredAt, read_at readAt, failed_at failedAt, replied_at repliedAt, reply_button replyButton, stopped_at stoppedAt
        FROM campaign_messages WHERE ${sql} ORDER BY id LIMIT ? OFFSET ?`).bind(...args, size, (page - 1) * size),
      c.env.DB.prepare(`SELECT COUNT(*) n FROM campaign_messages WHERE ${sql}`).bind(...args),
    ]);
    return c.json({ items: rows!.results, total: n!.results[0].n });
  })
  .post("/", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, input);
    await Promise.all([checkRefs(c.env, a.tenantId, b), room(c.env, a.tenantId, "campaigns", 500)]);
    const cid = id(), now = Date.now();
    await c.env.DB.prepare(
      `INSERT INTO campaigns (id,tenant_id,name,description,number_id,template_id,header_media_id,audience,var_map,is_test,rate,timezone,scheduled_at,created_by,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(cid, a.tenantId, ...cols(b), a.userId, now, now).run();
    return c.json({ id: cid }, 201);
  })
  .put("/:id", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, input);
    await checkRefs(c.env, a.tenantId, b);
    const r = await c.env.DB.prepare(
      `UPDATE campaigns SET name=?,description=?,number_id=?,template_id=?,header_media_id=?,audience=?,var_map=?,is_test=?,rate=?,timezone=?,scheduled_at=?,reason=NULL,updated_at=?
       WHERE id=? AND tenant_id=? AND status='draft'`).bind(...cols(b), Date.now(), c.req.param("id"), a.tenantId).run();
    if (!r.meta.changes) { await get(c.env, a.tenantId, c.req.param("id")); throw new AppError("campaign_state", 409); }
    return c.json({ id: c.req.param("id") });
  })
  .post("/count", async (c) => {
    const b = await body(c, z.object({ audience: input.shape.audience }));
    const r = await countAudience(c.env, c.get("auth").tenantId, b.audience);
    return c.json({ audience: r.total, eligible: r.eligible, noConsent: r.no_consent, suppressed: r.suppressed });
  })
  .post("/:id/preflight", async (c) => {
    const a = need(c, "operator");
    return c.json(await preflight(c.env, a.tenantId, await get(c.env, a.tenantId, c.req.param("id")), true));
  })
  .post("/:id/launch", async (c) => {
    const a = need(c, "operator");
    const u = await c.env.DB.prepare("SELECT email_verified_at v FROM users WHERE id=?").bind(a.userId).first<any>();
    if (!u.v) throw new AppError("email_unverified", 403);
    const cam = await get(c.env, a.tenantId, c.req.param("id"));
    if (cam.status !== "draft") throw new AppError("campaign_state", 409);
    const later = cam.scheduledAt !== null;
    if (later && cam.scheduledAt! < Date.now() + MINUTE) throw new AppError("schedule_past", 422);
    const pf = await preflight(c.env, a.tenantId, cam, true);
    if (!pf.canLaunch) throw new AppError("preflight_failed", 409, pf);
    if (later) {
      const r = await c.env.DB.prepare("UPDATE campaigns SET status='scheduled', reason=NULL, preflight=?, updated_at=? WHERE id=? AND tenant_id=? AND status='draft'")
        .bind(JSON.stringify(pf), Date.now(), cam.id, a.tenantId).run();
      if (!r.meta.changes) throw new AppError("campaign_state", 409);
    } else await start(c.env, a.tenantId, cam, "draft", pf);
    await audit(c, later ? "campaign.scheduled" : "campaign.launched", cam.id, { recipients: pf.eligible, test: cam.isTest });
    return c.json({ status: later ? "scheduled" : "running" });
  })
  // تعديل حملة مجدولة: تعود مسودة ولا تنطلق حتى تُفحص وتُؤكد من جديد
  .post("/:id/unschedule", async (c) => {
    const a = need(c, "operator");
    await transition(c.env, a.tenantId, c.req.param("id"), "status='draft', reason=NULL", "scheduled");
    await audit(c, "campaign.unscheduled", c.req.param("id"));
    return c.json({ ok: true });
  })
  .post("/:id/reschedule", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ scheduledAt: z.number().int(), timezone: zone }));
    if (b.scheduledAt < Date.now() + MINUTE) throw new AppError("schedule_past", 422);
    const cid = c.req.param("id");
    const r = await c.env.DB.prepare("UPDATE campaigns SET scheduled_at=?, timezone=?, updated_at=? WHERE id=? AND tenant_id=? AND status='scheduled'").bind(b.scheduledAt, b.timezone, Date.now(), cid, a.tenantId).run();
    if (!r.meta.changes) { await get(c.env, a.tenantId, cid); throw new AppError("campaign_state", 409); }
    await audit(c, "campaign.rescheduled", cid, { at: b.scheduledAt });
    return c.json({ ok: true });
  })
  // متابعة من ردّ أو قرأ: مجموعة جديدة من نتيجة الحملة. الموافقة وقائمة المنع تُطبَّقان عند الإرسال كالمعتاد.
  .post("/:id/group", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ name: z.string().trim().min(1).max(120), status: z.enum(Object.keys(MSG_FILTER) as [string, ...string[]]).optional(), button: z.string().max(60).optional() }));
    const cam = await get(c.env, a.tenantId, c.req.param("id")), gid = id(), f = msgWhere(a.tenantId, cam.id, b);
    if (await c.env.DB.prepare("SELECT 1 FROM groups WHERE tenant_id=? AND name=?").bind(a.tenantId, b.name).first()) throw new AppError("group_exists", 409);
    const from = `FROM campaign_messages WHERE ${f.sql} AND contact_id IN (SELECT id FROM contacts WHERE tenant_id=?)`;
    const n = (await c.env.DB.prepare(`SELECT COUNT(DISTINCT contact_id) n ${from}`).bind(...f.args, a.tenantId).first<any>()).n;
    if (!n) throw new AppError("group_empty", 422);
    await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO groups (id,tenant_id,name,origin,created_at) VALUES (?,?,?,'manual',?)").bind(gid, a.tenantId, b.name, Date.now()),
      c.env.DB.prepare(`INSERT OR IGNORE INTO group_members (tenant_id,group_id,contact_id) SELECT tenant_id, ?, contact_id ${from}`).bind(gid, ...f.args, a.tenantId),
    ]);
    return c.json({ id: gid, count: n }, 201);
  })
  .post("/:id/pause", async (c) => {
    const a = need(c, "operator");
    await transition(c.env, a.tenantId, c.req.param("id"), "status='paused', reason='user'", "running");
    await audit(c, "campaign.paused", c.req.param("id"));
    return c.json({ ok: true });
  })
  .post("/:id/resume", async (c) => {
    const a = need(c, "operator");
    const cam = await get(c.env, a.tenantId, c.req.param("id"));
    if (!cam.numberId) throw notFound();
    await refreshNumber(c.env, cam.numberId, a.tenantId);
    await spendResumed(c.env, cam.id, cam.startedAt);
    await transition(c.env, a.tenantId, cam.id, `status='running', reason=NULL, resumed_at=${Date.now()}`, "paused");
    await kick(c.env, cam.numberId);
    await audit(c, "campaign.resumed", cam.id);
    return c.json({ ok: true });
  })
  .post("/:id/cancel", async (c) => {
    const a = need(c, "operator");
    const cid = c.req.param("id");
    await transition(c.env, a.tenantId, cid, `status='cancelled', reason='user', finished_at=${Date.now()}`, "running", "paused", "scheduled");
    await c.env.DB.prepare("UPDATE campaign_messages SET status='cancelled' WHERE campaign_id=? AND tenant_id=? AND status='pending'").bind(cid, a.tenantId).run();
    await audit(c, "campaign.cancelled", cid);
    return c.json({ ok: true });
  })
  .post("/:id/duplicate", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ name: z.string().trim().min(1).max(120), live: z.boolean().default(false) }));
    await room(c.env, a.tenantId, "campaigns", 500);
    const cam = await get(c.env, a.tenantId, c.req.param("id"));
    const cid = id(), now = Date.now();
    // النسخة الفعلية من حملة تجريبية تحتفظ بالرسالة والرقم، ويختار العميل مستلميها من جديد.
    await c.env.DB.prepare(
      `INSERT INTO campaigns (id,tenant_id,name,description,number_id,template_id,header_media_id,audience,var_map,is_test,rate,timezone,created_by,created_at,updated_at)
       SELECT ?,tenant_id,?,description,number_id,template_id,header_media_id,?,var_map,?,rate,timezone,?,?,? FROM campaigns WHERE id=? AND tenant_id=?`)
      .bind(cid, b.name, b.live ? '{"type":"none"}' : JSON.stringify(cam.audience), b.live ? 0 : Number(cam.isTest), a.userId, now, now, cam.id, a.tenantId).run();
    return c.json({ id: cid }, 201);
  })
  .delete("/:id", async (c) => {
    const a = need(c, "operator");
    const r = await c.env.DB.prepare("DELETE FROM campaigns WHERE id=? AND tenant_id=? AND status='draft'").bind(c.req.param("id"), a.tenantId).run();
    if (!r.meta.changes) { await get(c.env, a.tenantId, c.req.param("id")); throw new AppError("campaign_state", 409); }
    return c.json({ ok: true });
  });

const cols = (b: z.infer<typeof input>) => [b.name, b.description, b.numberId, b.templateId, b.headerMediaId, JSON.stringify(b.audience), JSON.stringify(b.varMap as VarMap), b.isTest ? 1 : 0, b.rate, b.timezone, b.scheduledAt];

async function transition(env: AppEnv, t: string, cid: string, set: string, ...from: string[]) {
  const r = await env.DB.prepare(`UPDATE campaigns SET ${set}, updated_at=? WHERE id=? AND tenant_id=? AND status IN (${from.map(() => "?").join(",")})`)
    .bind(Date.now(), cid, t, ...from).run();
  if (!r.meta.changes) { await get(env, t, cid); throw new AppError("campaign_state", 409); }
}
