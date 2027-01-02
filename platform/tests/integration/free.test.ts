import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, passKey, phones, until, type Client, type Rig } from "./harness";

// سلوك المنصة على خطة Cloudflare المجانية، وهي الافتراضية
let rig: Rig, a: Client, acc: any, tpl: string;
beforeAll(async () => { rig = await boot(8813, { dailyWrites: /"DAILY_WRITES": "(\d+)"/.exec(readFileSync("wrangler.jsonc", "utf8"))![1] }); a = await rig.signup("المجانية"); acc = await connect(a); tpl = await approvedTemplate(a, acc.id); }, 90_000);
afterAll(() => rig?.stop());
const make = async (groupId: string, over: object = {}) => (await a.post("/api/campaigns", campaign({ numberId: acc.numbers[0].id, templateId: tpl, audience: { type: "groups", ids: [groupId] }, ...over }))).json.id as string;
const status = (id: string, s: string, at = Math.floor(Date.now() / 1000)) => ({ object: "whatsapp_business_account", entry: [{ id: "900100", changes: [{ field: "messages", value: { statuses: [{ id, status: s, timestamp: String(at), recipient_id: "9665" }] } }] }] });

it("كلمة مرور خام لا تُقبل في أي موضع يحفظها", async () => {
  const raw = (p: string, d: object) => fetch(rig.base + p, { method: "POST", headers: { origin: rig.base, "content-type": "application/json", "cf-connecting-ip": "10.9.9.9" }, body: JSON.stringify(d) });
  const r = await raw("/api/auth/register", { name: "خام", org: "خام", email: "raw@example.test", password: "correct horse battery", kind: "company", locale: "ar" });
  expect(r.status).toBe(422);
  expect((await raw("/api/auth/login", { email: a.email, password: "correct horse battery" })).status).toBe(401);
  expect((await raw("/api/auth/login", { email: a.email, password: passKey(a.email.toUpperCase(), "correct horse battery") })).status).toBe(200);
  expect(rig.sql(`SELECT password_hash h FROM users WHERE email='${a.email}'`)[0].h).toMatch(/^k1\$/);
});

it("الإشعارات تُعالج فور وصولها دون الطابور، بأي ترتيب", async () => {
  const g = (await importRows(a, phones(3), { group: "ثلاثة" })).groupId, id = await make(g);
  expect((await a.post(`/api/campaigns/${id}/launch`)).status).toBe(200);
  await until(async () => (await a.get(`/api/campaigns/${id}`)).json.counts.read >= 1);
  const m = rig.sql(`SELECT id, wamid, accepted_at FROM campaign_messages WHERE campaign_id='${id}' LIMIT 1`)[0];
  rig.sql(`UPDATE campaign_messages SET status='accepted', sent_at=NULL, delivered_at=NULL, read_at=NULL WHERE id='${m.id}'`);
  for (const s of ["read", "sent", "delivered"]) expect((await rig.hook(status(m.wamid, s))).status).toBe(200);
  // لا انتظار: الرد يعني أن الأثر محفوظ
  const now = rig.sql(`SELECT status, wamid, accepted_at, sent_at, delivered_at, read_at FROM campaign_messages WHERE id='${m.id}'`)[0];
  expect(now).toMatchObject({ status: "read", wamid: m.wamid, accepted_at: m.accepted_at });
  expect(now.sent_at && now.delivered_at && now.read_at).toBeTruthy();
});

it("إشعار يسبق حفظ المعرّف يكمل البيانات الناقصة", async () => {
  const m = rig.sql("SELECT id, wamid FROM campaign_messages WHERE wamid IS NOT NULL LIMIT 1")[0];
  rig.sql(`UPDATE campaign_messages SET status='unknown', wamid=NULL, accepted_at=NULL, sent_at=NULL, delivered_at=NULL, read_at=NULL WHERE id='${m.id}'`);
  const p: any = status(m.wamid, "delivered", 1_800_000_000); p.entry[0].changes[0].value.statuses[0].biz_opaque_callback_data = m.id;
  await rig.hook(p);
  expect(rig.sql(`SELECT status, wamid, accepted_at FROM campaign_messages WHERE id='${m.id}'`)[0]).toEqual({ status: "delivered", wamid: m.wamid, accepted_at: 1_800_000_000_000 });
});

it("دفعة كبيرة من الإشعارات تكتمل", async () => {
  const ids = rig.sql("SELECT wamid w FROM campaign_messages WHERE wamid IS NOT NULL").map((x) => x.w);
  rig.sql("UPDATE campaign_messages SET read_at=NULL, status='delivered'");
  const p: any = status("none", "read"); p.entry[0].changes[0].value.statuses = Array.from({ length: 400 }, (_, i) => ({ id: ids[i] ?? `none${i}`, status: "read", timestamp: "1800000000" }));
  expect((await rig.hook(p)).status).toBe(200);
  await until(async () => rig.sql("SELECT COUNT(*) n FROM campaign_messages WHERE status='read'")[0].n >= ids.length);
});

it("ملف الترويسة يصل إلى Meta كما رُفع، عند الاعتماد وعند الإرسال", async () => {
  const video = new Uint8Array(3_000_001).map((_, i) => (i * 31) % 251); video.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70]);
  const up = await a.post("/api/media?name=" + encodeURIComponent('دعوة "الحفل".mp4'), video);
  expect(up.json).toMatchObject({ kind: "VIDEO", size: video.length });
  const back = await fetch(`${rig.base}/api/media/${up.json.id}`, { headers: { cookie: a.cookie() } });
  expect(Buffer.from(await back.arrayBuffer()).equals(video)).toBe(true);
  const t = await approvedTemplate(a, acc.id, { headerType: "VIDEO", headerMediaId: up.json.id }), g = (await importRows(a, phones(2, 900), { group: "فيديو" })).groupId, id = await make(g, { templateId: t });
  expect((await a.post(`/api/campaigns/${id}/launch`)).status).toBe(200);
  await until(async () => (await a.get(`/api/campaigns/${id}`)).json.counts.accepted === 2, 15_000);
  const files = rig.sim.files as { via: string; name: string; bytes: Buffer }[];
  expect(files.map((f) => f.via)).toEqual(["example", "media"]); // مرة واحدة لكل حملة لا لكل مستلم
  for (const f of files) expect(f.bytes.equals(video)).toBe(true);
  expect(files[1]!.name).toContain("دعوة");
});

it("سعة اليوم تمنع الحملة والاستيراد قبل أن تتوقف القاعدة، ولا تمنع موعداً في يوم آخر", async () => {
  const g = (await importRows(a, phones(20, 500), { group: "عشرون" })).groupId, id = await make(g);
  // كتابات عملاء آخرين اليوم
  const used = (n: number) => rig.sql(`INSERT OR REPLACE INTO daily_use VALUES (${Math.floor(Date.now() / 86_400_000)},'w:other',${n * 8})`);
  used(6_215); // يبقى أقل من 20 رسالة
  const pf = (await a.post(`/api/campaigns/${id}/preflight`)).json;
  expect(pf.canLaunch).toBe(false);
  expect(pf.checks.find((c: any) => c.code === "platform_daily")).toMatchObject({ level: "block" });
  expect((await a.post(`/api/campaigns/${id}/launch`)).status).toBe(409);
  const over = await a.post("/api/imports/check", { phones: ["966500000000"], total: 5000 });
  expect([over.status, over.json.error.code]).toEqual([503, "platform_daily"]);
  const later = await make(g, { scheduledAt: Date.now() + 2 * 86_400_000 });
  expect((await a.post(`/api/campaigns/${later}/preflight`)).json.checks.some((c: any) => c.code === "platform_daily")).toBe(false);
  const o = await rig.signup("المالك", rig.admin), seen = (await o.get("/api/admin/overview")).json.today;
  expect(seen.max).toBe(2500); expect(seen.left).toBeLessThan(20);
  used(0);
  expect((await a.post(`/api/campaigns/${id}/preflight`)).json.canLaunch).toBe(true);
});
