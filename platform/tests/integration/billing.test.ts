import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, SECRET, until, type Client, type Rig } from "./harness";

let rig: Rig, owner: Client, a: Client, b: Client;
const DAY = 86_400_000;
const cfg = { startsAt: null, endsAt: null, maxCustomers: null, cycles: 1, minAmount: 0, planIds: null, restricted: false, active: true, targets: [] as { kind: string; value: string }[] };
const coupon = (over: object) => owner.post("/api/admin/coupons", { ...cfg, name: "قسيمة", kind: "percent", value: 20, ...over });
const me = async (c: Client) => (await c.get("/api/me")).json;
const tid = async (c: Client) => (await me(c)).tenant.id as string;
/** يسعّر ثم ينشئ الطلب بالسعر المعروض. */
async function checkout(c: Client, planId: string, period = "month", code?: string | null) {
  const q = await c.post("/api/billing/quote", { planId, period, coupon: code });
  if (q.status !== 200) return q;
  const r = await c.post("/api/billing/checkout", { planId, period, coupon: q.json.coupon, total: q.json.total });
  return { ...r, quote: q.json, ref: r.json?.url?.split("/pay/")[1] as string };
}
const billing = async (c: Client) => (await c.get("/api/billing")).json;
const paidHook = (ref: string, token = SECRET, data: object = {}) => fetch(`${rig.base}/webhooks/moyasar`, { method: "POST", body: JSON.stringify({ type: "payment_paid", secret_token: token, data: { invoice_id: ref, status: "paid", ...data } }) });

beforeAll(async () => {
  rig = await boot(8890, { realLimits: true });
  owner = await rig.signup("مالك المنصة", rig.admin);
  a = await rig.signup("شركة أ"); b = await rig.signup("جمعية ب");
}, 90_000);
afterAll(() => rig?.stop());

describe("لوحة المالك محجوبة", () => {
  it("is invisible to customers on every route", async () => {
    for (const p of ["overview", "customers", "plans", "coupons", "orders", "invoices", "whatsapp", "logs", "settings"]) expect((await a.get(`/api/admin/${p}`)).status, p).toBe(404);
    expect((await a.post(`/api/admin/customers/${await tid(b)}/status`, { status: "suspended", reason: "" })).status).toBe(404);
    expect((await me(a)).platformAdmin).toBe(false);
    expect((await me(owner)).platformAdmin).toBe(true);
  });
  it("needs a confirmed email even for the configured address", async () => {
    rig.sql(`UPDATE users SET email_verified_at=NULL WHERE email='${rig.admin}'`);
    expect((await owner.get("/api/admin/overview")).status).toBe(404);
    rig.sql(`UPDATE users SET email_verified_at=1 WHERE email='${rig.admin}'`);
  });
});

describe("الدفع", () => {
  it("won't sell before the seller's details are set", async () => {
    expect((await checkout(a, "starter")).json.error.code).toBe("payments_unavailable");
    expect((await owner.put("/api/admin/settings", { nameAr: "مؤسسة رسل", nameEn: "RASEL", vatNumber: "", crNumber: "", address: "الرياض", supportEmail: "", vatRate: 15 })).status).toBe(422); // ضريبة بلا رقم ضريبي
    expect((await owner.put("/api/admin/settings", { nameAr: "مؤسسة رسل", nameEn: "RASEL", vatNumber: "310122393500003", crNumber: "", address: "الرياض", supportEmail: "", vatRate: 15 })).status).toBe(200);
  });
  it("rejects a tampered total", async () => {
    const r = await a.post("/api/billing/checkout", { planId: "business", period: "month", coupon: null, total: 100 });
    expect(r.json.error.code).toBe("price_changed");
    expect(rig.pay.invoices.size).toBe(0);
  });
  it("ignores forged webhooks and never trusts a genuine-looking one without the gateway", async () => {
    const r: any = await checkout(a, "growth");
    expect(r.status).toBe(200);
    expect(rig.pay.invoices.get(r.ref).metadata).toEqual({ order_id: r.json.orderId, tenant_id: await tid(a) });
    expect((await paidHook(r.ref, "wrong")).status).toBe(401);
    expect((await paidHook(r.ref)).status).toBe(200); // السر صحيح لكن البوابة تقول: لم تُدفع
    expect((await a.post(`/api/billing/orders/${r.json.orderId}/refresh`)).json.status).toBe("pending");
    expect((await me(a)).plan.state).toBe("free");
    expect((await b.post(`/api/billing/orders/${r.json.orderId}/refresh`)).status).toBe(404);
  });
  it("records a failed attempt, then activates once on success despite duplicate webhooks", async () => {
    const r: any = await checkout(a, "growth"); // يلغي الطلب المعلّق السابق
    expect([...rig.pay.invoices.values()].filter((i: any) => i.status === "initiated")).toHaveLength(1);
    await rig.pay.pay(r.ref, { ok: false });
    expect((await a.post(`/api/billing/orders/${r.json.orderId}/refresh`)).json).toMatchObject({ status: "pending", lastPayment: "failed", payUrl: expect.stringContaining(r.ref) });
    await rig.pay.pay(r.ref);
    const hits = await Promise.all(Array.from({ length: 6 }, () => paidHook(r.ref)));
    expect(hits.every((h) => h.status === 200)).toBe(true);
    const s = await billing(a);
    expect(s.current).toMatchObject({ planId: "growth", amount: 14900, granted: false });
    expect(s.history).toHaveLength(1);
    expect(s.invoices).toHaveLength(1);
    expect(s.payments.map((p: any) => p.status).sort()).toEqual(["failed", "paid"]);
    const inv = (await a.get(`/api/billing/invoices/${s.invoices[0].id}`)).json;
    expect(inv).toMatchObject({ number: "TEST-000001", total: 14900, vat: 1943, vatRate: 15, method: "mada", live: false });
    expect(inv.seller.vatNumber).toBe("310122393500003");
    expect((await b.get(`/api/billing/invoices/${s.invoices[0].id}`)).status).toBe(404);
  });
  it("stacks a renewal after the current period and allows only one queued period", async () => {
    const before = (await billing(a)).current.endsAt;
    const r: any = await checkout(a, "growth", "year");
    expect(r.quote).toMatchObject({ kind: "renew", startsAt: before });
    await rig.pay.pay(r.ref);
    const s = await until(async () => { const x = await billing(a); return x.next && x; });
    expect(s.current.endsAt).toBe(before); expect(s.next.startsAt).toBe(before);
    expect((await a.post("/api/billing/quote", { planId: "growth", period: "month" })).json.error.code).toBe("subscription_queued");
  });
  it("credits unused time on upgrade", async () => {
    let r: any = await checkout(b, "starter");
    await rig.pay.pay(r.ref);
    await until(async () => (await me(b)).plan.state === "active");
    r = await checkout(b, "growth");
    expect(r.quote.kind).toBe("upgrade");
    expect(r.quote.credit).toBeGreaterThan(4880); expect(r.quote.total).toBe(14900 - r.quote.credit);
    await rig.pay.pay(r.ref);
    const s = await until(async () => { const x = await billing(b); return x.current.planId === "growth" && x; });
    expect(s.history.map((h: any) => h.status)).toEqual(["active", "replaced"]);
  });
  it("لا يُحسب رصيد الترقية مما استُرد", async () => {
    const x = await rig.signup("ترقية بعد استرداد"); let r: any = await checkout(x, "starter"); await rig.pay.pay(r.ref);
    await until(async () => (await me(x)).plan.state === "active");
    expect((await owner.post(`/api/admin/orders/${r.json.orderId}/refund`, { amount: 2900, reason: "طلب العميل" })).status).toBe(200);
    const credit = (await x.post("/api/billing/quote", { planId: "growth", period: "month" })).json.credit;
    expect(credit).toBeGreaterThan(1980); expect(credit).toBeLessThanOrEqual(2000);
  });
  it("طلب لم تُلغه البوابة يبقى معلّقاً ولا يُفتح غيره", async () => {
    const x = await rig.signup("إلغاء متعثر"), r: any = await checkout(x, "starter");
    rig.pay.state.cancelBreak = true;
    expect((await checkout(x, "growth")).json.error.code).toBe("payment_gateway");
    expect(rig.sql(`SELECT status s FROM orders WHERE id='${r.json.orderId}'`)[0].s).toBe("pending");
    rig.pay.state.cancelBreak = false;
    expect((await checkout(x, "growth")).status).toBe(200);
  });
  it("refuses to activate when the paid amount differs, and tells the owner", async () => {
    const c = await rig.signup("شركة ج");
    const r: any = await checkout(c, "starter");
    await rig.pay.pay(r.ref, { amount: 100 });
    expect((await me(c)).plan.state).toBe("free");
    expect((await owner.get("/api/admin/logs")).json.integration.some((l: any) => l.source === "moyasar.mismatch")).toBe(true);
  });
  it("survives a lost webhook and a gateway outage", async () => {
    const c = await rig.signup("شركة د");
    rig.pay.state.down = true;
    expect((await checkout(c, "starter")).json.error.code).toBe("payment_gateway");
    rig.pay.state.down = false; rig.pay.state.webhooks = false;
    const r: any = await checkout(c, "starter");
    await rig.pay.pay(r.ref);
    rig.pay.state.webhooks = true;
    expect((await me(c)).plan.state).toBe("free");
    rig.sql(`UPDATE orders SET created_at=created_at-300000 WHERE id='${r.json.orderId}'`);
    await until(async () => { await rig.cron(); return (await me(c)).plan.state === "active"; });
  });
  it("still honours money paid on an order that was closed", async () => {
    const c = await rig.signup("شركة هـ");
    const r: any = await checkout(c, "starter");
    rig.sql(`UPDATE orders SET status='expired' WHERE id='${r.json.orderId}'`);
    await rig.pay.pay(r.ref);
    expect((await me(c)).plan.state).toBe("active");
  });
  it("forbids billing to operators", async () => {
    rig.sql(`UPDATE memberships SET role='operator' WHERE tenant_id='${await tid(b)}'`);
    for (const x of [await b.get("/api/billing"), await b.post("/api/billing/quote", { planId: "starter", period: "month" }), await b.get("/api/team")]) expect(x.status).toBe(403);
    rig.sql(`UPDATE memberships SET role='owner' WHERE tenant_id='${await tid(b)}'`);
  });
});

describe("القسائم والخصومات", () => {
  it("restricts an entity discount to its approved account", async () => {
    const x = await rig.signup("جمعية البر"), y = await rig.signup("جمعية البر"); // الاسم نفسه لا يكفي
    expect((await coupon({ code: "birr 25", value: 25, restricted: true, cycles: null, targets: [{ kind: "tenant", value: await tid(x) }] })).status).toBe(201);
    const q = { planId: "starter", period: "month", coupon: "birr25" };
    expect((await y.post("/api/billing/quote", q)).json.error.code).toBe("coupon_not_eligible");
    expect((await x.post("/api/billing/quote", q)).json).toMatchObject({ discount: 1225, total: 3675, coupon: "BIRR25" });
    const r: any = await checkout(x, "starter", "month", "birr25");
    await rig.pay.pay(r.ref);
    await until(async () => (await me(x)).plan.state === "active");
    // خصم متكرر: يُطبَّق على التجديد دون إدخال الرمز
    expect((await x.post("/api/billing/quote", { planId: "starter", period: "month" })).json).toMatchObject({ coupon: "BIRR25", discount: 1225 });
    expect((await x.post("/api/billing/quote", { planId: "starter", period: "month", coupon: null })).json.discount).toBe(0);
  });
  it("matches by confirmed email and by WhatsApp number linked through Meta", async () => {
    const x = await rig.signup("مدرسة"), y = await rig.signup("متجر");
    await coupon({ code: "MAIL", restricted: true, targets: [{ kind: "email", value: x.email.toUpperCase() }] });
    await coupon({ code: "PHONE", restricted: true, targets: [{ kind: "phone", value: "0550002222" }] });
    const q = (c: Client, code: string) => c.post("/api/billing/quote", { planId: "starter", period: "month", coupon: code });
    expect((await q(x, "MAIL")).status).toBe(200); expect((await q(y, "MAIL")).status).toBe(422);
    expect((await q(y, "PHONE")).status).toBe(422);
    await connect(y, "900200");
    expect((await q(y, "PHONE")).status).toBe(200);
  });
  it("explains every refusal", async () => {
    const x = await rig.signup("عميل القسائم");
    await coupon({ code: "SOON", startsAt: Date.now() + DAY }); await coupon({ code: "OLD", startsAt: 1, endsAt: Date.now() - DAY });
    await coupon({ code: "BIG", minAmount: 20000 }); await coupon({ code: "ONLYBIZ", planIds: ["business"] }); await coupon({ code: "OFF", active: false });
    const want = { SOON: "coupon_not_started", OLD: "coupon_expired", BIG: "coupon_min", ONLYBIZ: "coupon_plan", OFF: "coupon_invalid", NOPE: "coupon_invalid" };
    for (const [code, e] of Object.entries(want)) expect((await x.post("/api/billing/quote", { planId: "starter", period: "month", coupon: code })).json.error.code, code).toBe(e);
    expect((await coupon({ code: "SOON" })).json.error.code).toBe("coupon_exists");
    expect((await coupon({ code: "OVER", value: 120 })).status).toBe(422);
  });
  it("never exceeds the customer cap under concurrency, and frees a cancelled reservation", async () => {
    const cs = [await rig.signup("س1"), await rig.signup("س2"), await rig.signup("س3")];
    await coupon({ code: "FIRST", kind: "fixed", value: 1000, maxCustomers: 1 });
    const qs = await Promise.all(cs.map((c) => c.post("/api/billing/quote", { planId: "starter", period: "month", coupon: "FIRST" })));
    expect(qs.every((q) => q.json.total === 3900)).toBe(true);
    const rs = await Promise.all(cs.map((c) => c.post("/api/billing/checkout", { planId: "starter", period: "month", coupon: "FIRST", total: 3900 })));
    expect(rs.map((r) => r.status).sort()).toEqual([200, 422, 422]);
    const w = rs.findIndex((r) => r.status === 200);
    // الفائز يكمل دون قسيمة، فيعود الحجز لغيره
    await checkout(cs[w]!, "starter", "month", null);
    expect((await checkout(cs[(w + 1) % 3]!, "starter", "month", "FIRST")).status).toBe(200);
  });
  it("blocks reuse of a one-time coupon and activates a full discount without the gateway", async () => {
    const x = await rig.signup("منحة");
    await coupon({ code: "FULL", value: 100 });
    const before = rig.pay.state.creates;
    const r: any = await checkout(x, "starter", "month", "FULL");
    expect(r.json.url).toBeNull(); expect(rig.pay.state.creates).toBe(before);
    expect((await me(x)).plan.state).toBe("active");
    expect((await x.post("/api/billing/quote", { planId: "starter", period: "month", coupon: "FULL" })).json.error.code).toBe("coupon_used");
    const k = (await owner.get("/api/admin/coupons")).json.find((c: any) => c.code === "FULL");
    expect(k).toMatchObject({ customers: 1, uses: 1, saved: 4900 });
    expect((await owner.get(`/api/admin/coupons/${k.id}/redemptions`)).json).toHaveLength(1);
  });
});

describe("انتهاء الاشتراك والحدود", () => {
  it("keeps the plan through grace, then falls back to free without deleting data", async () => {
    const x = await rig.signup("ينتهي"), t = await tid(x);
    const r: any = await checkout(x, "starter"); await rig.pay.pay(r.ref);
    await until(async () => (await me(x)).plan.state === "active");
    expect((await importRows(x, phones(300))).created).toBe(300);
    const end = (days: number) => rig.sql(`UPDATE subscriptions SET starts_at=${Date.now() - 40 * DAY}, ends_at=${Date.now() - days * DAY} WHERE tenant_id='${t}'`);
    end(2);
    expect((await me(x)).plan).toMatchObject({ state: "grace", nameEn: "Starter" });
    // التجديد في المهلة يكمل من النهاية السابقة
    const q = (await x.post("/api/billing/quote", { planId: "starter", period: "month" })).json;
    expect(q.startsAt).toBeLessThan(Date.now() - DAY);
    end(8);
    expect((await me(x)).plan).toMatchObject({ state: "expired", nameEn: "Free" });
    expect((await x.get("/api/contacts")).json.total).toBe(300);
    await expect(importRows(x, phones(1, 900))).rejects.toThrow(/plan_contacts/);
  });
  it("blocks scheduling, oversize sends and extra numbers on the free plan", async () => {
    const x = await rig.signup("مجاني");
    const acc = await connect(x), tpl = await approvedTemplate(x, acc.id);
    const { groupId } = await importRows(x, phones(150));
    const c = await x.post("/api/campaigns", campaign({ numberId: acc.numbers[0].id, templateId: tpl, audience: { type: "groups", ids: [groupId] }, scheduledAt: Date.now() + DAY }));
    const pf = (await x.post(`/api/campaigns/${c.json.id}/preflight`)).json;
    expect(pf.canLaunch).toBe(false);
    expect(pf.checks.filter((k: any) => k.level === "block").map((k: any) => k.code).sort()).toEqual(["plan_messages", "plan_scheduling"]);
  });
  it("sends each reminder once and skips customers who renewed", async () => {
    const x = await rig.signup("تذكير"), t = await tid(x);
    const r: any = await checkout(x, "starter"); await rig.pay.pay(r.ref);
    await until(async () => (await me(x)).plan.state === "active");
    rig.sql(`UPDATE subscriptions SET starts_at=${Date.now() - 25 * DAY}, ends_at=${Date.now() + 5 * DAY} WHERE tenant_id='${t}'`);
    // نستدعي المؤقت عند الدقيقة 5 التي يعمل فيها التذكير
    const at = Math.ceil(Date.now() / 3_600_000) * 3_600_000 + 5 * 60_000;
    const run = () => fetch(`${rig.base}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${at}`);
    const mails = (k: string) => rig.log().split(`[mail:billing_${k}]`).length - 1;
    await run(); await until(async () => mails("week") === 1);
    await run(); await run(); await rig.cron();
    expect([mails("week"), mails("tomorrow")]).toEqual([1, 0]);
    rig.sql(`UPDATE subscriptions SET ends_at=${Date.now() - 1000} WHERE tenant_id='${t}'`);
    await run(); await until(async () => mails("grace") === 1);
    expect(mails("tomorrow")).toBe(0); // فاتت مرحلته فلا يُرسل متأخراً
    // من جدّد لا يُذكَّر
    const y = await rig.signup("مجدد"), ty = await tid(y);
    for (let i = 0; i < 2; i++) { const q: any = await checkout(y, "starter"); await rig.pay.pay(q.ref); await until(async () => (await billing(y)).history.length === i + 1); }
    rig.sql(`UPDATE subscriptions SET starts_at=${Date.now() - 27 * DAY}, ends_at=${Date.now() + 3 * DAY} WHERE tenant_id='${ty}' AND starts_at<=${Date.now()}`);
    await run(); expect(mails("week")).toBe(1);
  });
});

describe("الفريق", () => {
  it("invites within the plan's seats and enforces roles", async () => {
    const x = await rig.signup("فريق");
    expect((await x.post("/api/team/invites", { email: "one@example.test", role: "operator" })).json.error.code).toBe("plan_users");
    const r: any = await checkout(x, "growth"); await rig.pay.pay(r.ref);
    await until(async () => (await me(x)).plan.state === "active");
    expect((await x.post("/api/team/invites", { email: "one@example.test", role: "admin" })).status).toBe(201);
    expect((await x.post("/api/team/invites", { email: a.email, role: "viewer" })).json.error.code).toBe("invite_taken");
    const token = await until(async () => rig.log().match(/\[mail:invite\] \S*token=(\S+)/)?.[1]);
    const m = rig.client();
    expect((await m.post("/api/auth/invite", { token })).json).toMatchObject({ email: "one@example.test", org: "فريق" });
    const joins = await Promise.all([m, rig.client()].map((c) => c.post("/api/auth/join", { token, name: "زميل", password: "correct horse battery" })));
    expect(joins.filter((j) => j.status === 201)).toHaveLength(1);
    const j = rig.client(); await j.post("/api/auth/login", { email: "one@example.test", password: "correct horse battery" });
    expect((await me(j as Client)).role).toBe("admin");
    // المدير لا يعيّن مديراً ولا يمس المالك
    expect((await j.post("/api/team/invites", { email: "two@example.test", role: "admin" })).status).toBe(403);
    expect((await j.del(`/api/team/${(await me(x)).user.id}`)).status).toBe(404);
    expect((await x.del(`/api/team/${(await me(j as Client)).user.id}`)).status).toBe(200);
    expect((await j.get("/api/me")).status).toBe(401);
  });
});

describe("إجراءات المالك", () => {
  it("shows aggregates and never recipients, messages or campaign names", async () => {
    const secret = "0559998887";
    await importRows(b, [secret], { group: "قائمة سرية" });
    rig.sql(`INSERT INTO integration_logs VALUES ('leak','${await tid(b)}','meta.send','failed for 966559998887',NULL,${Date.now()})`);
    let all = "";
    for (const p of ["overview", "customers", `customers/${await tid(b)}`, "orders", "invoices", "whatsapp", "logs"]) { const r = await owner.get(`/api/admin/${p}`); expect(r.status, p).toBe(200); all += r.text; }
    for (const s of ["59998887", "قائمة سرية", "مستلم 0", "token"]) expect(all.includes(s), s).toBe(false);
    const o = (await owner.get("/api/admin/overview")).json;
    const sum = rig.sql("SELECT SUM(CASE WHEN type='credit_note' THEN -total ELSE total END) n FROM invoices")[0].n;
    expect(o.revenueMonth).toBe(sum); expect(o.live).toBe(false); expect(o.revenue).toHaveLength(12);
  });
  it("suspends and restores a customer but not the owner's own account", async () => {
    const t = await tid(b);
    await owner.post(`/api/admin/customers/${t}/status`, { status: "suspended", reason: "مخالفة" });
    expect((await b.post("/api/campaigns", campaign({}))).json.error.code).toBe("tenant_suspended");
    await owner.post(`/api/admin/customers/${t}/status`, { status: "active", reason: "" });
    expect((await b.post("/api/campaigns", campaign({}))).status).toBe(201);
    expect((await owner.post(`/api/admin/customers/${await tid(owner)}/status`, { status: "suspended", reason: "" })).status).toBe(409);
  });
  it("changes prices without touching paid subscriptions, and sells a private plan only by grant", async () => {
    const plans = (await owner.get("/api/admin/plans")).json, g = plans.find((p: any) => p.id === "growth");
    const { id: _i, isFree: _f, subscribers: _s, ...base } = g;
    await owner.put("/api/admin/plans/growth", { ...base, priceMonth: 19900, limits: { ...g.limits, contacts: 5 } });
    expect((await a.get("/api/dashboard")).json.plan.limits.contacts).toBe(10000);
    const n = await owner.post("/api/admin/plans", { ...base, nameAr: "المؤسسات", nameEn: "Enterprise", priceMonth: null, priceYear: null, public: false });
    const x = await rig.signup("اتفاق خاص");
    expect((await x.post("/api/billing/quote", { planId: n.json.id, period: "month" })).json.error.code).toBe("plan_unavailable");
    expect((await owner.post(`/api/admin/customers/${await tid(x)}/grant`, { planId: n.json.id, endsAt: Date.now() + 90 * DAY, note: "عقد" })).status).toBe(200);
    expect((await me(x)).plan).toMatchObject({ nameEn: "Enterprise", state: "active" });
    expect((await x.get("/api/billing")).json.plans.some((p: any) => p.id === n.json.id)).toBe(false);
    await owner.put("/api/admin/plans/growth", { ...base });
  });
  it("refunds partially then fully with credit notes, even when the gateway's reply is lost", async () => {
    const x = await rig.signup("مسترد");
    const r: any = await checkout(x, "starter"); await rig.pay.pay(r.ref);
    await until(async () => (await me(x)).plan.state === "active");
    const go = (amount: number) => owner.post(`/api/admin/orders/${r.json.orderId}/refund`, { amount, reason: "طلب العميل" });
    expect((await go(5000)).json.error.code).toBe("refund_invalid");
    expect((await go(1000)).status).toBe(200);
    expect((await me(x)).plan.state).toBe("active");
    rig.pay.state.refundBreak = true;
    expect((await go(3900)).status).toBe(200);
    rig.pay.state.refundBreak = false;
    expect((await me(x)).plan.state).toBe("free");
    const s = await billing(x);
    expect(s.invoices.map((i: any) => [i.type, i.total]).sort()).toEqual([["credit_note", 1000], ["credit_note", 3900], ["invoice", 4900]]);
    expect((await go(1)).status).toBe(422);
  });
  it("numbers invoices without gaps and keeps them after the customer deletes their account", async () => {
    const seqs = rig.sql("SELECT seq FROM invoices ORDER BY seq").map((r) => r.seq);
    expect(seqs).toEqual(seqs.map((_, i) => i + 1));
    const t = await tid(a);
    expect((await a.post("/api/tenant/delete", { password: "correct horse battery" })).status).toBe(200);
    for (const tb of ["subscriptions", "orders", "payments", "coupon_redemptions", "memberships"]) expect(rig.sql(`SELECT COUNT(*) n FROM ${tb} WHERE tenant_id='${t}'`)[0].n, tb).toBe(0);
    expect(rig.sql(`SELECT COUNT(*) n FROM invoices WHERE tenant_id='${t}'`)[0].n).toBe(2);
  });
});
