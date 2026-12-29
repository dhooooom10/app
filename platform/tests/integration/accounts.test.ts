import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, BODY, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "./harness";

let rig: Rig, a: Client, b: Client;
beforeAll(async () => { rig = await boot(8801); a = await rig.signup("جهة أ"); b = await rig.signup("جهة ب"); });
afterAll(() => rig?.stop());

describe("auth", () => {
  it("rejects bad input, duplicate email, bad credentials and foreign origins", async () => {
    const c = rig.client();
    expect((await c.post("/api/auth/register", { name: "x" })).status).toBe(422);
    expect((await c.post("/api/auth/login", { email: a.email, password: "wrong" })).json.error.code).toBe("bad_credentials");
    expect((await a.post("/api/groups", { name: "x" }, { origin: "https://evil.example" })).json.error.code).toBe("bad_origin");
    expect((await c.get("/api/contacts")).status).toBe(401);
  });
  it("throttles repeated logins", async () => {
    const c = rig.client(); const codes: number[] = [];
    for (let i = 0; i < 14; i++) codes.push((await c.call("POST", "/api/auth/login", { email: "nobody@example.test", password: "x" }, { "cf-connecting-ip": "9.9.9.9" })).status);
    expect(codes).toContain(429);
  });
});

describe("whatsapp connection", () => {
  it("refuses an account id the token was not granted", async () => {
    const r = await a.post("/api/whatsapp/connect", { code: "code_900100", wabaId: "900200", phoneNumberId: "700200" });
    expect(r.json.error.code).toBe("wa_not_granted");
  });
  it("connects, registers the number and stores the token encrypted", async () => {
    const acc = await connect(a);
    expect(acc).toMatchObject({ status: "connected", limitTier: "TIER_10K" });
    expect(acc.numbers[0].status).toBe("CONNECTED");
    expect(JSON.stringify(acc)).not.toMatch(/tok_|token/);
    const row = rig.sql("SELECT token_enc FROM wa_accounts")[0];
    expect(row.token_enc).toMatch(/^v1\./);
    expect(row.token_enc).not.toContain("tok_");
  });
  it("does not let another tenant claim the same account", async () => {
    expect((await b.post("/api/whatsapp/connect", { code: "code_900100", wabaId: "900100", phoneNumberId: "700100" })).json.error.code).toBe("wa_linked_elsewhere");
  });
  it("reports a failed exchange clearly", async () => {
    const r = await b.post("/api/whatsapp/connect", { code: "bad" });
    expect([r.status, r.json.error.code]).toEqual([502, "wa_connect_failed"]);
  });
  it("disconnects and reconnects", async () => {
    const acc = (await a.get("/api/whatsapp/accounts")).json[0];
    expect((await a.del(`/api/whatsapp/accounts/${acc.id}`)).status).toBe(200);
    expect(rig.sql("SELECT token_enc t, status s FROM wa_accounts")[0]).toEqual({ t: null, s: "disconnected" });
    const again = await connect(a);
    expect(again).toMatchObject({ id: acc.id, status: "connected" });
  });
});

describe("templates", () => {
  it("submits, gets approved by webhook, then locks", async () => {
    const acc = (await a.get("/api/whatsapp/accounts")).json[0];
    const id = await approvedTemplate(a, acc.id);
    expect((await a.put(`/api/templates/${id}`, BODY)).json.error.code).toBe("template_locked");
    const dup = await a.post(`/api/templates/${id}/duplicate`, { title: "نسخة" });
    expect((await a.get(`/api/templates/${dup.json.id}`)).json).toMatchObject({ status: "DRAFT", body: BODY.body });
  });
  it("shows the rejection reason", async () => {
    const acc = (await a.get("/api/whatsapp/accounts")).json[0];
    const { json } = await a.post("/api/templates", { ...BODY, body: "عرض [رفض] {{name}} لفترة محدودة", examples: { name: "س" } });
    await a.post(`/api/templates/${json.id}/submit`, { accountId: acc.id });
    const t = await until(async () => { const t = (await a.get(`/api/templates/${json.id}`)).json; return t.status === "REJECTED" && t; });
    expect(t.reason).toBe("PROMOTIONAL");
  });
  it("blocks invalid content before it reaches Meta", async () => {
    const { json } = await a.post("/api/templates", { ...BODY, body: "{{name}} أهلاً" });
    const acc = (await a.get("/api/whatsapp/accounts")).json[0];
    expect((await a.post(`/api/templates/${json.id}/submit`, { accountId: acc.id })).json.error.code).toBe("template_invalid");
  });
  it("accepts media by content, not by name", async () => {
    const png = new Uint8Array(100); png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ok = await a.post("/api/media?name=../../صورة.png", png);
    expect(ok.json).toMatchObject({ kind: "IMAGE", fileName: "....صورة.png" });
    expect((await a.post("/api/media?name=x.png", new TextEncoder().encode("<script>alert(1)</script>"))).json.error.code).toBe("file_type");
  });
});

describe("contacts", () => {
  it("validates, merges, and never downgrades data", async () => {
    const r = await importRows(a, ["0551111116", "551111116", "٠٥٥١١١١١٢٦", "123", ""]);
    expect(r).toMatchObject({ created: 2, invalid: 2 });
    const again = await importRows(a, ["0551111116"], { consent: false, group: "أخرى", fields: { city: "جدة" } });
    expect(again).toMatchObject({ created: 0, updated: 1 });
    const c = (await a.get("/api/contacts?q=0551111116".replace("0551", "96655 1".replace(" ", "")))).json.items[0];
    expect(c).toMatchObject({ consent: "granted", fields: { "الموعد": "الأحد", city: "جدة" } });
    expect(c.groupIds).toHaveLength(2);
  });
  it("searches arabic regardless of spelling variants", async () => {
    await a.post("/api/contacts", { phone: "0552222226", name: "أحمد الفُضيلة", consent: null });
    expect((await a.get(`/api/contacts?q=${encodeURIComponent("احمد الفضيله")}`)).json.total).toBe(1);
  });
  it("lists every template variable source", async () => expect((await a.get("/api/contacts/fields")).json).toEqual(expect.arrayContaining(["الموعد", "city"])));
});

describe("tenant isolation", () => {
  it("B cannot read, change or reference anything that belongs to A", async () => {
    const acc = (await a.get("/api/whatsapp/accounts")).json[0];
    const num = acc.numbers[0].id;
    const tpl = (await a.get("/api/templates")).json[0].id;
    const con = (await a.get("/api/contacts")).json.items[0];
    const grp = (await a.get("/api/groups")).json[0].id;
    const med = (await a.post("/api/media?name=a.pdf", new TextEncoder().encode("%PDF-1.4 x"))).json.id;
    const cam = (await a.post("/api/campaigns", campaign({ numberId: num, templateId: tpl }))).json.id;

    for (const p of ["/api/contacts", "/api/groups", "/api/templates", "/api/campaigns", "/api/whatsapp/accounts", "/api/suppressions"]) {
      const j = (await b.get(p)).json; expect([p, (j.items ?? j).length]).toEqual([p, 0]);
    }
    const denied: [string, string, unknown?][] = [
      ["GET", `/api/templates/${tpl}`], ["GET", `/api/campaigns/${cam}`], ["GET", `/api/media/${med}`],
      ["PUT", `/api/contacts/${con.id}`, { name: "x", consent: null, groupIds: [] }], ["PUT", `/api/templates/${tpl}`, BODY], ["PUT", `/api/campaigns/${cam}`, campaign({})],
      ["DELETE", `/api/groups/${grp}`], ["DELETE", `/api/templates/${tpl}`], ["DELETE", `/api/campaigns/${cam}`], ["DELETE", `/api/whatsapp/accounts/${acc.id}`],
      ["POST", `/api/campaigns/${cam}/launch`, {}], ["POST", `/api/campaigns/${cam}/preflight`, {}], ["POST", `/api/campaigns/${cam}/cancel`, {}],
      ["POST", `/api/campaigns/${cam}/duplicate`, { name: "x" }], ["POST", `/api/templates/${tpl}/duplicate`, { title: "x" }], ["POST", `/api/whatsapp/numbers/${num}/refresh`, {}],
      ["POST", `/api/whatsapp/numbers/${num}/register`, {}], ["POST", "/api/imports", { fileName: "f", groupId: grp, consent: null }],
      ["POST", "/api/contacts", { phone: "0553333336", consent: null, groupId: grp }], ["POST", "/api/contacts/group", { ids: [con.id], groupId: grp, action: "remove" }],
      ["POST", "/api/campaigns", campaign({ numberId: num })], ["POST", "/api/campaigns", campaign({ templateId: tpl })],
    ];
    for (const [m, p, d] of denied) expect([m, p, (await b.call(m, p, d)).status]).toEqual([m, p, 404]);
    expect((await b.post("/api/campaigns", campaign({ headerMediaId: med }))).json.error.code).toBe("media_invalid");
    expect((await b.get(`/api/campaigns/${cam}/messages`)).json.total).toBe(0);
    // تمرير معرّفات جهات أو مجموعات عميل آخر في الجمهور لا يجلب أحداً
    for (const audience of [{ type: "contacts", ids: [con.id] }, { type: "groups", ids: [grp] }]) {
      const id = (await b.post("/api/campaigns", campaign({ audience }))).json.id;
      expect((await b.post(`/api/campaigns/${id}/preflight`)).json.audience).toBe(0);
    }
    await b.post("/api/contacts/delete", { ids: [con.id] });
    expect((await a.get("/api/contacts")).json.items.some((x: any) => x.id === con.id)).toBe(true);
  });
  it("database itself refuses cross-tenant links", () => {
    const [ta, tb] = rig.sql("SELECT id FROM tenants ORDER BY created_at").map((r) => r.id);
    const g = rig.sql(`SELECT id FROM groups WHERE tenant_id='${ta}' LIMIT 1`)[0].id;
    const ct = rig.sql(`SELECT id FROM contacts WHERE tenant_id='${ta}' LIMIT 1`)[0].id;
    expect(() => rig.sql(`INSERT INTO group_members VALUES ('${tb}','${g}','${ct}')`)).toThrow(/FOREIGN KEY/);
  });
  it("enforces roles", async () => {
    const t = rig.sql(`SELECT id u FROM users WHERE email='${a.email}'`)[0].u;
    rig.sql(`UPDATE memberships SET role='viewer' WHERE user_id='${t}'`);
    expect((await a.get("/api/contacts")).status).toBe(200);
    expect((await a.post("/api/groups", { name: "ممنوع" })).status).toBe(403);
    rig.sql(`UPDATE memberships SET role='operator' WHERE user_id='${t}'`);
    expect((await a.post("/api/groups", { name: "مسموح" })).status).toBe(201);
    expect((await a.post("/api/whatsapp/connect", { code: "code_900100" })).status).toBe(403);
    rig.sql(`UPDATE memberships SET role='owner' WHERE user_id='${t}'`);
  });
});

describe("webhook endpoint", () => {
  it("answers verification and rejects forged calls", async () => {
    expect(await (await fetch(`${rig.base}/webhooks/meta?hub.mode=subscribe&hub.verify_token=vt&hub.challenge=77`)).text()).toBe("77");
    expect((await fetch(`${rig.base}/webhooks/meta?hub.mode=subscribe&hub.verify_token=no&hub.challenge=77`)).status).toBe(403);
    expect((await rig.hook({ object: "x" }, "wrong")).status).toBe(401);
    expect((await fetch(`${rig.base}/webhooks/meta`, { method: "POST", body: "{}" })).status).toBe(401);
  });
});

it("deletes everything on request", async () => {
  await importRows(b, phones(5));
  expect((await b.post("/api/tenant/delete", { password: "nope" })).status).toBe(400);
  expect((await b.post("/api/tenant/delete", { password: "correct horse battery" })).status).toBe(200);
  expect((await b.get("/api/me")).status).toBe(401);
  expect(rig.sql("SELECT (SELECT COUNT(*) FROM tenants) t, (SELECT COUNT(*) FROM users) u, (SELECT COUNT(DISTINCT tenant_id) FROM contacts) c")[0]).toEqual({ t: 1, u: 1, c: 1 });
});
