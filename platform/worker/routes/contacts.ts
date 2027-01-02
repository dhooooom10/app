import { Hono } from "hono";
import { z } from "zod";
import type { Contact, Group } from "../../shared/api";
import { normalizePhone } from "../../shared/phone";
import { normalizeText } from "../../shared/text";
import type { AppEnv, HonoEnv } from "../env";
import { contactsLeft, COST, dailyRoom, onFree, spend } from "../lib/capacity";
import { planOf, usage } from "../lib/plan";
import { AppError, audit, body, DAY, id, need, notFound, room } from "../lib/util";

const str = (n: number) => z.string().trim().max(n);
const fields = z.record(str(60).min(1), str(1000)).refine((f) => Object.keys(f).length <= 40 && JSON.stringify(f).length <= 8000);
const person = { name: str(200).default(""), email: str(200).default(""), org: str(200).default(""), fields: fields.default({}) };
const consentIn = z.object({ source: str(300).min(3), at: z.number().int().positive() }).refine((x) => x.at <= Date.now() + DAY);

interface Row { phone: string; name: string; email: string; org: string; fields: Record<string, string> }
const searchText = (r: Row) => normalizeText([r.name, r.org, r.email, r.phone].join(" "));

/** إدراج أو تحديث دفعة بعبارة واحدة. القيم الفارغة لا تمحو بيانات موجودة، والإلغاء السابق للموافقة لا يُنقض بالاستيراد. */
async function upsert(env: AppEnv, tenantId: string, rows: Row[], consent: { source: string; at: number } | null, groupId: string | null) {
  const now = Date.now();
  const phones = JSON.stringify(rows.map((r) => r.phone));
  const before = new Map((await env.DB.prepare("SELECT phone,name,email,org FROM contacts WHERE tenant_id=? AND phone IN (SELECT value FROM json_each(?))").bind(tenantId, phones).all<Row>()).results.map((r) => [r.phone, r]));
  // نص البحث من البيانات بعد الدمج: القيمة الفارغة في الملف لا تمحو المحفوظ، فلا تمحوه من البحث أيضاً
  const json = JSON.stringify(rows.map((r) => { const o = before.get(r.phone); return { ...r, id: id(), s: searchText({ ...r, name: r.name || o?.name || "", email: r.email || o?.email || "", org: r.org || o?.org || "" }) }; }));
  const created = rows.length - before.size;
  await spend(env, tenantId, created * COST.created + before.size * COST.updated);
  const { limits } = await planOf(env, tenantId);
  // حد الباقة شرط في العبارة نفسها أدناه: لا يُحفظ شيء من الدفعة إن تجاوزته
  const g = consent ? "granted" : "none";
  const st = [env.DB.prepare(
    `INSERT INTO contacts (id,tenant_id,phone,name,email,org,fields,search,consent,consent_source,consent_at,created_at,updated_at)
     SELECT value->>'id', ?1, value->>'phone', value->>'name', value->>'email', value->>'org', value->'fields', value->>'s', ?2, ?3, ?4, ?5, ?5
     FROM json_each(?6) WHERE ?7=0 OR (SELECT COUNT(*) FROM contacts WHERE tenant_id=?1)+?7<=?8
     ON CONFLICT(tenant_id,phone) DO UPDATE SET
       name=CASE WHEN excluded.name<>'' THEN excluded.name ELSE name END,
       email=CASE WHEN excluded.email<>'' THEN excluded.email ELSE email END,
       org=CASE WHEN excluded.org<>'' THEN excluded.org ELSE org END,
       fields=json_patch(fields, excluded.fields),
       search=excluded.search,
       consent_source=CASE WHEN consent='none' THEN excluded.consent_source ELSE consent_source END,
       consent_at=CASE WHEN consent='none' THEN excluded.consent_at ELSE consent_at END,
       consent=CASE WHEN consent='none' THEN excluded.consent ELSE consent END,
       updated_at=excluded.updated_at`,
  ).bind(tenantId, g, consent?.source ?? null, consent?.at ?? null, now, json, created, limits.contacts)];
  if (groupId) st.push(env.DB.prepare(
    "INSERT OR IGNORE INTO group_members SELECT tenant_id, ?, id FROM contacts WHERE tenant_id=? AND phone IN (SELECT value FROM json_each(?))",
  ).bind(groupId, tenantId, phones));
  const res = await env.DB.batch(st);
  if (!res[0]!.meta.changes) throw new AppError("plan_contacts", 403, { max: limits.contacts });
  return { created, updated: before.size };
}

/** سعة المنصة كلها لليوم على الخطة المجانية، ونصيب هذا العميل منها. */
async function today(env: AppEnv, tenantId: string, n: number) {
  const [{ contacts }, own] = await Promise.all([dailyRoom(env), contactsLeft(env, tenantId)]);
  if (n > contacts) throw new AppError("platform_daily", 503, { max: contacts });
  if (n > own) throw new AppError("tenant_daily", 429, { max: own });
}

async function ownGroup(env: AppEnv, tenantId: string, gid: string) {
  const g = await env.DB.prepare("SELECT id FROM groups WHERE id=? AND tenant_id=?").bind(gid, tenantId).first();
  if (!g) throw notFound();
}

export const contacts = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const t = c.get("auth").tenantId;
    const q = c.req.query();
    const size = Math.min(Math.max(Number(q.size) || 50, 1), 1000);
    const page = Math.max(Number(q.page) || 1, 1);
    const where = ["c.tenant_id=?"];
    const args: unknown[] = [t];
    if (q.q) { where.push("c.search LIKE ? ESCAPE '\\'"); args.push(`%${normalizeText(q.q).replace(/^\+|^0+(?=\d)/, "").replace(/[\\%_]/g, "\\$&")}%`); }
    if (q.group) { where.push("c.id IN (SELECT contact_id FROM group_members WHERE group_id=? AND tenant_id=?)"); args.push(q.group, t); }
    if (q.consent && ["granted", "none", "revoked"].includes(q.consent)) { where.push("c.consent=?"); args.push(q.consent); }
    const w = where.join(" AND ");
    const [rows, count] = await c.env.DB.batch<any>([
      c.env.DB.prepare(
        `SELECT c.*, s.phone IS NOT NULL suppressed, (SELECT json_group_array(group_id) FROM group_members g WHERE g.contact_id=c.id) gids
         FROM contacts c LEFT JOIN suppressions s ON s.tenant_id=c.tenant_id AND s.phone=c.phone
         WHERE ${w} ORDER BY c.created_at DESC, c.id LIMIT ? OFFSET ?`).bind(...args, size, (page - 1) * size),
      c.env.DB.prepare(`SELECT COUNT(*) n FROM contacts c WHERE ${w}`).bind(...args),
    ]);
    return c.json({
      total: count!.results[0].n as number,
      items: rows!.results.map((r): Contact => ({
        id: r.id, phone: r.phone, name: r.name, email: r.email, org: r.org, fields: JSON.parse(r.fields), consent: r.consent,
        consentSource: r.consent_source, consentAt: r.consent_at, suppressed: !!r.suppressed, groupIds: JSON.parse(r.gids), createdAt: r.created_at,
      })),
    });
  })
  /** أسماء الحقول المتاحة لربط متغيرات الرسالة بها. */
  .get("/fields", async (c) => {
    const { results } = await c.env.DB.prepare(
      "SELECT DISTINCT j.key k FROM (SELECT fields FROM contacts WHERE tenant_id=? ORDER BY created_at DESC LIMIT 2000) c, json_each(c.fields) j LIMIT 100",
    ).bind(c.get("auth").tenantId).all<{ k: string }>();
    return c.json(results.map((r) => r.k));
  })
  .post("/", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ phone: str(40), ...person, consent: consentIn.nullable(), groupId: str(64).nullish() }));
    const phone = normalizePhone(b.phone, a.country);
    if (!phone) throw new AppError("phone_invalid", 422);
    if (b.groupId) await ownGroup(c.env, a.tenantId, b.groupId);
    const r = await upsert(c.env, a.tenantId, [{ phone, name: b.name, email: b.email, org: b.org, fields: b.fields }], b.consent, b.groupId ?? null);
    return c.json(r, 201);
  })
  .put("/:id", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ ...person, consent: consentIn.nullable(), groupIds: z.array(str(64)).max(100) }));
    const cur = await c.env.DB.prepare("SELECT phone, consent, consent_source, consent_at FROM contacts WHERE id=? AND tenant_id=?").bind(c.req.param("id"), a.tenantId).first<any>();
    if (!cur) throw notFound();
    await spend(c.env, a.tenantId, b.groupIds.length * COST.member);
    const state = b.consent ? "granted" : cur.consent === "granted" ? "revoked" : cur.consent;
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE contacts SET name=?,email=?,org=?,fields=?,search=?,consent=?,consent_source=?,consent_at=?,updated_at=? WHERE id=? AND tenant_id=?")
        .bind(b.name, b.email, b.org, JSON.stringify(b.fields), searchText({ ...b, phone: cur.phone }), state,
          b.consent?.source ?? cur.consent_source, b.consent?.at ?? cur.consent_at, Date.now(), c.req.param("id"), a.tenantId),
      c.env.DB.prepare("DELETE FROM group_members WHERE contact_id=? AND tenant_id=?").bind(c.req.param("id"), a.tenantId),
      c.env.DB.prepare("INSERT INTO group_members SELECT tenant_id, id, ? FROM groups WHERE tenant_id=? AND id IN (SELECT value FROM json_each(?))")
        .bind(c.req.param("id"), a.tenantId, JSON.stringify(b.groupIds)),
      // إلغاء الموافقة منعٌ يسري على ما ينتظر الإرسال، ويبقى إن حُذفت الجهة ثم استُوردت. تسجيل موافقة جديدة يرفعه.
      b.consent ? c.env.DB.prepare("DELETE FROM suppressions WHERE tenant_id=? AND phone=? AND reason='revoked'").bind(a.tenantId, cur.phone)
        : c.env.DB.prepare("INSERT OR IGNORE INTO suppressions SELECT ?,?,'revoked',? WHERE ?='revoked'").bind(a.tenantId, cur.phone, Date.now(), state),
    ]);
    return c.json({ ok: true });
  })
  .post("/delete", async (c) => {
    const a = need(c, "operator");
    const { ids } = await body(c, z.object({ ids: z.array(str(64)).min(1).max(1000) }));
    const list = JSON.stringify(ids);
    await spend(c.env, a.tenantId, ids.length * COST.removed);
    // حذف الجهة يمحو هويتها من سجلات الحملات أيضاً؛ وتبقى في قائمة المنع إن كانت فيها.
    await c.env.DB.batch([
      c.env.DB.prepare(
        `UPDATE campaign_messages SET phone='x:'||id, name='', params='{}', error_detail=NULL, contact_id=NULL, status=CASE WHEN status='pending' THEN 'cancelled' ELSE status END
         WHERE tenant_id=? AND contact_id IN (SELECT value FROM json_each(?))`).bind(a.tenantId, list),
      c.env.DB.prepare("DELETE FROM contacts WHERE tenant_id=? AND id IN (SELECT value FROM json_each(?))").bind(a.tenantId, list),
    ]);
    await audit(c, "contacts.deleted", null, { count: ids.length });
    return c.json({ ok: true });
  })
  .post("/group", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ ids: z.array(str(64)).min(1).max(1000), groupId: str(64), action: z.enum(["add", "remove"]) }));
    await ownGroup(c.env, a.tenantId, b.groupId);
    await spend(c.env, a.tenantId, b.ids.length * COST.member);
    await (b.action === "add"
      ? c.env.DB.prepare("INSERT OR IGNORE INTO group_members SELECT tenant_id, ?, id FROM contacts WHERE tenant_id=? AND id IN (SELECT value FROM json_each(?))")
      : c.env.DB.prepare("DELETE FROM group_members WHERE group_id=? AND tenant_id=? AND contact_id IN (SELECT value FROM json_each(?))")
    ).bind(b.groupId, a.tenantId, JSON.stringify(b.ids)).run();
    return c.json({ ok: true });
  });

export const groups = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const { results } = await c.env.DB.prepare(
      "SELECT g.id, g.name, g.origin, COUNT(m.contact_id) count FROM groups g LEFT JOIN group_members m ON m.group_id=g.id WHERE g.tenant_id=? GROUP BY g.id ORDER BY g.created_at DESC",
    ).bind(c.get("auth").tenantId).all<any>();
    return c.json<Group[]>(results);
  })
  .post("/", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ name: str(100).min(1) }));
    return c.json({ id: await createGroup(c.env, a.tenantId, b.name, "manual") }, 201);
  })
  .patch("/:id", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ name: str(100).min(1) }));
    const r = await c.env.DB.prepare("UPDATE OR IGNORE groups SET name=? WHERE id=? AND tenant_id=?").bind(b.name, c.req.param("id"), a.tenantId).run();
    if (!r.meta.changes) { await ownGroup(c.env, a.tenantId, c.req.param("id")); throw new AppError("group_exists", 409); }
    return c.json({ ok: true });
  })
  .delete("/:id", async (c) => {
    const a = need(c, "operator");
    const r = await c.env.DB.prepare("DELETE FROM groups WHERE id=? AND tenant_id=?").bind(c.req.param("id"), a.tenantId).run();
    if (!r.meta.changes) throw notFound();
    return c.json({ ok: true });
  });

async function createGroup(env: AppEnv, tenantId: string, name: string, origin: string) {
  const gid = id();
  await room(env, tenantId, "groups", 1000);
  const r = await env.DB.prepare("INSERT OR IGNORE INTO groups VALUES (?,?,?,?,?)").bind(gid, tenantId, name, origin, Date.now()).run();
  if (!r.meta.changes) throw new AppError("group_exists", 409);
  return gid;
}

export const suppressions = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT s.phone, s.reason, s.created_at createdAt, c.name FROM suppressions s LEFT JOIN contacts c ON c.tenant_id=s.tenant_id AND c.phone=s.phone
       WHERE s.tenant_id=? ORDER BY s.created_at DESC LIMIT 1000`).bind(c.get("auth").tenantId).all();
    return c.json(results);
  })
  .post("/", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ phone: str(40) }));
    const phone = normalizePhone(b.phone, a.country);
    if (!phone) throw new AppError("phone_invalid", 422);
    await room(c.env, a.tenantId, "suppressions", 100_000);
    await c.env.DB.prepare("INSERT OR IGNORE INTO suppressions VALUES (?,?,'manual',?)").bind(a.tenantId, phone, Date.now()).run();
    await audit(c, "suppression.added");
    return c.json({ ok: true }, 201);
  })
  // من طلب الإيقاف بنفسه لا يعيده العميل؛ يعود فقط إذا طلب هو ذلك عبر واتساب.
  .delete("/:phone", async (c) => {
    const a = need(c, "operator");
    const r = await c.env.DB.prepare("DELETE FROM suppressions WHERE tenant_id=? AND phone=? AND reason IN ('manual','revoked')").bind(a.tenantId, c.req.param("phone")).run();
    if (!r.meta.changes) throw new AppError("suppression_locked", 409);
    await audit(c, "suppression.removed");
    return c.json({ ok: true });
  });

export const imports = new Hono<HonoEnv>()
  /** قبل حفظ أي صف: كم رقماً من هذه جديد؟ وكم يتسع له الحساب؟ */
  .post("/check", async (c) => {
    const a = need(c, "operator"), { phones, total } = await body(c, z.object({ phones: z.array(str(20)).max(10_000), total: z.number().int().min(0).default(0) }));
    await today(c.env, a.tenantId, Math.max(total, phones.length));
    const [known, { limits }, used] = await Promise.all([
      c.env.DB.prepare("SELECT COUNT(*) n FROM contacts WHERE tenant_id=? AND phone IN (SELECT value FROM json_each(?))").bind(a.tenantId, JSON.stringify(phones)).first<{ n: number }>(), planOf(c.env, a.tenantId), usage(c.env, a.tenantId)]);
    return c.json({ fresh: phones.length - known!.n, room: Math.max(0, limits.contacts - used.contacts) });
  })
  .post("/", async (c) => {
    const a = need(c, "operator");
    const b = await body(c, z.object({ fileName: str(200).min(1), groupId: str(64).nullish(), newGroup: str(100).nullish(), consent: consentIn.nullable(), excluded: z.number().int().min(0).max(50_000).default(0) }));
    let gid = b.groupId ?? null;
    if (gid) await ownGroup(c.env, a.tenantId, gid);
    else {
      // كل ملف يصير مجموعة، فيمكن اختياره لاحقاً مستلماً للحملة. الاسم المكرر يأخذ رقماً.
      const base = (b.newGroup || b.fileName.replace(/\.[^.]+$/, "")).slice(0, 90) || "ملف";
      for (let i = 1; !gid; i++) gid = await createGroup(c.env, a.tenantId, i === 1 ? base : `${base} (${i})`, "import").catch((e) => { if (e.code === "group_exists" && i < 50) return null; throw e; });
    }
    const iid = id();
    await room(c.env, a.tenantId, "imports", 5000);
    await c.env.DB.prepare("INSERT INTO imports (id,tenant_id,file_name,group_id,consent_source,consent_at,invalid_count,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(iid, a.tenantId, b.fileName, gid, b.consent?.source ?? null, b.consent?.at ?? null, b.excluded, a.userId, Date.now()).run();
    await audit(c, "contacts.import", iid, { file: b.fileName, consent: !!b.consent });
    // حجم الدفعة بما يتسع له حد المعالجة للطلب الواحد
    return c.json({ id: iid, groupId: gid, batch: onFree(c.env) ? 50 : 500 }, 201);
  })
  // الصفوف تصل على دفعات بعد قراءتها في المتصفح؛ الخادم يعيد التحقق من كل رقم ولا يعتمد على فحص الواجهة.
  .post("/:id/rows", async (c) => {
    const a = need(c, "operator");
    const imp = await c.env.DB.prepare("SELECT * FROM imports WHERE id=? AND tenant_id=?").bind(c.req.param("id"), a.tenantId).first<any>();
    if (!imp) throw notFound();
    const { rows } = await body(c, z.object({ rows: z.array(z.object({ phone: str(60), ...person })).min(1).max(500) }));
    const unique = new Map<string, Row>();
    let invalid = 0;
    for (const r of rows) {
      const phone = normalizePhone(r.phone, a.country);
      if (phone) unique.set(phone, { ...r, phone }); else invalid++;
    }
    const r = unique.size ? await upsert(c.env, a.tenantId, [...unique.values()], imp.consent_source ? { source: imp.consent_source, at: imp.consent_at } : null, imp.group_id) : { created: 0, updated: 0 };
    await c.env.DB.prepare("UPDATE imports SET created_count=created_count+?, updated_count=updated_count+?, invalid_count=invalid_count+? WHERE id=?")
      .bind(r.created, r.updated, invalid, imp.id).run();
    return c.json({ ...r, invalid });
  });
