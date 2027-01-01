import { DurableObject } from "cloudflare:workers";
import type { AppEnv } from "./env";
import { DAY, logIntegration, MINUTE } from "./lib/util";
import { toTemplate } from "./lib/rows";
import { graph, MetaError, tierLimit } from "./meta/client";
import { accountStatusFor, backoff, BENIGN, classify, PARAMS, MAX_ATTEMPTS } from "./meta/errors";
import { toSendPayload } from "./meta/templates";
import { limitUsage } from "./lib/capacity";
import { around } from "./lib/stream";
import { accountToken, refreshNumber } from "./routes/whatsapp";

interface Msg { id: string; phone: string; params: string; attempts: number; suppressed: number }
type Result =
  | { m: Msg; kind: "ok"; wamid: string }
  | { m: Msg; kind: "unknown"; detail: string }
  | { m: Msg; kind: "error"; code: number; detail: string };

/** المؤشر الخطِر: 30% فشل فأكثر بعد 50 رسالة على الأقل منذ آخر تشغيل. */
const DANGER = { min: 50, ratio: 0.3 };
const CONCURRENCY = 6; // حد الاتصالات المتزامنة في العامل

/**
 * مُرسِل واحد لكل رقم واتساب. لأن الكائن وحيد ومتسلسل التنفيذ:
 *  - لا تُرسل حملتان معاً على الرقم نفسه، بل بالدور.
 *  - السرعة مضبوطة على مستوى الرقم.
 *  - لا يلتقط عاملان الرسالة نفسها.
 * الطابور نفسه محفوظ في campaign_messages فلا يضيع شيء عند إعادة التشغيل.
 */
export class NumberSender extends DurableObject<AppEnv> {
  private busy = false;
  private again = false;
  private used = { account: "", at: 0, n: 0 };

  /** ابدأ الآن (إطلاق أو استكمال). أثناء التنفيذ يكفي تسجيل الطلب حتى لا تتجاوز السرعة المحددة. */
  async kick(numberId: string) {
    if (this.busy) { this.again = true; return; }
    await this.ctx.storage.put("numberId", numberId);
    await this.ctx.storage.setAlarm(Date.now());
  }
  /** شبكة أمان دورية: لا تفعل شيئاً إن كان هناك موعد قائم. */
  async ensure(numberId: string) {
    if (!this.busy && (await this.ctx.storage.getAlarm()) === null) await this.kick(numberId);
  }

  override async alarm() {
    const numberId = await this.ctx.storage.get<string>("numberId");
    if (!numberId) return;
    let next: number | null;
    this.busy = true;
    this.again = false;
    try {
      next = await this.tick(numberId);
    } catch (e) {
      console.error("sender_tick_failed", numberId, e);
      next = Date.now() + 10_000;
    } finally {
      this.busy = false;
    }
    if (this.again) next = Math.min(next ?? Infinity, Date.now() + 1000);
    if (next !== null) await this.ctx.storage.setAlarm(next);
  }

  /** ينفّذ دفعة واحدة (نحو ثانية إرسال) ويعيد موعد الدفعة التالية، أو null إذا انتهى العمل. */
  private async tick(numberId: string): Promise<number | null> {
    const db = this.env.DB;
    const t0 = Date.now();

    // رسالة بقيت «قيد الإرسال» من تنفيذ سابق انقطع: ربما وصلت إلى Meta. لا نعيد إرسالها أبداً؛
    // إن كانت قد قُبلت فسيصحح Webhook حالتها عبر المعرّف المرفق.
    await db.prepare("UPDATE campaign_messages SET status='unknown' WHERE status='sending' AND campaign_id IN (SELECT id FROM campaigns WHERE number_id=?)").bind(numberId).run();

    const queue = (await db.prepare("SELECT * FROM campaigns WHERE number_id=? AND status='running' ORDER BY started_at LIMIT 20").bind(numberId).all<any>()).results;
    const cam = queue[0];
    if (!cam) return null;
    if (queue.length > 1) {
      await db.prepare("UPDATE campaigns SET reason='queued' WHERE number_id=? AND status='running' AND id<>? AND reason IS NOT 'queued'").bind(numberId, cam.id).run();
    }

    const n = await db.prepare(
      `SELECT n.*, a.waba_id, a.token_enc, a.limit_tier, a.status astatus, t.status tstatus FROM wa_numbers n
       JOIN wa_accounts a ON a.id=n.account_id JOIN tenants t ON t.id=n.tenant_id WHERE n.id=?`).bind(numberId).first<any>();
    const trow = await db.prepare("SELECT * FROM templates WHERE id=? AND tenant_id=?").bind(cam.template_id, cam.tenant_id).first<any>();
    const stop = (reason: string) => this.pause(cam.id, reason);
    if (n.tstatus !== "active") return stop("tenant_suspended");
    if (n.astatus !== "connected") return stop(`wa_${n.astatus}`);
    if (n.quality === "RED") return stop("quality_red");
    if (trow?.status !== "APPROVED") return stop("template_not_approved");

    // مؤشر الخطر
    if (await this.failing(cam)) return stop("failure_rate");

    // حد Meta: مستلمون فريدون خلال 24 ساعة متحركة على مستوى المحفظة التجارية
    const room = await this.room(cam.tenant_id, n.account_id, tierLimit(n.limit_tier));
    if (room <= 0) {
      await db.prepare("UPDATE campaigns SET reason='waiting_limit' WHERE id=? AND status='running'").bind(cam.id).run();
      // قد يكون الحد ارتفع؛ نحدّثه من Meta ثم نعيد الفحص لاحقاً.
      await refreshNumber(this.env, numberId, cam.tenant_id);
      return Date.now() + 10 * MINUTE;
    }
    if (cam.reason) await db.prepare("UPDATE campaigns SET reason=NULL WHERE id=? AND status='running'").bind(cam.id).run();

    const token = await accountToken(this.env, { tenant_id: cam.tenant_id, waba_id: n.waba_id, token_enc: n.token_enc });
    const template = toTemplate(trow);
    let media: { id: string; fileName: string } | undefined;
    if (!["NONE", "TEXT"].includes(template.headerType)) {
      try {
        const m = await this.media(cam, template.headerMediaId, n.phone_number_id, token);
        if (!m) return stop("media_missing");
        media = m;
      } catch (e) {
        if (!(e instanceof MetaError)) throw e;
        await logIntegration(this.env, cam.tenant_id, "meta.media", e.message, { code: e.code });
        if (e.ambiguous || classify(e.code) === "retry") return Date.now() + 30_000;
        return stop(`meta:${e.code}`);
      }
    }

    const batch = (await db.prepare(
      `UPDATE campaign_messages SET status='sending', claimed_at=?1, attempts=attempts+1
       WHERE id IN (SELECT id FROM campaign_messages WHERE campaign_id=?2 AND status='pending' AND next_attempt_at<=?1 LIMIT ?3)
         AND EXISTS (SELECT 1 FROM campaigns WHERE id=?2 AND status='running')
       RETURNING id, phone, params, attempts,
         EXISTS (SELECT 1 FROM suppressions s WHERE s.tenant_id=campaign_messages.tenant_id AND s.phone=campaign_messages.phone) suppressed`,
    ).bind(t0, cam.id, Math.min(cam.rate, room)).all<Msg>()).results;

    if (!batch.length) {
      const w = await db.prepare("SELECT MIN(next_attempt_at) t FROM campaign_messages WHERE campaign_id=? AND status='pending'").bind(cam.id).first<any>();
      if (w.t !== null) return Math.max(w.t, Date.now() + 200);
      await db.prepare("UPDATE campaigns SET status='completed', reason=NULL, finished_at=? WHERE id=? AND status='running'").bind(Date.now(), cam.id).run();
      return Date.now(); // الحملة التالية في الدور
    }

    const send = async (m: Msg): Promise<Result> => {
      try {
        const r = await graph(this.env, token, `${n.phone_number_id}/messages`, {
          method: "POST", json: toSendPayload(template, m.phone, JSON.parse(m.params), m.id, media),
        });
        const wamid = r.messages?.[0]?.id;
        return wamid ? { m, kind: "ok", wamid } : { m, kind: "unknown", detail: "no message id" };
      } catch (e) {
        if (!(e instanceof MetaError)) throw e;
        return e.ambiguous ? { m, kind: "unknown", detail: e.message } : { m, kind: "error", code: e.code, detail: e.message };
      }
    };
    this.used.n += batch.length;
    const todo = batch.filter((m) => !m.suppressed);
    const results: Result[] = [];
    let halt: { code: number; detail: string } | null = null, slow = false;
    const undone = new Set(todo);
    let proven: Promise<boolean> | undefined;
    // قيمة معيبة عند مستلم واحد لا توقف حملة وصلت إلى غيره
    const onlyHim = async (code: number) => PARAMS.has(code) && (results.some((r) => r.kind === "ok") ||
      (await (proven ??= db.prepare("SELECT 1 FROM campaign_messages WHERE campaign_id=? AND status IN ('accepted','sent','delivered','read') LIMIT 1").bind(cam.id).first().then(Boolean))));
    const own = new Set<string>();
    await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
      for (let m = todo.shift(); m && !halt; m = todo.shift()) {
        const r = await send(m);
        undone.delete(m);
        results.push(r);
        if (r.kind === "error" && classify(r.code) === "pause") if (await onlyHim(r.code)) own.add(m.id); else halt = { code: r.code, detail: r.detail };
        if (r.kind === "error" && [4, 80007, 130429].includes(r.code)) slow = true;
      }
    }));

    const now = Date.now();
    const st: D1PreparedStatement[] = [];
    // العودة إلى الطابور دون احتساب محاولة: لم تُجرَّب أو رُفضت لسبب يخص الحملة لا المستلم
    const requeue = (id: string) => st.push(db.prepare(
      "UPDATE campaign_messages SET status=CASE WHEN (SELECT status FROM campaigns WHERE id=campaign_id)='cancelled' THEN 'cancelled' ELSE 'pending' END, attempts=attempts-1 WHERE id=? AND status='sending'").bind(id));
    for (const m of undone) requeue(m.id);
    for (const m of batch) if (m.suppressed) st.push(db.prepare("UPDATE campaign_messages SET status='skipped' WHERE id=? AND status='sending'").bind(m.id));
    for (const r of results) {
      if (r.kind === "ok") {
        // قد يسبق Webhook هذا التحديث فيرفع الحالة؛ لا نُنزلها.
        st.push(db.prepare("UPDATE campaign_messages SET wamid=?, accepted_at=COALESCE(accepted_at,?), status=CASE WHEN status='sending' THEN 'accepted' ELSE status END WHERE id=?").bind(r.wamid, now, r.m.id));
      } else if (r.kind === "unknown") {
        st.push(db.prepare("UPDATE campaign_messages SET status='unknown', error_detail=? WHERE id=? AND status='sending'").bind(r.detail.slice(0, 300), r.m.id));
      } else {
        const a = own.has(r.m.id) ? "fail" : classify(r.code);
        if (a === "pause") requeue(r.m.id);
        else if (a === "retry" && r.m.attempts < MAX_ATTEMPTS) {
          st.push(db.prepare("UPDATE campaign_messages SET status=CASE WHEN (SELECT status FROM campaigns WHERE id=campaign_id)='cancelled' THEN 'cancelled' ELSE 'pending' END, next_attempt_at=?, error_code=? WHERE id=? AND status='sending'").bind(now + backoff(r.m.attempts), r.code, r.m.id));
        } else {
          st.push(db.prepare("UPDATE campaign_messages SET status='failed', failed_at=?, error_code=?, error_detail=? WHERE id=? AND status='sending'").bind(now, r.code, r.detail.slice(0, 300), r.m.id));
          if (a === "suppress") st.push(db.prepare("INSERT OR IGNORE INTO suppressions VALUES (?,?,?,?)").bind(cam.tenant_id, r.m.phone, r.code === 131050 ? "meta_opt_out" : "blocked", now));
        }
      }
    }
    if (st.length) await db.batch(st);

    if (halt) {
      const { code, detail } = halt as { code: number; detail: string };
      const s = accountStatusFor(code);
      if (s) await db.prepare("UPDATE wa_accounts SET status=?, status_reason=? WHERE id=?").bind(s, String(code), n.account_id).run();
      await logIntegration(this.env, cam.tenant_id, "meta.send", detail, { code, campaign: cam.id });
      return stop(`meta:${code}`);
    }
    return slow ? Date.now() + 5_000 : Math.max(Date.now(), t0 + 1000);
  }

  /** الفاشل قليل في الحملة السليمة فنبدأ به، ولا نعدّ بقية الرسائل إلا بقدر ما يحسم النسبة. */
  private async failing(cam: any) {
    const count = (sql: string, max: number, ...a: unknown[]) => this.env.DB.prepare(`SELECT COUNT(*) n FROM (SELECT 1 FROM campaign_messages WHERE campaign_id=? AND claimed_at>=? AND ${sql} LIMIT ?)`).bind(cam.id, cam.resumed_at, ...a, max).first<{ n: number }>().then((r) => r!.n);
    const f = await count(`status='failed' AND error_code NOT IN (${BENIGN.join(",")})`, 1e6);
    if (f < DANGER.min * DANGER.ratio) return false;
    const max = Math.floor(f / DANGER.ratio) + 1, n = await count("status IN ('failed','accepted','sent','delivered','read','unknown','skipped')", max);
    return n >= DANGER.min && f / n >= DANGER.ratio;
  }

  /** المتبقي من حد Meta. عدّ المستهلَك يمر على كل مستلمي اليوم، فنعيده كل نصف دقيقة ما دام الحد بعيداً، ومع كل دفعة إذا اقترب. */
  private async room(tenantId: string, accountId: string, limit: number | null) {
    if (limit === null) return Infinity;
    const c = this.used;
    if (c.account !== accountId || limit - c.n < 1000 || Date.now() - c.at > 30_000)
      this.used = { account: accountId, at: Date.now(), n: (await limitUsage(this.env, tenantId, accountId)).used };
    return limit - this.used.n;
  }

  private async pause(campaignId: string, reason: string) {
    await this.env.DB.prepare("UPDATE campaigns SET status='paused', reason=?, updated_at=? WHERE id=? AND status='running'").bind(reason, Date.now(), campaignId).run();
    return Date.now(); // ربما توجد حملة أخرى في الدور
  }

  /** يرفع ملف الترويسة إلى Meta مرة واحدة للحملة (معرّف الوسائط صالح 30 يوماً؛ نجدده بعد 25). */
  private async media(cam: any, templateMedia: string | null, phoneNumberId: string, token: string) {
    const m = await this.env.DB.prepare("SELECT * FROM media WHERE id=? AND tenant_id=?").bind(cam.header_media_id ?? templateMedia, cam.tenant_id).first<any>();
    if (!m) return null;
    const [cached, at] = String(cam.meta_media_id ?? "").split("@");
    if (cached && Number(at) > Date.now() - 25 * DAY) return { id: cached, fileName: m.file_name as string };
    const f = await this.env.MEDIA?.get(m.r2_key);
    if (!f) return null;
    // نمرر الملف من R2 إلى Meta مباشرة: نسخ 16 ميجابايت في الذاكرة يتجاوز حد المعالجة
    const edge = `rasel-${crypto.randomUUID()}`, part = (head: string) => `--${edge}\r\nContent-Disposition: form-data; name=${head}\r\n\r\n`;
    const head = `${part('"messaging_product"')}whatsapp\r\n${part('"type"')}${m.mime}\r\n${part(`"file"; filename="${String(m.file_name).replace(/["\r\n]/g, "")}"\r\nContent-Type: ${m.mime}`)}`;
    const r = await graph<{ id: string }>(this.env, token, `${phoneNumberId}/media`, { method: "POST", headers: { "content-type": `multipart/form-data; boundary=${edge}` }, body: around(head, f.body, f.size, `\r\n--${edge}--\r\n`), timeout: 60_000 });
    await this.env.DB.prepare("UPDATE campaigns SET meta_media_id=? WHERE id=?").bind(`${r.id}@${Date.now()}`, cam.id).run();
    return { id: r.id, fileName: m.file_name as string };
  }
}
