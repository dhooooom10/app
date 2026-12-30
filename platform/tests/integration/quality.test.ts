import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "./harness";

// حالات أفسدت النتائج أو أوقفت الحملات في فحص جودة البيانات
let rig: Rig, a: Client, numberId: string, templateId: string;
beforeAll(async () => {
  rig = await boot(8811); a = await rig.signup("جهة الجودة");
  const acc = await connect(a); numberId = acc.numbers[0].id;
  templateId = await approvedTemplate(a, acc.id, { body: "مرحباً {{name}}، ملاحظتك المسجلة لدينا: {{note}} وشكراً لك.", examples: { name: "سارة", note: "لا شيء" } });
}, 90_000);
afterAll(() => rig?.stop());
const DAY = 86_400_000;
const varMap = { name: { type: "field", key: "name", fallback: "ضيفنا" }, note: { type: "field", key: "ملاحظة", fallback: "لا شيء" } };
const make = async (over: object) => (await a.post("/api/campaigns", { ...campaign({ numberId, templateId }), varMap, ...over })).json.id as string;
const show = async (id: string) => (await a.get(`/api/campaigns/${id}`)).json;
const find = async (q: string) => (await a.get(`/api/contacts?q=${encodeURIComponent(q)}`)).json.items;

describe("الإرسال", () => {
  it("قيمة طويلة أو معيبة عند مستلم لا توقف الحملة، والفحص ينبه للطويلة", async () => {
    const { groupId } = await importRows(a, phones(12), { group: "طول" });
    const list = (await a.get(`/api/contacts?group=${groupId}`)).json.items;
    const note = (c: any, x: string) => a.put(`/api/contacts/${c.id}`, { name: c.name, email: "", org: "", fields: { "ملاحظة": x }, consent: { source: "نموذج", at: Date.now() - 1000 }, groupIds: [groupId] });
    await note(list[0], "ن".repeat(990)); await note(list[1], "[معيب]");
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    const pf = (await a.post(`/api/campaigns/${id}/preflight`)).json;
    expect(pf.checks.find((c: any) => c.code === "too_long")).toMatchObject({ level: "warn", value: 1 });
    // نصل أولاً إلى مستلمين آخرين، ثم يأتي صاحب القيمة المعيبة
    await a.post(`/api/campaigns/${id}/launch`);
    const c = await until(async () => { const c = await show(id); if (c.status === "paused") { await a.post(`/api/campaigns/${id}/resume`); return false; } return c.status === "completed" && c; });
    expect(c.counts).toMatchObject({ accepted: 10, failed: 2, attempted: 12 });
    expect(c.errors.map((e: any) => e.code).sort()).toEqual([131009, 132005]);
  });
  it("إلغاء الموافقة يمنع رسالة تنتظر الإرسال، ولا يعيدها الحذف ثم الاستيراد", async () => {
    const ph = phones(30, 100), { groupId } = await importRows(a, ph, { group: "إلغاء" });
    const id = await make({ audience: { type: "groups", ids: [groupId] }, rate: 1 });
    await a.post(`/api/campaigns/${id}/launch`); await a.post(`/api/campaigns/${id}/pause`);
    const [{ contact_id }] = rig.sql(`SELECT contact_id FROM campaign_messages WHERE campaign_id='${id}' AND status='pending' LIMIT 1`);
    const [k] = rig.sql(`SELECT phone FROM contacts WHERE id='${contact_id}'`);
    await a.put(`/api/contacts/${contact_id}`, { name: "x", email: "", org: "", fields: {}, consent: null, groupIds: [groupId] });
    rig.sql(`UPDATE campaigns SET rate=25 WHERE id='${id}'`);
    await a.post(`/api/campaigns/${id}/resume`);
    const c = await until(async () => { const c = await show(id); return c.status === "completed" && c; });
    expect(c.counts.skipped).toBe(1); expect(rig.sim.sent.some((s: any) => s.to === k.phone && s.at > c.startedAt)).toBe(false);
    await a.post("/api/contacts/delete", { ids: [contact_id] });
    await importRows(a, [k.phone], { group: "عودة" });
    const again = (await find(k.phone))[0]; expect(again).toMatchObject({ consent: "granted", suppressed: true });
    // موافقة جديدة يسجلها المشغل صراحةً ترفع المنع
    await a.put(`/api/contacts/${again.id}`, { name: "x", email: "", org: "", fields: {}, consent: { source: "نموذج جديد", at: Date.now() - 1000 }, groupIds: [] });
    expect((await find(k.phone))[0].suppressed).toBe(false);
  });
});

describe("البيانات", () => {
  it("البحث يبقى صحيحاً بعد تحديث جزئي", async () => {
    const phone = "0559998881", base = { phone, consent: null };
    await a.post("/api/contacts", { ...base, name: "سارة", org: "وزارة الصحة" }); await a.post("/api/contacts", { ...base, name: "نورة" });
    expect((await find("الصحة")).map((x: any) => x.name)).toEqual(["نورة"]); expect((await find("سارة")).length).toBe(0);
  });
  it("فحص السعة قبل الحفظ، وعدد المستبعد يصل إلى مراجعة الحملة", async () => {
    const r = (await a.post("/api/imports/check", { phones: ["966559998881", "966559998882"] })).json;
    expect(r.fresh).toBe(1); expect(r.room).toBeGreaterThan(0);
    const imp = (await a.post("/api/imports", { fileName: "x.xlsx", consent: { source: "نموذج", at: Date.now() - 1000 }, excluded: 7 })).json;
    await a.post(`/api/imports/${imp.id}/rows`, { rows: [{ phone: "0559998883" }] });
    expect((await a.post(`/api/campaigns/${await make({ audience: { type: "groups", ids: [imp.groupId] } })}/preflight`)).json.invalid).toBe(7);
  });
  it("حصة هذا الشهر لا تمنع جدولة الشهر القادم", async () => {
    const plan = JSON.parse(rig.sql("SELECT limits FROM plans WHERE id='early'")[0].limits), { groupId } = await importRows(a, phones(8, 300), { group: "القادم" });
    rig.sql(`UPDATE plans SET limits='${JSON.stringify({ ...plan, messages_per_month: 10 })}' WHERE id='early'`);
    const code = async (scheduledAt: number | null) => (await a.post(`/api/campaigns/${await make({ audience: { type: "groups", ids: [groupId] }, scheduledAt })}/preflight`)).json.checks.map((c: any) => c.code);
    expect(await code(null)).toContain("plan_messages"); expect(await code(Date.now() + 40 * DAY)).not.toContain("plan_messages");
    rig.sql(`UPDATE plans SET limits='${JSON.stringify(plan)}' WHERE id='early'`);
  });
});

describe("الأعمال الدورية", () => {
  it("حملة مجدولة لم تجتز الفحص يصل خبرها منشئها", async () => {
    const { groupId } = await importRows(a, phones(2, 400), { group: "تنبيه" });
    const id = await make({ audience: { type: "groups", ids: [groupId] }, scheduledAt: Date.now() + 600_000 });
    await a.post(`/api/campaigns/${id}/launch`);
    rig.sql(`UPDATE campaigns SET scheduled_at=1, template_id=NULL WHERE id='${id}'`); await rig.cron();
    await until(async () => rig.log().includes("[mail:campaign_not_launched]"));
    expect(await show(id)).toMatchObject({ status: "draft", reason: "preflight_failed" });
  });
  it("الاحتفاظ: تُجمد النتائج وتُمحى الهويات وتُلغى المتوقفة منذ عام", async () => {
    const [done, paused] = rig.sql("SELECT id FROM campaigns WHERE status='completed' ORDER BY created_at LIMIT 2").map((r) => r.id), before = (await show(done)).counts, old = Date.now() - 400 * DAY;
    rig.sql(`UPDATE campaigns SET finished_at=${old} WHERE id='${done}'`);
    rig.sql(`UPDATE campaigns SET status='paused', finished_at=NULL, started_at=${old}, resumed_at=${old} WHERE id='${paused}'`);
    rig.sql(`UPDATE campaign_messages SET status='pending' WHERE id=(SELECT id FROM campaign_messages WHERE campaign_id='${paused}' LIMIT 1)`);
    await fetch(`${rig.base}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${Math.floor(Date.now() / DAY) * DAY}`);
    await until(async () => rig.sql(`SELECT counts FROM campaigns WHERE id='${paused}'`)[0].counts);
    expect((await a.get("/api/campaigns")).json.find((c: any) => c.id === done).counts).toEqual(before); expect((await show(done)).counts).toEqual(before);
    expect((await show(paused)).status).toBe("cancelled");
    expect(rig.sql(`SELECT COUNT(*) n FROM campaign_messages WHERE campaign_id IN ('${done}','${paused}') AND (phone NOT LIKE 'x:%' OR status='pending')`)[0].n).toBe(0);
  });
});
