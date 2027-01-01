import { afterAll, beforeAll, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, type Rig } from "./harness";

let rig: Rig;
beforeAll(async () => { rig = await boot(8803, { paid: true }); });
afterAll(() => rig?.stop());

it("imports 5,000 recipients and builds their queue; throughput matches the chosen rate", async () => {
  const a = await rig.signup("كبيرة");
  const acc = await connect(a);
  const templateId = await approvedTemplate(a, acc.id);
  let t = Date.now();
  const r = await importRows(a, phones(5000), { group: "كبيرة" });
  console.log("import 5000:", Date.now() - t, "ms");
  expect(r).toMatchObject({ created: 5000, invalid: 0 });
  const id = (await a.post("/api/campaigns", campaign({ numberId: acc.numbers[0].id, templateId, audience: { type: "all" }, rate: 25 }))).json.id;
  t = Date.now();
  expect((await a.post(`/api/campaigns/${id}/launch`)).status).toBe(200);
  console.log("launch:", Date.now() - t, "ms");
  t = Date.now();
  await until(async () => (await a.get(`/api/campaigns/${id}`)).json.counts.accepted >= 500, 35_000);
  const s = (Date.now() - t) / 1000;
  console.log("500 accepted in", s, "s");
  const c = (await a.get(`/api/campaigns/${id}`)).json;
  expect(c.total).toBe(5000);
  expect(c.counts.accepted / s).toBeLessThanOrEqual(30);
  await a.post(`/api/campaigns/${id}/cancel`);
  expect(new Set(rig.sim.sent.map((x: any) => x.to)).size).toBe(rig.sim.sent.length);
}, 60_000);
