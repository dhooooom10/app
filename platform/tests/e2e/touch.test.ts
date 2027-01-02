import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, expect, test } from "vitest";
import { boot, type Rig } from "../integration/harness";
import { launch } from "./browser";

let rig: Rig, browser: Browser, page: Page; const problems: string[] = [];
beforeAll(async () => {
  rig = await boot(8848); browser = await launch(); const c = await rig.signup("لمس"), t = (await c.get("/api/me")).json.tenant.id, at = Date.now() - 86_400_000;
  const id = (await c.post("/api/campaigns", { name: "ح", description: "", numberId: null, templateId: null, headerMediaId: null, audience: { type: "none" }, varMap: {}, isTest: false, rate: 25, timezone: "Asia/Riyadh", scheduledAt: null })).json.id;
  rig.sql(`INSERT INTO campaign_messages(id,tenant_id,campaign_id,account_id,phone,status,accepted_at,delivered_at,read_at) VALUES ('a','${t}','${id}','c','1','read',${at},${at},${at}),('b','${t}','${id}','c','2','delivered',${at},${at},NULL)`);
  page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: "ar-SA" })).newPage(); page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => problems.push(e.message));
  await page.goto(`${rig.base}/login`); await page.getByLabel("البريد الإلكتروني").fill(c.email); await page.getByLabel("كلمة المرور").fill("correct horse battery"); await page.getByRole("button", { name: "دخول" }).tap(); await page.getByText("أداء الحملات").waitFor();
}, 90_000);
afterAll(async () => { await browser?.close(); rig?.stop(); });

test("الدائرة تستقر خلف أيقونة القسم المفتوح، وتختفي خارج الأقسام الخمسة", async () => {
  const gap = (k: number) => page.evaluate((n) => { const m = (e: Element) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, a = m(document.querySelector(".orb b")!), b = m(document.querySelectorAll(".tabs-bottom a svg")[n]!); return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!); }, k);
  for (const k of [3, 1, 0]) { await page.locator(".tabs-bottom a").nth(k).tap(); await expect.poll(() => gap(k)).toBeLessThan(1); }
  await page.locator(".topbar").getByRole("link", { name: "الإعدادات" }).tap(); await expect.poll(() => page.locator(".orb").getAttribute("data-off")).toBe("true");
  await page.locator(".tabs-bottom a").first().tap();
});

test("الضغط على الرسوم يثبّت قيمتها، والضغط ثانية يزيلها", async () => {
  await (await page.waitForSelector(".chart .col"))!.waitForElementState("stable"); // بعد انزلاق الصفحة ونمو الأعمدة
  const day = await page.locator(".chart .col").first().evaluate((e) => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.touchscreen.tap(day[0]!, day[1]!); await page.locator(".chart .tip").getByText("مرسلة 2").waitFor();
  await page.touchscreen.tap(day[0]!, day[1]!); await expect.poll(() => page.locator(".chart .tip").count()).toBe(0);
  await page.getByRole("button", { name: "مقروءة" }).tap(); await page.getByText(/قُرئ 50% مما وصل/).waitFor();
  await page.locator(".heat td[data-v='4']").tap(); await page.getByText("قراءة واحدة").waitFor();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(problems).toEqual([]);
});
