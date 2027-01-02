import { afterAll, beforeAll, expect, test } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "./harness";

const ORIGIN = `chrome-extension://${"a".repeat(32)}`;
let rig: Rig, c: Client, n = 0;
beforeAll(async () => { rig = await boot(8849); c = await rig.signup("جهة الإضافة"); }, 90_000);
afterAll(() => rig?.stop());

const ext = (key: string) => async (method: string, path: string, data?: unknown) => {
  const r = await fetch(`${rig.base}/api/ext${path}`, { method, headers: { origin: ORIGIN, ...(key && { authorization: `Bearer ${key}` }), ...(data !== undefined && { "content-type": "application/json" }), "cf-connecting-ip": `10.9.0.${++n}` }, body: data === undefined ? undefined : JSON.stringify(data) });
  return { status: r.status, json: await r.json().catch(() => null) as any, headers: r.headers };
};
const code = async (who: Client) => (await who.post("/api/extensions/code")).json.code as string;
const linkTo = async (who: Client) => { const r = await ext("")("POST", "/link", { code: await code(who), browser: "Chrome" }); expect(r.status).toBe(201); return ext(r.json.key); };

test("الرمز يعمل مرة واحدة وينتهي، ولا يُحفظ نصه ولا نص المفتاح", async () => {
  const k = await code(c); expect(k).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
  const both = await Promise.all([1, 2, 3].map(() => ext("")("POST", "/link", { code: k.toLowerCase(), browser: "Edge" })));
  expect(both.map((r) => r.status).sort()).toEqual([201, 400, 400]);
  const key = both.find((r) => r.status === 201)!.json.key, row = rig.sql("SELECT * FROM extensions")[0];
  expect(JSON.stringify(row)).not.toContain(key); expect(row.linked).toBe(1);
  const late = await code(c); rig.sql("UPDATE extensions SET expires_at=1 WHERE linked=0");
  expect((await ext("")("POST", "/link", { code: late, browser: "Chrome" })).json.error.code).toBe("link_code");
  // رمز لم يُستعمل بعد ليس مفتاحاً
  expect((await ext("A".repeat(43))("GET", "/me")).status).toBe(401);
});

test("المسارات المسموحة وحدها، والكوكي لا يفتح هذه الواجهة ولا المفتاح يفتح المنصة", async () => {
  const x = await linkTo(c), me = await x("GET", "/me");
  expect(me.json).toMatchObject({ org: "جهة الإضافة", role: "owner" }); expect(JSON.stringify(me.json)).not.toContain("@");
  expect(me.headers.get("access-control-allow-origin")).toBe(ORIGIN); expect(me.headers.get("access-control-allow-credentials")).toBeNull();
  for (const [m, p] of [["GET", "/whatsapp/usage"], ["POST", "/whatsapp/connect"], ["POST", "/contacts/delete"], ["POST", "/templates"], ["DELETE", `/campaigns/${"a".repeat(32)}`], ["GET", `/campaigns/${"a".repeat(32)}/messages`], ["GET", "/team"], ["GET", "/audit"], ["GET", "/extensions"], ["POST", "/tenant/delete"]] as const)
    expect((await x(m, p, m === "GET" ? undefined : {})).status, p).toBe(404);
  expect((await c.get("/api/ext/me")).status).toBe(401);
  const evil = await fetch(`${rig.base}/api/ext/me`, { headers: { origin: "https://evil.example" } }); expect(evil.headers.get("access-control-allow-origin")).toBeNull();
});

test("إرسال كامل من الإضافة بفحوص المنصة نفسها، ولا يظهر رمز Meta", async () => {
  const acc = await connect(c), tpl = await approvedTemplate(c, acc.id), ok = await importRows(c, phones(6), { group: "موافقون" }), no = await importRows(c, phones(3, 20), { group: "بلا موافقة", consent: false });
  const x = await linkTo(c), a = await x("GET", "/whatsapp/accounts"); expect(a.json[0].numbers).toHaveLength(1); expect(JSON.stringify(a.json)).not.toMatch(/token|EAA/i);
  const make = async (groupId: string) => (await x("POST", "/campaigns", campaign({ numberId: acc.numbers[0].id, templateId: tpl, audience: { type: "groups", ids: [groupId] } }))).json.id;
  const bad = await make(no.groupId); expect((await x("POST", `/campaigns/${bad}/preflight`)).json.canLaunch).toBe(false);
  const refused = await x("POST", `/campaigns/${bad}/launch`); expect([refused.status, refused.json.error.code]).toEqual([409, "preflight_failed"]);
  const id = await make(ok.groupId); expect((await x("POST", `/campaigns/${id}/preflight`)).json).toMatchObject({ canLaunch: true, eligible: 6 });
  // ضغطتان معاً لا ترسلان مرتين
  const two = await Promise.all([x("POST", `/campaigns/${id}/launch`), x("POST", `/campaigns/${id}/launch`)]); expect(two.map((r) => r.status).sort()).toEqual([200, 409]);
  const done = await until(async () => { const r = (await x("GET", `/campaigns/${id}`)).json; return r.status === "completed" && r; }); expect(done.counts.accepted).toBe(6);
  expect((await x("PUT", `/campaigns/${id}`, campaign({}))).json.error.code).toBe("campaign_state");
});

test("لا ترى إضافة جهة بيانات جهة أخرى", async () => {
  const other = await rig.signup("جهة أخرى"), x = await linkTo(other), mine = (await c.get("/api/campaigns")).json[0].id;
  expect((await x("GET", "/campaigns")).json).toEqual([]); expect((await x("GET", "/contacts")).json.total).toBe(0);
  for (const p of ["", "/launch", "/cancel"]) expect((await x(p ? "POST" : "GET", `/campaigns/${mine}${p}`)).status).toBe(404);
  const id = rig.sql("SELECT id FROM extensions WHERE linked=1 ORDER BY created_at LIMIT 1")[0].id; expect((await other.del(`/api/extensions/${id}`)).status).toBe(404);
});

test("الإلغاء وتغيير كلمة المرور والإيقاف والدور تسري فوراً", async () => {
  const w = await rig.signup("جهة الإلغاء"), x = await linkTo(w), tid = (await w.get("/api/me")).json.tenant.id;
  rig.sql(`UPDATE memberships SET role='viewer' WHERE tenant_id='${tid}'`); expect((await x("POST", "/campaigns", campaign({}))).status).toBe(403);
  rig.sql(`UPDATE memberships SET role='owner' WHERE tenant_id='${tid}'`); rig.sql(`UPDATE tenants SET status='suspended' WHERE id='${tid}'`);
  expect((await x("POST", "/campaigns", campaign({}))).json.error.code).toBe("tenant_suspended"); rig.sql(`UPDATE tenants SET status='active' WHERE id='${tid}'`);
  const list = (await w.get("/api/extensions")).json; expect(list).toHaveLength(1); expect((await w.del(`/api/extensions/${list[0].id}`)).status).toBe(200); expect((await x("GET", "/me")).status).toBe(401);
  const y = await linkTo(w); expect((await w.post("/api/me/password", { current: "correct horse battery", password: "another long password" })).status).toBe(200); expect((await y("GET", "/me")).status).toBe(401);
  const z = await linkTo(w); expect((await z("POST", "/unlink", {})).status).toBe(200); expect((await z("GET", "/me")).status).toBe(401);
  for (let i = 0; i < 5; i++) await linkTo(w); expect((await w.post("/api/extensions/code")).json.error.code).toBe("too_many");
});
