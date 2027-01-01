import { Hono } from "hono";
import { optIntent } from "../shared/text";
import type { AppEnv, HonoEnv, WebhookJob } from "./env";
import { verifySignature } from "./lib/crypto";
import { onFree } from "./lib/capacity";
import { logIntegration } from "./lib/util";
import { classify } from "./meta/errors";

/**
 * الاستقبال: تحقق من التوقيع ثم ضع في الطابور ورد فوراً. المعالجة لاحقة حتى لا تتأخر Meta في التسليم.
 * على الخطة المجانية نعالج القليل مباشرة: الطابور فيها 10,000 عملية يومياً، وكل رسالة واتساب تستهلك منها نحو تسع.
 * وما يفشل يدخل الطابور ليُعاد، فإن تعذر الطابور أيضاً رددنا بخطأ وأعادت Meta الإرسال بنفسها.
 */
export const webhooks = new Hono<HonoEnv>()
  .get("/meta", (c) => {
    const q = c.req.query();
    return q["hub.mode"] === "subscribe" && c.env.META_WEBHOOK_VERIFY_TOKEN && q["hub.verify_token"] === c.env.META_WEBHOOK_VERIFY_TOKEN
      ? c.text(q["hub.challenge"] ?? "") : c.text("forbidden", 403);
  })
  .post("/meta", async (c) => {
    const raw = await c.req.arrayBuffer();
    if (!(await verifySignature(c.env.META_APP_SECRET, raw, c.req.header("x-hub-signature-256")))) return c.text("bad signature", 401);
    const p: any = JSON.parse(new TextDecoder().decode(raw));
    const jobs: { body: WebhookJob }[] = [];
    if (p.object === "whatsapp_business_account") {
      for (const e of p.entry ?? []) for (const ch of e.changes ?? []) {
        const base = { wabaId: String(e.id), field: String(ch.field) };
        // حد رسالة الطابور 128KB، وقد تجمع Meta حتى 1000 تحديث في طلب واحد
        const statuses: any[] = ch.value?.statuses ?? [];
        if (statuses.length > 50) for (let i = 0; i < statuses.length; i += 50) jobs.push({ body: { ...base, value: { ...ch.value, statuses: statuses.slice(i, i + 50) } } });
        else jobs.push({ body: { ...base, value: ch.value } });
      }
    }
    if (onFree(c.env) && jobs.length <= 3) {
      const done = await work(jobs.map((j) => j.body), c.env);
      jobs.splice(0, jobs.length, ...jobs.filter((_, i) => !done[i]));
    }
    for (let i = 0; i < jobs.length; i += 5) await c.env.WEBHOOK_QUEUE.sendBatch(jobs.slice(i, i + 5));
    return c.text("ok");
  });

export async function consume(batch: MessageBatch<WebhookJob>, env: AppEnv) {
  const done = await work(batch.messages.map((m) => m.body), env);
  batch.messages.forEach((m, i) => (done[i] ? m.ack() : m.retry()));
}

/** ينفذ التحديثات بترتيبها ويعيد ما نجح منها. */
async function work(jobs: WebhookJob[], env: AppEnv) {
  const accounts = new Map<string, any>(), done: boolean[] = [];
  for (const job of jobs) {
    try {
      const { wabaId } = job;
      if (!accounts.has(wabaId)) accounts.set(wabaId, await env.DB.prepare("SELECT id, tenant_id FROM wa_accounts WHERE waba_id=?").bind(wabaId).first());
      const a = accounts.get(wabaId);
      if (a) await handle(env, a.tenant_id, a.id, job);
      done.push(true);
    } catch (e) {
      console.error("webhook_failed", job.field, e);
      done.push(false);
    }
  }
  return done;
}

// الحالات قد تصل مكررة أو بغير ترتيبها: نحفظ توقيت كل مرحلة ونُبقي أبعد حالة بلغتها الرسالة.
const RANK = "CASE status WHEN 'read' THEN 5 WHEN 'delivered' THEN 4 WHEN 'failed' THEN 3 WHEN 'sent' THEN 2 ELSE 1 END";
const STAGE: Record<string, { rank: number; col: string }> = {
  sent: { rank: 2, col: "sent_at" }, delivered: { rank: 4, col: "delivered_at" },
  read: { rank: 5, col: "read_at" }, played: { rank: 5, col: "read_at" }, failed: { rank: 3, col: "failed_at" },
};

async function handle(env: AppEnv, tenantId: string, accountId: string, { field, value }: WebhookJob) {
  const db = env.DB;
  if (field === "messages") {
    const st: D1PreparedStatement[] = [];
    const failures: { code: number; key: string }[] = [];
    for (const s of value.statuses ?? []) {
      const stage = STAGE[s.status];
      if (!stage) continue;
      const status = s.status === "played" ? "read" : s.status;
      const at = Number(s.timestamp) * 1000;
      const err = s.errors?.[0];
      const key = s.biz_opaque_callback_data || s.id;
      // account_id شرط إلزامي: إشعار حساب لا يغيّر رسائل حساب آخر مهما كان المعرّف.
      const mine = (key: number) => `${s.biz_opaque_callback_data ? "id" : "wamid"}=?${key} AND account_id=?${key + 1}`;
      // المعرّف ووقت القبول مفهرسان، والكتابة فوقهما بالقيمة نفسها تُحسب. لا نكتبهما إلا إن سبق الإشعارُ المُرسِلَ.
      st.push(db.prepare(`UPDATE campaign_messages SET wamid=COALESCE(wamid,?1), accepted_at=COALESCE(accepted_at,?2) WHERE ${mine(3)} AND (wamid IS NULL OR (accepted_at IS NULL AND ?2 IS NOT NULL))`)
        .bind(s.id, status === "failed" ? null : at, key, accountId));
      st.push(db.prepare(
        `UPDATE campaign_messages SET ${stage.col}=COALESCE(${stage.col},?1),
           error_code=CASE WHEN ?2 IS NOT NULL AND ${RANK}<3 THEN ?2 ELSE error_code END,
           error_detail=CASE WHEN ?2 IS NOT NULL AND ${RANK}<3 THEN ?3 ELSE error_detail END,
           status=CASE WHEN ${RANK}<${stage.rank} THEN '${status}' ELSE status END
         WHERE ${mine(4)}`,
      ).bind(at, err?.code ?? null, err ? String(err.error_data?.details ?? err.message ?? err.title ?? "").slice(0, 300) : null, key, accountId));
      if (err) failures.push({ code: Number(err.code), key });
    }
    for (const f of failures) {
      const a = classify(f.code);
      if (a === "suppress") st.push(db.prepare(
        "INSERT OR IGNORE INTO suppressions SELECT tenant_id, phone, ?, ? FROM campaign_messages WHERE (id=? OR wamid=?) AND account_id=?")
        .bind(f.code === 131050 ? "meta_opt_out" : "blocked", Date.now(), f.key, f.key, accountId));
      if (a === "pause" && f.code) st.push(db.prepare(
        "UPDATE campaigns SET status='paused', reason=? WHERE status='running' AND id=(SELECT campaign_id FROM campaign_messages WHERE (id=? OR wamid=?) AND account_id=?)")
        .bind(`meta:${f.code}`, f.key, f.key, accountId));
    }
    for (const m of value.messages ?? []) {
      const at = Number(m.timestamp) * 1000;
      st.push(db.prepare("UPDATE contacts SET last_inbound_at=MAX(COALESCE(last_inbound_at,0),?) WHERE tenant_id=? AND phone=?").bind(at, tenantId, m.from));
      const text = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? "";
      const intent = optIntent(text);
      // رد على رسالة حملة بعينها: ضغطة زر أو اقتباس. طلب الإيقاف يُحسب وحده ولا يُعد تفاعلاً.
      if (m.context?.id) st.push(intent === "stop"
        ? db.prepare("UPDATE campaign_messages SET stopped_at=COALESCE(stopped_at,?) WHERE wamid=? AND account_id=?").bind(at, m.context.id, accountId)
        : db.prepare("UPDATE campaign_messages SET replied_at=?1, reply_button=COALESCE(?2,reply_button) WHERE wamid=?3 AND account_id=?4 AND COALESCE(replied_at,0)<=?1")
          .bind(at, m.type === "button" ? String(m.button?.text ?? "").slice(0, 60) || null : null, m.context.id, accountId));
      if (intent) st.push(...opt(db, tenantId, m.from, intent, "opt_out", at));
    }
    if (st.length) await db.batch(st);
    return;
  }
  if (field === "user_preferences") {
    const st = (value.user_preferences ?? []).filter((p: any) => p.category === "marketing_messages" && p.wa_id)
      .flatMap((p: any) => opt(db, tenantId, String(p.wa_id), p.value === "resume" ? "start" : "stop", "meta_opt_out", Number(p.timestamp) * 1000 || Date.now()));
    if (st.length) await db.batch(st);
    return;
  }
  if (field === "message_template_status_update") {
    const ev = String(value.event).toUpperCase();
    const status = ({ REINSTATED: "APPROVED", UNARCHIVED: "APPROVED", FLAGGED: null } as Record<string, string | null>)[ev] ?? (ev === "FLAGGED" ? null : ev);
    if (!status) return;
    const reason = value.reason && value.reason !== "NONE" ? String(value.reason) : null;
    await db.batch([
      db.prepare("UPDATE templates SET status=?, reason=?, category=COALESCE(?,category) WHERE account_id=? AND meta_id=?")
        .bind(status, reason, value.message_template_category?.toUpperCase() ?? null, accountId, String(value.message_template_id)),
      ...(status === "APPROVED" ? [] : [db.prepare(
        "UPDATE campaigns SET status='paused', reason='template_not_approved' WHERE status='running' AND template_id IN (SELECT id FROM templates WHERE account_id=? AND meta_id=?)")
        .bind(accountId, String(value.message_template_id))]),
    ]);
    return;
  }
  if (field === "business_capability_update" || field === "phone_number_quality_update") {
    const tier = value.max_daily_conversations_per_business ?? value.current_limit;
    if (typeof tier === "string" && tier.startsWith("TIER_")) await db.prepare("UPDATE wa_accounts SET limit_tier=? WHERE id=?").bind(tier, accountId).run();
    return;
  }
  if (field === "account_update") {
    const ev = String(value.event ?? "");
    const gone = ["PARTNER_REMOVED", "PARTNER_APP_UNINSTALLED", "ACCOUNT_DELETED"].includes(ev);
    const banned = ev === "ACCOUNT_RESTRICTION" || (ev === "DISABLED_UPDATE" && value.ban_info?.waba_ban_state !== "REINSTATE");
    const back = ev === "DISABLED_UPDATE" && value.ban_info?.waba_ban_state === "REINSTATE";
    if (gone) await db.prepare("UPDATE wa_accounts SET status='disconnected', status_reason='meta', token_enc=NULL WHERE id=?").bind(accountId).run();
    else if (banned) await db.prepare("UPDATE wa_accounts SET status='restricted', status_reason=? WHERE id=?").bind(ev, accountId).run();
    else if (back) await db.prepare("UPDATE wa_accounts SET status='connected', status_reason=NULL WHERE id=? AND status='restricted'").bind(accountId).run();
    if (gone || banned) {
      await db.prepare("UPDATE campaigns SET status='paused', reason=? WHERE status='running' AND number_id IN (SELECT id FROM wa_numbers WHERE account_id=?)")
        .bind(gone ? "wa_disconnected" : "wa_restricted", accountId).run();
      await logIntegration(env, tenantId, "meta.account_update", ev, value);
    }
  }
}

function opt(db: D1Database, tenantId: string, phone: string, intent: "stop" | "start", reason: string, at: number) {
  return intent === "stop"
    ? [db.prepare("INSERT INTO suppressions VALUES (?,?,?,?) ON CONFLICT(tenant_id,phone) DO UPDATE SET reason=excluded.reason, created_at=excluded.created_at").bind(tenantId, phone, reason, at),
       db.prepare("UPDATE contacts SET consent='revoked', consent_at=? WHERE tenant_id=? AND phone=?").bind(at, tenantId, phone)]
    // عودة بطلب المستلم نفسه: ترفع المنع وتسجل موافقة جديدة بمصدرها. أحداث أقدم من طلب الإيقاف تُتجاهل.
    : [db.prepare("UPDATE contacts SET consent='granted', consent_source='whatsapp', consent_at=?1 WHERE tenant_id=?2 AND phone=?3 AND EXISTS (SELECT 1 FROM suppressions WHERE tenant_id=?2 AND phone=?3 AND reason IN ('opt_out','meta_opt_out','revoked') AND created_at<=?1)").bind(at, tenantId, phone),
       db.prepare("DELETE FROM suppressions WHERE tenant_id=? AND phone=? AND reason IN ('opt_out','meta_opt_out','revoked') AND created_at<=?").bind(tenantId, phone, at)];
}
