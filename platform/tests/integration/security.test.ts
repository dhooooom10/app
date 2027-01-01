import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, BODY, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "./harness";

// كل اختبار هنا يعيد هجوماً نجح في مراجعة ديسمبر 2026
let rig: Rig, a: Client, b: Client, accountId: string, numberId: string, templateId: string;
const PW = "correct horse battery";
beforeAll(async () => {
  rig = await boot(8809); a = await rig.signup("جهة أ"); b = await rig.signup("جهة ب");
  const acc = await connect(a); accountId = acc.id; numberId = acc.numbers[0].id;
  templateId = await approvedTemplate(a, accountId, { body: "مرحباً {{name}}، أهلاً بك معنا في الافتتاح." });
}, 90_000);
afterAll(() => rig?.stop());
const make = async (c: Client, over: object) => (await c.post("/api/campaigns", { ...campaign({ numberId, templateId }), varMap: { name: { type: "text", value: "ضيفنا" } }, ...over })).json.id as string;

describe("الحسابات", () => {
  it("من سجّل ببريد المالك لا يصير مالكاً حين يضغط المالك رابط التأكيد", async () => {
    const thief = rig.client(), owner = rig.client();
    expect((await thief.post("/api/auth/register", { name: "منتحل", org: "منتحل", email: rig.admin, password: PW, kind: "company", locale: "ar" })).status).toBe(201);
    const token = await until(async () => [...rig.log().matchAll(/\[mail:verify_email\] \S*token=(\S+)/g)][2]?.[1]);
    expect((await owner.post("/api/auth/verify", { token })).status).toBe(401);
    expect((await a.post("/api/auth/verify", { token })).json.error.code).toBe("token_invalid");
    expect((await thief.get("/api/admin/overview")).status).toBe(404);
    // المالك يستعيد حسابه بكلمة مرور جديدة، فتسقط جلسة المنتحل
    await owner.post("/api/auth/forgot", { email: rig.admin });
    const reset = await until(async () => rig.log().match(/\[mail:reset_password\] \S*token=(\S+)/)?.[1]);
    expect((await owner.post("/api/auth/reset", { token: reset, password: "a brand new password" })).status).toBe(200);
    expect((await thief.get("/api/me")).status).toBe(401);
    expect((await owner.post("/api/auth/login", { email: rig.admin, password: "a brand new password" })).status).toBe(200);
    expect((await owner.get("/api/admin/overview")).status).toBe(200);
  });
  it("زائر لا يستهلك حد غيره في الاستعادة أو الدخول", async () => {
    const bad = rig.client(), good = rig.client();
    for (let i = 0; i < 12; i++) await bad.post("/api/auth/reset", { token: "x", password: PW });
    expect((await bad.post("/api/auth/reset", { token: "x", password: PW })).status).toBe(429);
    expect((await good.post("/api/auth/reset", { token: "x", password: PW })).json.error.code).toBe("token_invalid");
    const bad2 = rig.client();
    for (let i = 0; i < 12; i++) await bad2.post("/api/auth/login", { email: b.email, password: "wrong" });
    expect((await good.post("/api/auth/login", { email: b.email, password: PW })).status).toBe(200);
  });
  it("طلبات الاستعادة المتتابعة ترسل رسالة واحدة", async () => {
    const n = () => rig.log().match(/\[mail:reset_password\]/g)?.length ?? 0, before = n(), c = rig.client();
    await c.post("/api/auth/forgot", { email: b.email });
    await until(async () => n() === before + 1);
    for (let i = 0; i < 3; i++) await c.post("/api/auth/forgot", { email: b.email });
    await new Promise((r) => setTimeout(r, 500));
    expect(n()).toBe(before + 1);
  });
});

describe("استهلاك السعة", () => {
  it("الأحجام والأعداد محدودة", async () => {
    const examples = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`k${i}`, "x"]));
    expect((await b.post("/api/templates", { ...BODY, examples })).status).toBe(422);
    expect((await b.post("/api/campaigns", { ...campaign({}), audience: { type: "contacts", ids: Array(5000).fill("x".repeat(60)) } })).status).toBe(413);
    expect((await b.post("/api/campaigns", { ...campaign({}), audience: { type: "contacts", ids: Array(1500).fill("x") } })).status).toBe(422);
    expect((await fetch(`${rig.base}/webhooks/moyasar`, { method: "POST", body: "x".repeat(400_000) })).status).toBe(413);
    const { tenant } = (await b.get("/api/me")).json;
    rig.sql(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<1000) INSERT INTO groups SELECT 'cap'||i,'${tenant.id}','g'||i,'manual',1 FROM n`);
    expect((await b.post("/api/groups", { name: "زائدة" })).json.error.code).toBe("too_many");
  });
  it("نص مصنوع لإبطاء الفحص يُرفض سريعاً", async () => {
    const { id } = (await b.post("/api/templates", { ...BODY, body: "a {{" + " ".repeat(3990) })).json, t = Date.now();
    expect((await b.post(`/api/templates/${id}/submit`, { accountId })).status).toBe(422);
    expect(Date.now() - t).toBeLessThan(1000);
  });
  it("مساحة الملفات لا تتجاوزها رفعات متزامنة", async () => {
    const plan = JSON.parse(rig.sql("SELECT limits FROM plans WHERE id='early'")[0].limits);
    rig.sql(`UPDATE plans SET limits='${JSON.stringify({ ...plan, storage_mb: 10 })}' WHERE id='early'`);
    const png = new Uint8Array(4 * 1024 * 1024); png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const r = await Promise.all(Array.from({ length: 5 }, () => b.call("POST", "/api/media?name=x.png", png)));
    expect(r.filter((x) => x.status === 201).length).toBe(2);
    expect(r.filter((x) => x.json?.error?.code === "plan_storage").length).toBe(3);
    for (let i = 0; i < 3; i++) expect((await b.call("POST", "/api/media?name=x.png", png)).json.error.code).toBe("plan_storage");
    expect((await b.call("POST", "/api/media?name=x.png", new Uint8Array(4 * 1024 * 1024))).json.error.code).toBe("file_type");
    rig.sql(`UPDATE plans SET limits='${JSON.stringify(plan)}' WHERE id='early'`);
  });
  it("محاولات المساعد المدفوعة تُحسب، والعطل لا يُحسب", async () => {
    const ask = (goal: string) => a.post("/api/assistant", { goal, language: "ar", category: "MARKETING" }), used = async () => (await a.get("/api/assistant")).json.used;
    await ask("دعوة افتتاح [عطل]"); expect(await used()).toBe(0);
    await ask("دعوة افتتاح [رفض]"); await ask("دعوة افتتاح [مخالف]"); expect(await used()).toBe(2);
  });
});

describe("الحملات", () => {
  it("حقل باسم constructor ومتغير زائد لا يعطلان الإطلاق ولا مواعيد الآخرين", async () => {
    const { groupId } = await importRows(a, phones(3), { group: "مواعيد" }), audience = { type: "groups", ids: [groupId] };
    const id = await make(a, { audience, varMap: { name: { type: "field", key: "constructor", fallback: "ضيفنا" }, extra: { type: "field", key: "constructor", fallback: "" } } });
    expect((await a.post(`/api/campaigns/${id}/launch`)).json.status).toBe("running");
    await until(async () => (await a.get(`/api/campaigns/${id}`)).json.status === "completed");
  });
  it("عميل بخمس وعشرين حملة معطوبة لا يؤخر موعد عميل آخر", async () => {
    const { groupId } = await importRows(a, phones(2, 50), { group: "موعد أ" });
    const good = await make(a, { audience: { type: "groups", ids: [groupId] }, scheduledAt: Date.now() + 600_000 });
    expect((await a.post(`/api/campaigns/${good}/launch`)).json.status).toBe("scheduled");
    rig.sql(`UPDATE campaigns SET scheduled_at=${Date.now() - 1000} WHERE id='${good}'`);
    const { tenant, user } = (await b.get("/api/me")).json;
    rig.sql(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<25) INSERT INTO campaigns (id,tenant_id,name,description,audience,var_map,is_test,rate,timezone,status,scheduled_at,created_by,created_at,updated_at) SELECT 'bad'||i,'${tenant.id}','x','','broken json','{}',0,10,'Asia/Riyadh','scheduled',1,'${user.id}',1,1 FROM n`);
    await rig.cron();
    await until(async () => (await a.get(`/api/campaigns/${good}`)).json.status === "completed");
    expect(rig.sql("SELECT COUNT(*) n FROM campaigns WHERE id LIKE 'bad%' AND status='draft' AND reason='schedule_failed'")[0].n).toBeGreaterThan(0);
  });
  it("إطلاقان متزامنان لا يتجاوزان رسائل الباقة", async () => {
    const plan = JSON.parse(rig.sql("SELECT limits FROM plans WHERE id='early'")[0].limits), { groupId } = await importRows(a, phones(40, 200), { group: "حد" });
    const spent = rig.sql("SELECT COUNT(*) n FROM campaign_messages WHERE accepted_at IS NOT NULL")[0].n;
    rig.sql(`UPDATE plans SET limits='${JSON.stringify({ ...plan, messages_per_month: spent + 50 })}' WHERE id='early'`);
    const ids = await Promise.all([1, 2, 3, 4].map(() => make(a, { audience: { type: "groups", ids: [groupId] } })));
    const r = await Promise.all(ids.map((id) => a.post(`/api/campaigns/${id}/launch`)));
    expect(r.filter((x) => x.status === 200).length).toBe(1);
    expect(r.filter((x) => x.status !== 200).every((x) => x.json.error.code === "preflight_failed")).toBe(true);
    rig.sql(`UPDATE plans SET limits='${JSON.stringify(plan)}' WHERE id='early'`);
  });
});

describe("ربط واتساب", () => {
  it("ينبه قبل انتهاء الربط مرة واحدة لكل مرحلة، والتجديد يصفّره", async () => {
    const acc = async () => (await a.get("/api/whatsapp/accounts")).json[0];
    expect((await acc()).expiresAt).toBeGreaterThan(Date.now() + 50 * 86_400_000);
    rig.sql(`UPDATE wa_accounts SET token_expires_at=${Date.now() + 5 * 86_400_000} WHERE id='${accountId}'`);
    const at = `${rig.base}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${Math.floor(Date.now() / 3_600_000) * 3_600_000 + 300_000}`, n = () => rig.log().match(/\[mail:link_expiring\]/g)?.length ?? 0;
    await fetch(at); await until(async () => n() === 1); await fetch(at); expect(n()).toBe(1);
    await connect(a); expect(rig.sql(`SELECT reminded r FROM wa_accounts WHERE id='${accountId}'`)[0].r).toBe(0);
  });
  it("حساب مفصول يستطيع صاحبه ربطه من حساب آخر في المنصة", async () => {
    expect((await a.del(`/api/whatsapp/accounts/${accountId}`)).status).toBe(200);
    expect((await connect(b)).numbers[0].status).toBe("CONNECTED");
    expect((await a.get("/api/whatsapp/accounts")).json[0].status).toBe("disconnected");
    expect((await a.post("/api/whatsapp/connect", { code: "code_900100", wabaId: "900100", phoneNumberId: "700100" })).json.error.code).toBe("wa_linked_elsewhere");
  });
  it("حذف الحساب يلغي اشتراك التطبيق لدى Meta ويبقي عداد القسيمة", async () => {
    const { tenant } = (await b.get("/api/me")).json;
    rig.sql(`INSERT INTO coupons (id,code,name,kind,value,created_at) VALUES ('k1','ONE','x','percent',100,1)`);
    rig.sql(`INSERT INTO coupon_redemptions VALUES ('o1','k1','${tenant.id}',100,'used',1)`);
    expect((await b.post("/api/tenant/delete", { password: PW })).status).toBe(200);
    expect(rig.sql("SELECT gone FROM coupons WHERE id='k1'")[0].gone).toBe(1);
    expect(rig.log()).not.toContain("purge_unsubscribe");
  });
});

describe("الصفحات العامة", () => {
  it("تعرض بيانات المنشأة دون الرقم الضريبي أو إعدادات أخرى", async () => {
    const r = await rig.client().get("/api/public/site");
    expect(Object.keys(r.json)).toEqual(["seller", "supportEmail"]); expect(Object.keys(r.json.seller)).toEqual(["nameAr", "nameEn", "crNumber", "address"]);
  });
});
