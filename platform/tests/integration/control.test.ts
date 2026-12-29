import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, wait, type Client, type Rig } from "./harness";

let rig: Rig, a: Client, accountId: string, numberId: string, templateId: string;
beforeAll(async () => {
  rig = await boot(8804); a = await rig.signup("جهة أ");
  const acc = await connect(a); accountId = acc.id; numberId = acc.numbers[0].id;
  templateId = await approvedTemplate(a, accountId);
});
afterAll(() => rig?.stop());

const make = async (over: object) => (await a.post("/api/campaigns", campaign({ numberId, templateId, ...over }))).json.id as string;
const launch = async (id: string) => { const r = await a.post(`/api/campaigns/${id}/launch`); if (r.status !== 200) throw new Error(r.text); };
const show = async (id: string) => (await a.get(`/api/campaigns/${id}`)).json;
const done = (id: string, ms?: number) => until(async () => { const c = await show(id); return c.status === "completed" && c; }, ms);
const sentTo = (e164: string) => rig.sim.sent.filter((s: any) => s.to === e164);

describe("control", () => {
  it("pauses, resumes without loss or duplicates, and queues a second campaign on the same number", async () => {
    const list = phones(80, 2000);
    const { groupId } = await importRows(a, list, { group: "إيقاف" });
    const id = await make({ audience: { type: "groups", ids: [groupId] }, rate: 10 });
    const other = await make({ audience: { type: "groups", ids: [groupId] }, name: "الثانية" });
    await launch(id);
    await wait(50); await launch(other);
    await until(async () => (await show(id)).counts.accepted >= 10);
    expect((await show(other)).counts.accepted).toBe(0);
    expect((await a.post(`/api/campaigns/${id}/pause`)).status).toBe(200);
    await wait(1200);
    const frozen = (await show(id)).counts.accepted;
    expect(frozen).toBeLessThan(80);
    await wait(1500);
    expect((await show(id)).counts.accepted).toBe(frozen);
    await until(async () => (await show(other)).counts.accepted > 0); // الدور ينتقل للتالية
    await a.post(`/api/campaigns/${other}/cancel`);
    const oc = (await show(other)).counts;
    await a.post(`/api/campaigns/${id}/resume`);
    const c = await done(id);
    expect(c.counts.accepted).toBe(80);
    const mine = rig.sim.sent.filter((s: any) => list.some((p) => s.to === "966" + p.slice(1)));
    await wait(1200);
    expect(mine.length).toBe(80 + (await show(other)).counts.accepted);
    expect(oc.cancelled).toBeGreaterThan(0);
  });

  it("pauses the campaign on account-level errors and keeps the queue intact", async () => {
    const { groupId } = await importRows(a, phones(30, 3000), { group: "تقييد" });
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    await rig.simctl({ failNext: { code: 131048, count: 1 } });
    await launch(id);
    const c = await until(async () => { const c = await show(id); return c.status === "paused" && c; });
    expect(c.reason).toBe("meta:131048");
    expect(c.counts.failed).toBe(0);
    await a.post(`/api/campaigns/${id}/resume`);
    expect((await done(id)).counts.accepted).toBe(30);
  });

  it("stops by itself when failures pile up", async () => {
    const bad = Array.from({ length: 70 }, (_, i) => "055" + String(200 + i) + "0001");
    const { groupId } = await importRows(a, bad, { group: "رديئة" });
    await importRows(a, phones(150, 3500), { group: "x" });
    const id = await make({ audience: { type: "groups", ids: [groupId] }, rate: 20 });
    await launch(id);
    const c = await until(async () => { const c = await show(id); return ["paused", "completed"].includes(c.status) && c; });
    expect([c.status, c.reason]).toEqual(["paused", "failure_rate"]);
    expect(c.counts.accepted).toBeLessThan(70);
    await a.post(`/api/campaigns/${id}/cancel`);
  });

  it("waits when the 24h limit is used up, continues when Meta raises it", async () => {
    await rig.simctl({ phone: { id: "700100", set: { whatsapp_business_manager_messaging_limit: "TIER_250" } } });
    const { groupId } = await importRows(a, phones(200, 4000), { group: "حد" });
    const id = await make({ audience: { type: "groups", ids: [groupId] } });
    const pf = (await a.post(`/api/campaigns/${id}/preflight`)).json;
    expect(pf.limit).toBe(250);
    expect(pf.checks.map((c: any) => c.code)).toContain("limit_exceeded");
    await launch(id);
    const c = await until(async () => { const c = await show(id); return c.reason === "waiting_limit" && c; });
    expect(c.status).toBe("running");
    const used = rig.sql("SELECT COUNT(DISTINCT phone) n FROM campaign_messages WHERE accepted_at IS NOT NULL")[0].n;
    expect(used).toBeLessThanOrEqual(250);
    await rig.simctl({ phone: { id: "700100", set: { whatsapp_business_manager_messaging_limit: "TIER_10K" } } });
    await a.post(`/api/campaigns/${id}/pause`); await a.post(`/api/campaigns/${id}/resume`);
    expect((await done(id)).counts.accepted).toBe(200);
  });

  it("launches scheduled campaigns once, with fresh checks", async () => {
    const { groupId } = await importRows(a, phones(5, 5000), { group: "جدولة" });
    const id = await make({ audience: { type: "groups", ids: [groupId] }, scheduledAt: Date.now() + 3600_000 });
    await launch(id);
    expect((await show(id)).status).toBe("scheduled");
    await rig.cron();
    expect((await show(id)).status).toBe("scheduled");
    rig.sql(`UPDATE campaigns SET scheduled_at=1 WHERE id='${id}'`);
    await Promise.all([rig.cron(), rig.cron()]);
    expect((await done(id)).counts).toMatchObject({ total: 5, accepted: 5 });
  });
});
