import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "./harness";

let rig: Rig, a: Client, accountId: string, numberId: string, templateId: string;
beforeAll(async () => {
  rig = await boot(8807); a = await rig.signup("جهة النمو");
  const acc = await connect(a); accountId = acc.id; numberId = acc.numbers[0].id;
  templateId = await approvedTemplate(a, accountId);
}, 90_000);
afterAll(() => rig?.stop());

const make = async (over: object) => (await a.post("/api/campaigns", campaign({ numberId, templateId, ...over }))).json.id as string;
const show = async (id: string) => (await a.get(`/api/campaigns/${id}`)).json;
const check = async (id: string) => (await a.post(`/api/campaigns/${id}/preflight`)).json;
const code = (pf: any, c: string) => pf.checks.find((x: any) => x.code === c);
const run = async (id: string) => { const r = await a.post(`/api/campaigns/${id}/launch`); if (r.status !== 200) throw new Error(r.text); return until(async () => { const c = await show(id); return c.status === "completed" && c; }); };
const ask = (goal: string, c = a) => c.post("/api/assistant", { goal, language: "ar", category: "MARKETING" });

describe("المساعد", () => {
  it("يقترح ثلاث نسخ صالحة دون أن يحفظ أو يرسل شيئاً", async () => {
    const before = (await a.get("/api/templates")).json.length;
    const r = await ask("أريد دعوة العملاء لحضور افتتاح فرع جديد");
    expect(r.status).toBe(200);
    expect(r.json.versions.map((v: any) => v.kind)).toEqual(["professional", "short", "formal"]);
    expect(Object.keys(r.json.examples).sort()).toEqual(["date", "location", "name"]);
    expect(r.json.buttons).toEqual(["سأحضر", "أعتذر"]);
    expect((await a.get("/api/templates")).json.length).toBe(before);
    expect(rig.sim.sent.length).toBe(0);
    const call = rig.ai.calls.at(-1);
    expect(call.model).toBe("claude-haiku-5-5"); expect(call.temperature).toBeUndefined(); expect(call.output_config.effort).toBe("low");
    // لا مفاتيح ولا نص العميل في السجلات أو قاعدة البيانات
    expect(JSON.stringify(rig.sql("SELECT * FROM ai_usage"))).not.toContain("افتتاح"); expect(rig.log()).not.toContain("افتتاح فرع");
  });
  it("العطل لا يُحسب على العميل، والرد المخالف والامتناع يُحسبان، وكلها تعيد سبباً مفهوماً", async () => {
    const used = async () => (await a.get("/api/assistant")).json.used, n = await used();
    expect((await ask("دعوة العملاء [عطل]")).json.error.code).toBe("ai_failed"); expect(await used()).toBe(n);
    expect((await ask("دعوة العملاء [مخالف]")).json.error.code).toBe("ai_failed");
    expect((await ask("دعوة العملاء [رفض]")).json.error.code).toBe("ai_refused");
    expect(await used()).toBe(n + 2);
    expect((await ask("قصير")).status).toBe(422);
  });
  it("لا تتجاوز الطلبات المتزامنة حد الباقة", async () => {
    const b = await rig.signup("جهة الحد");
    rig.sql("UPDATE plans SET limits=json_set(limits,'$.ai_per_month',2) WHERE id='early'");
    const r = await Promise.all([1, 2, 3, 4].map((k) => ask(`دعوة العملاء إلى اللقاء ${k}`, b)));
    expect(r.map((x) => x.status).sort()).toEqual([200, 200, 403, 403]);
    rig.sql("UPDATE plans SET limits=json_set(limits,'$.ai_per_month',30) WHERE id='early'");
  });
});

describe("الفحص", () => {
  it("يقدّر التكلفة من سعر العميل السابق، ويصرّح بمن لا سعر لبلدهم", async () => {
    const { groupId } = await importRows(a, ["0551000016", "0551000026", "+971501234567", "123"], { group: "تكلفة" });
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    let pf = await check(id);
    expect(pf.cost).toBeNull(); expect(pf.invalid).toBe(1); expect(pf.canLaunch).toBe(true);
    const p = (o: object) => ({ start: 1, end: 2, country: "SA", pricing_type: "REGULAR", pricing_category: "MARKETING", volume: 100, cost: 17, ...o });
    await rig.simctl({ pricing: { wabaId: "900100", points: [p({}), p({ volume: 100, cost: 19 }), p({ pricing_type: "FREE_ENTRY_POINT", volume: 900, cost: 0 }), p({ pricing_category: "UTILITY", cost: 4 })] } });
    rig.sql("UPDATE wa_costs SET fetched_at=0");
    pf = await check(id);
    expect(pf.cost).toEqual({ amount: 0.36, currency: "SAR", covered: 2, uncovered: 1 });
    await rig.simctl({ pricing: { wabaId: "900100", points: "error" } });
    rig.sql("UPDATE wa_costs SET fetched_at=0");
    expect((await check(id)).cost.amount).toBe(0.36); // تعذّر التحديث لا يمحو آخر سعر معروف
  });
  it("ينبّه إلى من راسلتهم قريباً ومن ليسوا على واتساب وإلى الإرسال ليلاً", async () => {
    const { groupId } = await importRows(a, ["0552000016", "0552000001"], { group: "متكرر" });
    const audience = { type: "groups", ids: [groupId] };
    await run(await make({ audience }));
    await until(async () => rig.sql("SELECT 1 FROM campaign_messages WHERE error_code=131026").length);
    const night = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const pf = await check(await make({ audience, scheduledAt: Date.parse(`${night}T20:00:00Z`) }));
    expect(code(pf, "recent").value).toBeGreaterThanOrEqual(1); expect(code(pf, "not_on_whatsapp").value).toBe(1); expect(code(pf, "quiet_hours").value).toBe(23);
    expect(code(await check(await make({ audience, scheduledAt: Date.parse(`${night}T09:00:00Z`) })), "quiet_hours")).toBeUndefined();
  });
});

describe("التفاعل والتقارير", () => {
  it("ينسب الرد إلى حملته، ويفصل طلب الإيقاف، ويحفظ المجموعة ويقارن", async () => {
    const { groupId } = await importRows(a, phones(5, 7000), { group: "تفاعل" });
    const id = await make({ audience: { type: "groups", ids: [groupId] }, name: "حملة التفاعل" });
    await run(id);
    const rows = await until(async () => { const r = (await a.get(`/api/campaigns/${id}/messages`)).json.items; return r.every((m: any) => m.deliveredAt) && r; });
    const wamid = (k: number) => rig.sql(`SELECT wamid FROM campaign_messages WHERE id='${rows[k].id}'`)[0].wamid;
    const reply = (k: number, text: string, waba = "900100", extra: object = { type: "button", button: { text, payload: text } }) => rig.hook({ object: "whatsapp_business_account", entry: [{ id: waba, changes: [{ field: "messages", value: { messages: [{ from: rows[k].phone, id: "in" + k + text, timestamp: String(Math.floor(Date.now() / 1000)), context: { id: wamid(k) }, ...extra }] } }] }] });
    await reply(0, "سأحضر"); await reply(1, "سأحضر"); await reply(2, "إيقاف الرسائل"); await reply(3, "", "900100", { type: "text", text: { body: "نص خاص لا يُحفظ" } });
    await reply(4, "سأحضر", "900200"); // حساب آخر لا يغيّر رسائلنا
    const c = await until(async () => { const c = await show(id); return c.counts.replied === 3 && c.counts.stopped === 1 && c; });
    expect(c.buttons).toEqual([{ text: "سأحضر", n: 2 }]);
    expect(JSON.stringify(rig.sql("SELECT * FROM campaign_messages"))).not.toContain("نص خاص");
    const g = await a.post(`/api/campaigns/${id}/group`, { name: "سيحضرون", status: "replied", button: "سأحضر" });
    expect(g.json.count).toBe(2); expect((await a.get("/api/groups")).json.find((x: any) => x.name === "سيحضرون").count).toBe(2);
    expect((await a.post(`/api/campaigns/${id}/group`, { name: "سيحضرون" })).json.error.code).toBe("group_exists");
    expect((await a.post(`/api/campaigns/${id}/group`, { name: "فارغة", status: "failed" })).json.error.code).toBe("group_empty");

    const test = await make({ audience: { type: "groups", ids: [groupId] }, isTest: true, name: "تجريبية" }); await run(test);
    const r = (await a.get("/api/reports?days=30")).json;
    expect(r.rows.some((x: any) => x.id === test)).toBe(false);
    expect(r.rows.find((x: any) => x.id === id)).toMatchObject({ accepted: 5, delivered: 5, replied: 3, stopped: 1, failed: 0 });
    expect(r.total.accepted).toBe(r.rows.reduce((s: number, x: any) => s + x.accepted, 0)); expect(r.previous.accepted).toBe(0);
    expect(r.errors.find((e: any) => e.code === 131026).n).toBe(1);
    expect((await a.get("/api/reports?number=none")).json.rows).toEqual([]);
    const other = await rig.signup("جهة أخرى");
    expect((await other.get("/api/reports")).json.rows).toEqual([]);
    expect((await other.post(`/api/campaigns/${id}/group`, { name: "سرقة" })).status).toBe(404);
  });
});

describe("الجدولة", () => {
  it("تعديل الموعد وإلغاء الجدولة، ولا تنطلق في الموعد القديم", async () => {
    const { groupId } = await importRows(a, phones(3, 8000), { group: "موعد" });
    const at = Date.now() + 3_600_000, audience = { type: "groups", ids: [groupId] };
    const id = await make({ audience, scheduledAt: at });
    expect((await a.post(`/api/campaigns/${id}/launch`)).json.status).toBe("scheduled");
    expect((await a.post(`/api/campaigns/${id}/reschedule`, { scheduledAt: Date.now() - 1, timezone: "Asia/Riyadh" })).status).toBe(422);
    expect((await a.post(`/api/campaigns/${id}/reschedule`, { scheduledAt: at, timezone: "Mars/Base" })).status).toBe(422);
    expect((await a.post(`/api/campaigns/${id}/reschedule`, { scheduledAt: at + 1000, timezone: "Asia/Dubai" })).status).toBe(200);
    expect(await show(id)).toMatchObject({ status: "scheduled", scheduledAt: at + 1000, timezone: "Asia/Dubai" });
    expect(code(await check(await make({ audience, scheduledAt: at })), "schedule_overlap").extra).toBe("حملة");
    expect((await a.post(`/api/campaigns/${id}/unschedule`)).status).toBe(200);
    rig.sql(`UPDATE campaigns SET scheduled_at=1 WHERE id='${id}'`);
    await rig.cron();
    expect((await show(id)).status).toBe("draft"); expect((await show(id)).total).toBe(0);
    expect((await a.post(`/api/campaigns/${id}/unschedule`)).json.error.code).toBe("campaign_state");
  });
});

describe("عدة أرقام", () => {
  it("تسمية الرقم وسعة مشتركة بين حسابات المحفظة نفسها", async () => {
    await a.post("/api/whatsapp/connect", { code: "code_900200", wabaId: "900200", phoneNumberId: "700200", businessId: "800100" });
    const u = (await a.get("/api/whatsapp/usage")).json;
    expect(u.length).toBe(2); expect(u.map((x: any) => x.sharedWith)).toEqual([1, 1]);
    expect(u[0].used).toBe(u[1].used); expect(u[0].used).toBeGreaterThan(0);
    expect(u.find((x: any) => x.id === numberId).accepted).toBeGreaterThan(0); expect(u.find((x: any) => x.id !== numberId).accepted).toBe(0);
    expect((await a.call("PATCH", `/api/whatsapp/numbers/${numberId}`, { label: "فرع الرياض" })).status).toBe(200);
    expect((await a.get("/api/whatsapp/accounts")).json.flatMap((x: any) => x.numbers).find((x: any) => x.id === numberId).label).toBe("فرع الرياض");
    const b = await rig.signup("متطفل");
    expect((await b.call("PATCH", `/api/whatsapp/numbers/${numberId}`, { label: "x" })).status).toBe(404);
  });
  it("حذف الحساب يمسح جداول المرحلة الثالثة أيضاً", async () => {
    expect(rig.sql("SELECT COUNT(*) n FROM wa_costs")[0].n).toBeGreaterThan(0);
    expect((await a.post("/api/tenant/delete", { password: "correct horse battery" })).status).toBe(200);
    expect(rig.sql("SELECT (SELECT COUNT(*) FROM wa_costs) + (SELECT COUNT(*) FROM campaign_messages) n")[0].n).toBe(0);
  });
});
