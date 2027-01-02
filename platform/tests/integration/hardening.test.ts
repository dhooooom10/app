import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { totpAt } from "../../worker/lib/totp";
import { ipKey } from "../../worker/lib/util";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "./harness";

// فحص يناير 2027: لكل ثغرة عولجت اختبار يعيد محاولتها
let rig: Rig, a: Client, b: Client, coded: Client, blank: Client, full: Client;
const PW = "correct horse battery", NEW = "another long password", DAY = 86_400_000, today = () => Math.floor(Date.now() / DAY);
const tid = async (c: Client) => (await c.get("/api/me")).json.tenant.id as string;
const links = () => [...rig.log().matchAll(/\[mail:reset_password\] \S*token=(\S+)/g)].map((m) => m[1]!);
const forgot = async (email: string) => { const n = links().length; await rig.client().post("/api/auth/forgot", { email }); return until(async () => links()[n], 5000).catch(() => null); };
/** كأن دقيقتين مضتا منذ آخر رابط. */
const later = () => rig.sql("UPDATE auth_tokens SET expires_at=expires_at-180000 WHERE purpose='reset_password'");
beforeAll(async () => { rig = await boot(8910, { dailyWrites: "50000" }); a = await rig.signup("الأول"); b = await rig.signup("الثاني"); coded = await rig.signup("رموز"); blank = await rig.signup("جديد"); full = await rig.signup("أرقام"); }, 90_000);
afterAll(() => rig?.stop());

it("شبكة IPv6 واحدة مفتاح واحد مهما اختُصر العنوان", () => {
  expect(new Set(["2001:db8::a:b:c:d", "2001:db8::1", "2001:0db8:0:0:ffff::", "2001:DB8:0:0:1:2:3:4"].map(ipKey)).size).toBe(1);
  expect(ipKey("2001:db8:0:1::1")).not.toBe(ipKey("2001:db8::1")); expect(ipKey("10.0.0.1")).toBe("10.0.0.1");
});

describe("السعة اليومية المشتركة", () => {
  it("عميل استهلك نصيبه يتوقف وحده، ويبقى له إيقاف حملاته وأمور حسابه", async () => {
    const list = phones(20), { groupId } = await importRows(a, list, { group: "أ" });
    const t = await tid(a), n = () => rig.sql(`SELECT n FROM daily_use WHERE scope='w:${t}'`)[0].n as number, before = n();
    await importRows(a, list, { group: "أ2" });
    expect(n() - before).toBeLessThan(20 * 8); // تحديث الموجود أرخص من إضافة جديد
    rig.sql(`UPDATE daily_use SET n=42499 WHERE scope='w:${t}'`);
    for (const r of [await a.post("/api/contacts/group", { ids: ["x"], groupId, action: "add" }), await a.post("/api/imports/check", { phones: ["966500000000"], total: 1 })]) expect([r.status, r.json.error.code]).toEqual([429, "tenant_daily"]);
    expect((await a.post("/api/campaigns", campaign({}))).status).toBe(201); // ومن استورد حتى الحد يُعدّ حملته
    rig.sql(`UPDATE daily_use SET n=9999 WHERE scope='w:q:${t}'`);
    for (const r of [await a.post("/api/groups", { name: "جديدة" }), await a.post("/api/suppressions", { phone: list[0] }), await a.call("PATCH", "/api/me", { locale: "ar" })]) expect([r.status, r.json.error.code]).toEqual([429, "tenant_daily"]);
    expect((await a.post("/api/campaigns/none/pause")).json.error.code).not.toBe("tenant_daily");
    expect((await a.get("/api/contacts")).status).toBe(200);
    rig.sql(`UPDATE daily_use SET n=0 WHERE scope LIKE 'w:%${t}'`);
    rig.sql(`UPDATE daily_use SET n=42500 WHERE scope='w:${t}'`);
    expect((await importRows(b, phones(5, 300), { group: "ب" })).created).toBe(5);
    rig.sql(`UPDATE daily_use SET n=0 WHERE scope='w:${t}'`);
  });
  it("ملف من 5,000 جهة يتسع له يوم واحد", async () => {
    expect((await b.post("/api/imports/check", { phones: ["966500000000"], total: 5000 })).status).toBe(200);
  });
  it("طلبات متزامنة لا تتجاوز النصيب", async () => {
    const t = await tid(a); rig.sql(`UPDATE daily_use SET n=9980 WHERE scope='w:q:${t}'`);
    const r = await Promise.all(Array.from({ length: 12 }, (_, k) => a.post("/api/groups", { name: `معاً ${k}` })));
    expect(r.filter((x) => x.status === 201)).toHaveLength(5); // 20 ÷ 4
    rig.sql(`UPDATE daily_use SET n=0 WHERE scope='w:q:${t}'`);
  });
  it("حملة قديمة تُستأنف من سعة اليوم", async () => {
    const acc = await connect(a), tpl = await approvedTemplate(a, acc.id), { groupId } = await importRows(a, phones(3, 600), { group: "قديمة" });
    const id = (await a.post("/api/campaigns", campaign({ numberId: acc.numbers[0].id, templateId: tpl, audience: { type: "groups", ids: [groupId] } }))).json.id;
    await a.post(`/api/campaigns/${id}/launch`); await until(async () => (await a.get(`/api/campaigns/${id}`)).json.status === "completed");
    rig.sql(`UPDATE campaigns SET status='paused', finished_at=NULL, started_at=started_at-${2 * DAY} WHERE id='${id}'`);
    rig.sql(`UPDATE campaign_messages SET status='pending', wamid=NULL, accepted_at=NULL, sent_at=NULL, delivered_at=NULL, read_at=NULL WHERE campaign_id='${id}'`);
    rig.sql(`INSERT INTO daily_use VALUES (${today()},'w:other',49980)`);
    expect((await a.post(`/api/campaigns/${id}/resume`)).json.error.code).toBe("platform_daily");
    rig.sql("DELETE FROM daily_use WHERE scope='w:other'");
    expect((await a.post(`/api/campaigns/${id}/resume`)).status).toBe(200);
    expect(rig.sql(`SELECT n FROM daily_use WHERE scope='w:r:${id}'`)[0].n).toBe(60);
  });
});

describe("ملكية البريد وكلمة المرور", () => {
  const register = async (email: string) => { const c = rig.client(); expect((await c.post("/api/auth/register", { name: "مستخدم", org: "جهة", email, password: PW, kind: "company", locale: "ar" })).status).toBe(201); return c; };
  it("من سجّل ببريد غيره لا يستطيع قفل صاحبه بالتحقق بخطوتين", async () => {
    const email = "victim@example.test", thief = await register(email);
    expect((await thief.post("/api/auth/2fa/setup", { password: PW })).json.error.code).toBe("email_unverified");
    rig.sql(`UPDATE users SET totp_on=1, totp_secret='x' WHERE email='${email}'`); // حساب قُفل قبل هذا الإصلاح
    expect((await rig.client().post("/api/auth/reset", { token: await forgot(email), password: NEW })).status).toBe(200);
    expect((await thief.get("/api/me")).status).toBe(401);
    const mine = rig.client(); expect((await mine.post("/api/auth/login", { email, password: NEW })).status).toBe(200);
    expect((await mine.get("/api/me")).json.user).toMatchObject({ emailVerified: true, twoFactor: false });
  });
  it("طلب استعادة جديد لا يبطل السابق، وخمس رسائل في اليوم على الأكثر", async () => {
    const first = await forgot(b.email); later();
    for (let k = 0; k < 4; k++) { expect(await forgot(b.email)).toBeTruthy(); later(); }
    const n = links().length; await rig.client().post("/api/auth/forgot", { email: b.email }); await new Promise((r) => setTimeout(r, 1500)); expect(links()).toHaveLength(n);
    expect((await rig.client().post("/api/auth/reset", { token: first, password: PW })).status).toBe(200);
    expect((await rig.client().post("/api/auth/reset", { token: links().at(-1), password: NEW })).json.error.code).toBe("token_invalid");
  });
  it("تغيير كلمة المرور يبطل روابط الاستعادة السابقة", async () => {
    const token = await forgot(a.email);
    expect((await a.call("POST", "/api/me/password", { current: PW, password: NEW, email: a.email })).status).toBe(200);
    expect((await rig.client().post("/api/auth/reset", { token, password: PW })).json.error.code).toBe("token_invalid");
  });
  it("عشر محاولات خاطئة للرمز توقف المحاولة وتنبه صاحب الحساب، والرمز الصحيح يصفّر العداد", async () => {
    const c = coded, secret = (await c.post("/api/auth/2fa/setup", { password: PW })).json.secret, now = (d = 0) => totpAt(secret, Math.floor(Date.now() / 30_000) + d);
    expect((await c.post("/api/auth/2fa/enable", { code: now(-1) })).status).toBe(200);
    const login = (code: string) => rig.client().post("/api/auth/login", { email: c.email, password: PW, code }), row = () => rig.sql(`SELECT code_fails f, code_wait w FROM users WHERE email='${c.email}'`)[0];
    rig.sql(`UPDATE users SET code_fails=9 WHERE email='${c.email}'`);
    expect((await login("000000")).json.error.code).toBe("code_wrong");
    expect(row().w).toBeGreaterThan(Date.now() + 30_000);
    expect((await login(now(1))).json.error.code).toBe("code_wait"); // ولا الصحيح أثناء الانتظار
    await until(async () => rig.log().includes("[mail:guessing]"));
    expect((await c.get("/api/audit")).json.map((x: any) => x.action)).toContain("auth.2fa_guessing");
    rig.sql(`UPDATE users SET code_wait=0 WHERE email='${c.email}'`);
    expect((await login(now(1))).status).toBe(200);
    expect(row()).toEqual({ f: 0, w: 0 });
  });
});

describe("لوحة البيانات", () => {
  it("حساب جديد: أصفار كاملة", async () => {
    const d = (await blank.get("/api/dashboard?days=7")).json;
    expect(d).toMatchObject({ sent: 0, delivered: 0, read: 0, replied: 0, failed: 0, attempted: 0, campaigns: 0, errors: [], audience: { ready: 0, none: 0, blocked: 0 } });
    expect(d.series).toHaveLength(7); expect(d.reads.flat()).toEqual(Array(56).fill(0));
  });
  it("تجمع بيانات العميل وحده، والقراءة في يومها وساعتها بتوقيته", async () => {
    const c = full, t = await tid(c), at = (today() - 1) * DAY + 15 * 3_600_000; // أمس 6 مساءً بتوقيت الرياض
    await importRows(c, phones(2, 900), { group: "و" }); await importRows(c, phones(3, 950), { group: "دون", consent: false }); await c.post("/api/suppressions", { phone: phones(1, 900)[0] });
    const cams = new Map([[t, (await c.post("/api/campaigns", campaign({}))).json.id], [await tid(blank), (await blank.post("/api/campaigns", campaign({}))).json.id]]);
    const msg = (id: string, tenant: string, status: string, v: string) => rig.sql(`INSERT INTO campaign_messages(id,tenant_id,campaign_id,account_id,phone,status,accepted_at,delivered_at,read_at,failed_at,error_code,replied_at) VALUES ('${id}','${tenant}','${cams.get(tenant)}','c','${id}','${status}',${v})`);
    msg("r1", t, "read", `${at},${at},${at},NULL,NULL,${at}`); msg("d1", t, "delivered", `${at},${at},NULL,NULL,NULL,NULL`);
    msg("f1", t, "failed", `NULL,NULL,NULL,${at},131026,NULL`); msg("f2", t, "failed", `${at},NULL,NULL,${at},131026,NULL`);
    msg("z1", await tid(blank), "read", `${at},${at},${at},NULL,NULL,NULL`);
    const d = (await c.get("/api/dashboard?days=7")).json;
    expect(d).toMatchObject({ sent: 3, delivered: 2, read: 1, replied: 1, failed: 2, attempted: 4, errors: [{ code: 131026, n: 2 }], audience: { ready: 1, none: 3, blocked: 1 } });
    expect(d.reads[new Date(at).getUTCDay()][6]).toBe(1); expect(d.reads.flat().reduce((x: number, y: number) => x + y)).toBe(1);
    expect(d.series.at(-2)).toMatchObject({ sent: 3, delivered: 2, read: 1 });
  });
});
