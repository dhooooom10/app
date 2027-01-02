import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { AppEnv, HonoEnv, WebhookJob } from "./env";
import { alertNotLaunched, remindLinks } from "./lib/links";
import { onFree } from "./lib/capacity";
import { toCampaign } from "./lib/rows";
import { AppError, auditRaw, MINUTE } from "./lib/util";
import { retention } from "./purge";
import { account, publicAuth, requireAuth } from "./routes/auth";
import { assistant } from "./routes/assistant";
import { campaigns, preflight, start } from "./routes/campaigns";
import { contacts, groups, imports, suppressions } from "./routes/contacts";
import { publicSite } from "./routes/public";
import { reports } from "./routes/reports";
import { dashboard } from "./routes/dashboard";
import { extension, extensions } from "./routes/extension";
import { media } from "./routes/media";
import { templates } from "./routes/templates";
import { admin } from "./routes/admin";
import { billing, paymentWebhook } from "./routes/billing";
import { team } from "./routes/team";
import { reconcile, remind } from "./billing/core";
import { whatsapp } from "./routes/whatsapp";
import { consume, webhooks } from "./webhooks";

export { NumberSender } from "./sender";

const app = new Hono<HonoEnv>();

app.onError((e, c) => {
  if (e instanceof AppError) return c.json({ error: { code: e.code, detail: e.detail } }, e.status);
  console.error("unhandled", c.req.method, c.req.path, e);
  return c.json({ error: { code: "server_error" } }, 500);
});
app.notFound((c) => c.json({ error: { code: "not_found" } }, 404));

const MB = 1024 * 1024;
const upTo = (mb: number) => bodyLimit({ maxSize: mb * MB, onError: () => { throw new AppError("file_too_large", 413, { mb }); } });
app.use("/webhooks/meta", upTo(4));
app.use("/webhooks/moyasar", upTo(0.25));
app.use("/api/*", (c, next) => upTo(c.req.path.startsWith("/api/media") ? 21 : c.req.path.startsWith("/api/imports/") ? 1.5 : 0.25)(c, next));

app.route("/webhooks", webhooks);
app.route("/webhooks", paymentWebhook);

// قبل حماية CSRF عمداً: هذه المسارات تتجاهل الكوكي وتقبل مفتاح الإضافة وحده.
app.route("/api/ext", extension);

// حماية CSRF: كل طلب يغيّر بيانات يجب أن يأتي من نطاق المنصة نفسه (إضافة إلى SameSite=Lax).
app.use("/api/*", async (c, next) => {
  if (c.req.method !== "GET" && c.req.header("origin") !== new URL(c.env.APP_URL).origin) throw new AppError("bad_origin", 403);
  await next();
  c.header("cache-control", c.res.headers.get("cache-control") ?? "no-store");
});
app.route("/api/public", publicSite);
app.route("/api/auth", publicAuth);
app.use("/api/*", requireAuth);
app.route("/api", account);
app.route("/api/dashboard", dashboard);
app.route("/api/whatsapp", whatsapp);
app.route("/api/contacts", contacts);
app.route("/api/groups", groups);
app.route("/api/suppressions", suppressions);
app.route("/api/imports", imports);
app.route("/api/media", media);
app.route("/api/templates", templates);
app.route("/api/campaigns", campaigns);
app.route("/api/reports", reports);
app.route("/api/assistant", assistant);
app.route("/api/billing", billing);
app.route("/api/team", team);
app.route("/api/extensions", extensions);
app.route("/api/admin", admin);

/** كل دقيقة: إطلاق الحملات المجدولة، وإيقاظ أي مُرسِل لديه عمل (شبكة أمان إن ضاع التنبيه). */
async function everyMinute(env: AppEnv, tick: Date) {
  const now = Date.now();
  // كل حملة تتصل بـ Meta مرات قبل إطلاقها، والمجانية تسمح بـ 50 اتصالاً في التشغيل الواحد: حملتان كل دقيقة، والباقي في التالية
  const due = (await env.DB.prepare(// بالتناوب بين العملاء: لا يؤخر عميل لديه حملات كثيرة أو معطوبة مواعيد غيره
    "SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY tenant_id ORDER BY scheduled_at) turn FROM campaigns WHERE status='scheduled' AND scheduled_at<=?) ORDER BY turn, scheduled_at LIMIT ?").bind(now, onFree(env) ? 2 : 20).all<any>()).results;
  for (const r of due) {
    // أي سبب يمنع انطلاق الحملة في موعدها يصل منشئها بالبريد، فلا يكتشفه بعد فوات المناسبة
    const back = async (reason: string, pf: unknown = null) => {
      const x = await env.DB.prepare("UPDATE campaigns SET status='draft', reason=?, scheduled_at=NULL, preflight=? WHERE id=? AND status='scheduled' AND scheduled_at=?").bind(reason, pf && JSON.stringify(pf), r.id, r.scheduled_at).run();
      if (x.meta.changes) await alertNotLaunched(env, r);
    };
    try {
      const cam = toCampaign(r);
      const pf = await preflight(env, r.tenant_id, cam, true);
      if (pf.canLaunch) {
        await start(env, r.tenant_id, cam, "scheduled", pf);
        await auditRaw(env, r.tenant_id, r.created_by, "campaign.launched", cam.id, { scheduled: true, recipients: pf.eligible });
      } else {
        // تغيّرت الظروف منذ الجدولة: تعود مسودة مع سبب ظاهر بدلاً من إرسال غير سليم.
        await back("preflight_failed", pf);
      }
    } catch (e) {
      console.error("schedule_failed", r.id, e);
      // عطل عابر يُعاد كل دقيقة لنصف ساعة، ثم تعود مسودة ليراها العميل بدلاً من محاولات لا تنتهي
      if (e instanceof AppError || r.scheduled_at < now - 30 * MINUTE) await back("schedule_failed").catch((x) => console.error("schedule_back_failed", r.id, x));
    }
  }
  const busy = (await env.DB.prepare("SELECT DISTINCT number_id n FROM campaigns WHERE status='running' AND (reason IS NULL OR reason='queued')").all<{ n: string }>()).results;
  await Promise.all(busy.map((b) => env.SENDER.get(env.SENDER.idFromName(b.n)).ensure(b.n)));
  await reconcile(env, now).catch((e) => console.error("reconcile_failed", e));
  // نقارن بموعد المؤقت لا بالساعة، فلا يضيع العمل إن تأخر التنفيذ إلى الدقيقة التالية
  if (tick.getUTCMinutes() === 5) { await remind(env, now); await remindLinks(env, now); }
  if (tick.getUTCHours() === 0 && tick.getUTCMinutes() === 0) await retention(env, now);
}

export default {
  fetch: app.fetch,
  queue: (batch, env) => consume(batch as MessageBatch<WebhookJob>, env as unknown as AppEnv),
  scheduled: (e, env, ctx) => ctx.waitUntil(everyMinute(env as unknown as AppEnv, new Date(e.scheduledTime))),
} satisfies ExportedHandler<Env>;
