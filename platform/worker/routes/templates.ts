import { Hono } from "hono";
import { z } from "zod";
import { LIMITS, validateTemplate, type TemplateContent } from "../../shared/template";
import type { AppEnv, HonoEnv } from "../env";
import { toTemplate } from "../lib/rows";
import { AppError, audit, body, id, logIntegration, need, notFound, room } from "../lib/util";
import { graph, MetaError } from "../meta/client";
import { fromMetaTemplate, toMetaTemplate } from "../meta/templates";
import { accountToken } from "./whatsapp";

const text = (n: number) => z.string().max(n);
const button = z.discriminatedUnion("type", [
  z.object({ type: z.literal("QUICK_REPLY"), text: text(60) }),
  z.object({ type: z.literal("URL"), text: text(60), url: text(2000) }),
  z.object({ type: z.literal("PHONE_NUMBER"), text: text(60), phone: text(20) }),
]);
const schema = z.object({
  title: z.string().trim().min(1).max(120), language: z.enum(["ar", "en", "en_US"]), category: z.enum(["MARKETING", "UTILITY"]),
  headerType: z.enum(["NONE", "TEXT", "IMAGE", "VIDEO", "DOCUMENT"]), headerText: text(200), headerMediaId: z.string().max(64).nullable(),
  body: text(4000), footer: text(200), buttons: z.array(button).max(LIMITS.buttonsTotal), examples: z.record(z.string().max(60), text(500)).refine((e) => Object.keys(e).length <= 30),
});

export async function syncTemplates(env: AppEnv, tenantId: string, accountId: string, wabaId: string, token: string) {
  const now = Date.now();
  const seen: string[] = [];
  let after: string | undefined;
  do {
    const page: any = await graph(env, token, `${wabaId}/message_templates`, {
      query: { fields: "id,name,language,category,status,rejected_reason,parameter_format,components", limit: "100", ...(after && { after }) },
    });
    const rows = (page.data as any[]).map(fromMetaTemplate);
    seen.push(...rows.map((r) => r.metaId));
    // القالب المنشأ من المنصة يحتفظ بعنوانه؛ والمتزامن من Meta يأخذ اسمه.
    if (rows.length) await env.DB.batch(rows.map((r) => env.DB.prepare(
      `INSERT INTO templates (id,tenant_id,account_id,meta_id,name,title,language,category,status,reason,named,supported,header_type,header_text,body,footer,buttons,examples,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(account_id,meta_id) WHERE meta_id IS NOT NULL DO UPDATE SET category=excluded.category, status=excluded.status, reason=excluded.reason,
         named=excluded.named, supported=excluded.supported, header_type=excluded.header_type, header_text=excluded.header_text, body=excluded.body, footer=excluded.footer, buttons=excluded.buttons`,
    ).bind(id(), tenantId, accountId, r.metaId, r.name, r.name, r.language, r.category, r.status, r.reason, r.named ? 1 : 0, r.supported ? 1 : 0,
      r.headerType, r.headerText, r.body, r.footer, JSON.stringify(r.buttons), JSON.stringify(r.examples), now, now)));
    after = page.paging?.next ? page.paging.cursors?.after : undefined;
  } while (after);
  await env.DB.prepare(
    "UPDATE templates SET status='DELETED' WHERE account_id=? AND meta_id IS NOT NULL AND meta_id NOT IN (SELECT value FROM json_each(?))",
  ).bind(accountId, JSON.stringify(seen)).run();
}

async function get(env: AppEnv, tenantId: string, tid: string) {
  const r = await env.DB.prepare("SELECT * FROM templates WHERE id=? AND tenant_id=?").bind(tid, tenantId).first<any>();
  if (!r) throw notFound();
  return toTemplate(r);
}

/** يتأكد أن ملف الترويسة يخص العميل نفسه ومن النوع الصحيح. */
export async function ownMedia(env: AppEnv, tenantId: string, mediaId: string, kind?: string) {
  const m = await env.DB.prepare("SELECT * FROM media WHERE id=? AND tenant_id=?").bind(mediaId, tenantId).first<any>();
  if (!m || (kind && m.kind !== kind)) throw new AppError("media_invalid", 422);
  return m;
}

/** رفع ملف المثال عبر Resumable Upload API؛ تطلبه Meta لاعتماد قالب بترويسة وسائط. */
async function uploadExample(env: AppEnv, token: string, m: any): Promise<string> {
  const file = await env.MEDIA.get(m.r2_key);
  if (!file) throw new AppError("media_invalid", 422);
  const s = await graph<{ id: string }>(env, token, `${env.META_APP_ID}/uploads`, {
    method: "POST", query: { file_name: m.file_name, file_length: String(m.size), file_type: m.mime },
  });
  const r = await graph<{ h: string }>(env, null, s.id, {
    method: "POST", headers: { authorization: `OAuth ${token}`, file_offset: "0" }, body: await file.arrayBuffer(), timeout: 60_000,
  });
  return r.h;
}

const values = (b: z.infer<typeof schema>) => [b.title, b.language, b.category, b.headerType, b.headerText, b.headerMediaId, b.body, b.footer, JSON.stringify(b.buttons), JSON.stringify(b.examples)];

export const templates = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const { results } = await c.env.DB.prepare("SELECT * FROM templates WHERE tenant_id=? AND status<>'DELETED' ORDER BY updated_at DESC LIMIT 500").bind(c.get("auth").tenantId).all();
    return c.json(results.map(toTemplate));
  })
  .get("/:id", async (c) => c.json(await get(c.env, c.get("auth").tenantId, c.req.param("id"))))
  .post("/", async (c) => {
    const { tenantId } = need(c, "operator");
    const b = await body(c, schema);
    if (b.headerMediaId) await ownMedia(c.env, tenantId, b.headerMediaId, b.headerType);
    await room(c.env, tenantId, "templates", 500);
    const tid = id(), now = Date.now();
    await c.env.DB.prepare(
      `INSERT INTO templates (id,tenant_id,title,language,category,header_type,header_text,header_media_id,body,footer,buttons,examples,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(tid, tenantId, ...values(b), now, now).run();
    return c.json({ id: tid }, 201);
  })
  .put("/:id", async (c) => {
    const { tenantId } = need(c, "operator");
    const b = await body(c, schema);
    if (b.headerMediaId) await ownMedia(c.env, tenantId, b.headerMediaId, b.headerType);
    // القالب المرسل إلى Meta لا يُعدَّل هنا؛ ينسخه العميل ثم يرسل النسخة للاعتماد.
    const r = await c.env.DB.prepare(
      `UPDATE templates SET title=?,language=?,category=?,header_type=?,header_text=?,header_media_id=?,body=?,footer=?,buttons=?,examples=?,updated_at=?
       WHERE id=? AND tenant_id=? AND status='DRAFT'`).bind(...values(b), Date.now(), c.req.param("id"), tenantId).run();
    if (!r.meta.changes) { await get(c.env, tenantId, c.req.param("id")); throw new AppError("template_locked", 409); }
    return c.json({ id: c.req.param("id") });
  })
  .post("/:id/duplicate", async (c) => {
    const { tenantId } = need(c, "operator");
    const t = await get(c.env, tenantId, c.req.param("id"));
    if (!t.named && /\{\{\s*\d/.test(t.body)) throw new AppError("template_positional", 409);
    await room(c.env, tenantId, "templates", 500);
    const nid = id(), now = Date.now();
    const b = await body(c, z.object({ title: z.string().trim().min(1).max(120) }));
    await c.env.DB.prepare(
      `INSERT INTO templates (id,tenant_id,title,language,category,header_type,header_text,header_media_id,body,footer,buttons,examples,created_at,updated_at)
       SELECT ?,tenant_id,?,language,category,header_type,header_text,header_media_id,body,footer,buttons,examples,?,? FROM templates WHERE id=? AND tenant_id=?`,
    ).bind(nid, b.title, now, now, t.id, tenantId).run();
    return c.json({ id: nid }, 201);
  })
  .post("/:id/submit", async (c) => {
    const { tenantId } = need(c, "operator");
    const { accountId } = await body(c, z.object({ accountId: z.string().max(64) }));
    const env = c.env;
    const t = await get(env, tenantId, c.req.param("id"));
    if (t.status !== "DRAFT") throw new AppError("template_locked", 409);
    const content: TemplateContent = t;
    const issues = validateTemplate(content);
    if (issues.length) throw new AppError("template_invalid", 422, issues);
    const a = await env.DB.prepare("SELECT * FROM wa_accounts WHERE id=? AND tenant_id=? AND status='connected'").bind(accountId, tenantId).first<any>();
    if (!a) throw new AppError("wa_disconnected", 409);
    const token = await accountToken(env, a);
    const name = `nd_${t.category === "MARKETING" ? "mk" : "ut"}_${t.id.slice(0, 12)}`;
    try {
      const handle = t.headerMediaId && !["NONE", "TEXT"].includes(t.headerType)
        ? await uploadExample(env, token, await ownMedia(env, tenantId, t.headerMediaId, t.headerType)) : undefined;
      const r = await graph<{ id: string; status: string; category?: string }>(env, token, `${a.waba_id}/message_templates`, {
        method: "POST", json: toMetaTemplate(name, content, handle), timeout: 30_000,
      });
      // قد تغيّر Meta التصنيف (مثلاً من خدمي إلى تسويقي)؛ نحفظ ما اعتمدته هي.
      await env.DB.prepare("UPDATE templates SET account_id=?, meta_id=?, name=?, status=?, category=COALESCE(?,category), updated_at=? WHERE id=? AND tenant_id=?")
        .bind(a.id, r.id, name, r.status.toUpperCase(), r.category?.toUpperCase() ?? null, Date.now(), t.id, tenantId).run();
      await audit(c, "template.submitted", t.id);
      return c.json({ status: r.status });
    } catch (e) {
      if (!(e instanceof MetaError)) throw e;
      await logIntegration(env, tenantId, "meta.template", e.message, { code: e.code, subcode: e.subcode });
      throw new AppError("template_submit_failed", 502, { code: e.subcode ?? e.code, message: e.message });
    }
  })
  .post("/sync", async (c) => {
    const { tenantId } = need(c, "operator");
    const { results } = await c.env.DB.prepare("SELECT * FROM wa_accounts WHERE tenant_id=? AND status='connected'").bind(tenantId).all<any>();
    try {
      for (const a of results) await syncTemplates(c.env, tenantId, a.id, a.waba_id, await accountToken(c.env, a));
    } catch (e) {
      if (!(e instanceof MetaError)) throw e;
      await logIntegration(c.env, tenantId, "meta.template_sync", e.message, { code: e.code });
      throw new AppError("template_sync_failed", 502, { code: e.code, message: e.message });
    }
    return c.json({ ok: true });
  })
  .delete("/:id", async (c) => {
    const { tenantId } = need(c, "operator");
    const t = await get(c.env, tenantId, c.req.param("id"));
    if (t.status !== "DRAFT") throw new AppError("template_locked", 409);
    const used = await c.env.DB.prepare("SELECT 1 FROM campaigns WHERE template_id=? LIMIT 1").bind(t.id).first();
    if (used) throw new AppError("template_in_use", 409);
    await c.env.DB.prepare("DELETE FROM templates WHERE id=? AND tenant_id=?").bind(t.id, tenantId).run();
    return c.json({ ok: true });
  });
