import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, wait, type Client, type Rig } from "./harness";

let rig: Rig, a: Client, accountId: string, numberId: string, templateId: string;
beforeAll(async () => {
  rig = await boot(8802); a = await rig.signup("جهة أ");
  const acc = await connect(a); accountId = acc.id; numberId = acc.numbers[0].id;
  templateId = await approvedTemplate(a, accountId);
});
afterAll(() => rig?.stop());

const make = async (over: object) => (await a.post("/api/campaigns", campaign({ numberId, templateId, ...over }))).json.id as string;
const launch = async (id: string) => { const r = await a.post(`/api/campaigns/${id}/launch`); if (r.status !== 200) throw new Error(r.text); };
const show = async (id: string) => (await a.get(`/api/campaigns/${id}`)).json;
const done = (id: string, ms?: number) => until(async () => { const c = await show(id); return c.status === "completed" && c; }, ms);
const sentTo = (e164: string) => rig.sim.sent.filter((s: any) => s.to === e164);

describe("delivery", () => {
  it("handles every outcome, and never sends twice", async () => {
    // الأربعة الأخيرة تحدد سلوك المحاكي
    const special = ["0551000001", "0551000002", "0551000003", "0551000004", "0551000005"];
    const { groupId } = await importRows(a, [...phones(10), ...special], { group: "حالات" });
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    await launch(id);
    await done(id);
    const c = await until(async () => { const c = await show(id); return c.counts.unknown === 0 && c.counts.delivered === 12 && c.counts.failed === 3 && c; });
    expect(c.counts).toMatchObject({ total: 15, pending: 0, failed: 3 });
    expect(c.errors.map((e: any) => e.code).sort()).toEqual([131026, 131049, 131050]);
    expect(sentTo("966551000004")).toHaveLength(1);              // نجحت بعد إعادة المحاولة
    expect(sentTo("966551000005")).toHaveLength(1);              // انقطع الرد: لم تُرسل ثانية، وصحح Webhook حالتها
    expect((await a.get("/api/suppressions")).json).toEqual([expect.objectContaining({ phone: "966551000002", reason: "meta_opt_out" })]);
    const p = rig.sim.sent[0].payload.template;
    expect(p.components[0].parameters).toEqual([expect.objectContaining({ parameter_name: "name" }), { type: "text", parameter_name: "date", text: "الأحد" }]);
  });

  it("does not count an accepted API call as delivered", async () => {
    const { groupId } = await importRows(a, phones(1, 900), { group: "قبول" });
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    await launch(id); const c = await done(id);
    const m = (await a.get(`/api/campaigns/${id}/messages`)).json.items[0];
    if (!m.deliveredAt) expect(c.counts.delivered).toBe(0);
    await until(async () => (await show(id)).counts.delivered === 1);
  });

  it("keeps the furthest state when webhooks arrive repeated or out of order", async () => {
    const m = rig.sql("SELECT id, wamid FROM campaign_messages WHERE status='read' LIMIT 1")[0] ?? await until(async () => rig.sql("SELECT id, wamid FROM campaign_messages WHERE status='read' LIMIT 1")[0]);
    const st = (status: string) => ({ object: "whatsapp_business_account", entry: [{ id: "900100", changes: [{ field: "messages", value: { statuses: [{ id: m.wamid, status, timestamp: "1700000000", biz_opaque_callback_data: m.id }] } }] }] });
    await rig.hook(st("sent")); await rig.hook(st("delivered")); await rig.hook(st("delivered"));
    // إشعار موقّع لكن من حساب آخر لا يغيّر شيئاً
    await rig.hook({ ...st("failed"), entry: [{ ...st("failed").entry[0], id: "900200" }] });
    await wait(2500);
    expect(rig.sql(`SELECT status FROM campaign_messages WHERE id='${m.id}'`)[0].status).toBe("read");
  });
});

describe("consent and suppression", () => {
  it("excludes contacts without consent and explains why", async () => {
    const { groupId } = await importRows(a, phones(3, 1000), { consent: false, group: "بلا موافقة" });
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    const r = await a.post(`/api/campaigns/${id}/launch`);
    expect(r.json.error.code).toBe("preflight_failed");
    expect(r.json.error.detail).toMatchObject({ audience: 3, eligible: 0, noConsent: 3, canLaunch: false });
  });
  it("opt-out by reply stops future campaigns, only the contact can undo it", async () => {
    const { groupId } = await importRows(a, phones(2, 1100), { group: "انسحاب" });
    const phone = "966" + phones(1, 1100)[0]!.slice(1);
    const msg = (body: string, at: number) => rig.hook({ object: "whatsapp_business_account", entry: [{ id: "900100", changes: [{ field: "messages", value: { messages: [{ from: phone, timestamp: String(at), type: "button", button: { text: body } }] } }] }] });
    const t = Math.floor(Date.now() / 1000);
    await msg("إيقاف الرسائل", t);
    await until(async () => (await a.get("/api/suppressions")).json.some((s: any) => s.phone === phone));
    expect((await a.del(`/api/suppressions/${phone}`)).json.error.code).toBe("suppression_locked");
    await importRows(a, [phone], { group: "إعادة استيراد" }); // الاستيراد لا ينقض الإلغاء
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    expect((await a.post(`/api/campaigns/${id}/preflight`)).json).toMatchObject({ eligible: 1, suppressed: 1 });
    await msg("اشتراك", t + 5);
    await until(async () => (await a.post(`/api/campaigns/${id}/preflight`)).json.eligible === 2);
  });
});

describe("preflight", () => {
  it("blocks missing variables, unapproved templates and oversized tests", async () => {
    const { groupId } = await importRows(a, phones(12, 1200), { group: "فحص", fields: {} });
    const audience = { type: "groups", ids: [groupId] };
    const codes = async (over: object) => ((await a.post(`/api/campaigns/${await make({ audience, ...over })}/preflight`)).json.checks as any[]).filter((c) => c.level === "block").map((c) => c.code);
    expect(await codes({})).toEqual([]);
    expect(await codes({ varMap: {} })).toEqual(["var_unmapped", "var_unmapped"]);
    expect(await codes({ varMap: { name: { type: "field", key: "name", fallback: "" }, date: { type: "field", key: "الموعد", fallback: "" } } })).toEqual(["var_missing"]);
    expect(await codes({ isTest: true })).toEqual(["test_too_many"]);
    const draft = (await a.post(`/api/templates/${templateId}/duplicate`, { title: "مسودة" })).json.id;
    expect(await codes({ templateId: draft })).toContain("template_not_approved");
  });
});
