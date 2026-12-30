import type { Browser } from "playwright";
import { afterAll, beforeAll, expect, test } from "vitest";
import { approvedTemplate, boot, connect, importRows, until, type Client, type Rig } from "../integration/harness";
import { launch, shots } from "./browser";

/** القص الصامت: عنصر يتجاوز حافة حاويته دون أن يظهر تمرير أفقي. */
const cut = (page: any) => page.evaluate(() => [...document.querySelectorAll(".rail, .topbar, .land-top, .land-foot, .auth-side")].flatMap((box) => { const b = box.getBoundingClientRect(); return b.width ? [...box.querySelectorAll(".logo, .logo svg, .btn, .icon-btn")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < b.left || r.right > b.right || r.right > innerWidth); }).map((e) => `${box.className}: ${e.className?.baseVal ?? e.className}`) : []; }));
let rig: Rig, browser: Browser, c: Client, report = "", tpl = "";
beforeAll(async () => {
  [rig, browser] = await Promise.all([boot(8850), launch()]);
  c = await rig.signup("شركة الأفق للتجارة والخدمات اللوجستية المحدودة");
  const acc = await connect(c); tpl = await approvedTemplate(c, acc.id);
  await importRows(c, ["966551230001", "966551230002", ...Array.from({ length: 20 }, (_, k) => `9665512400${20 + k}`)], { group: "قائمة المدعوين" });
  const g = (await c.get("/api/groups")).json[0].id;
  const { json } = await c.post("/api/campaigns", { name: "دعوة افتتاح الفرع الجديد في الرياض", description: "", numberId: acc.numbers[0].id, templateId: tpl, headerMediaId: null, audience: { type: "groups", ids: [g] }, varMap: { name: { type: "field", key: "name", fallback: "ضيفنا" }, date: { type: "text", value: "الأحد" } }, isTest: false, rate: 25, timezone: "Asia/Riyadh", scheduledAt: null });
  const l = await c.post(`/api/campaigns/${json.id}/launch`); if (l.status !== 200) throw new Error(l.text);
  report = `/campaigns/${json.id}`;
  await c.post("/api/suppressions", { phone: "0559999999" });
  await until(async () => (await c.get(`/api/campaigns/${json.id}`)).json.status === "completed");
}, 90_000);
afterAll(async () => { await browser?.close(); rig?.stop(); });

test.concurrent.each([["ar", "rtl"], ["en", "ltr"]] as const)("كل الصفحات من 320 إلى 1920 دون تجاوز أفقي: %s", async (lang, dir) => {
  const ctx = await browser.newContext({ locale: lang === "ar" ? "ar-SA" : "en-US", timezoneId: "Asia/Riyadh", extraHTTPHeaders: {} });
  const page = await ctx.newPage(); page.setDefaultTimeout(15_000);
  await page.goto(rig.base + "/login");
  await page.evaluate((l) => localStorage.setItem("locale", l), lang);
  await page.reload();
  const wrong: string[] = [];
  for (const path of ["/", "/privacy", "/terms", "/data-deletion", "/register"]) {
  await page.goto(rig.base + path); await page.locator(path === "/" ? ".plans" : "h1").first().waitFor(); expect(await page.locator("html").getAttribute("dir")).toBe(dir);
  for (const width of [320, 390, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 860 }); const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (over > 0) wrong.push(`public ${path} @${width}: +${over}`); for (const c of await cut(page)) wrong.push(`public ${path} @${width} ${c}`);
    if (shots && (width === 390 || width === 1280)) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/${lang}-${width}-${path.slice(1) || "landing"}.png`, fullPage: true }); }
  } }
  await page.goto(rig.base + "/login");
  await page.locator("input[name=email]").fill(c.email); await page.locator("input[name=password]").fill("correct horse battery"); await page.locator("button[type=submit]").click();
  await page.locator(".shell").waitFor();
  for (const path of ["/", "/campaigns", report, "/campaigns/new", "/messages", "/messages/new", `/messages/${tpl}`, "/contacts", "/contacts?tab=groups", "/contacts?tab=blocked", "/contacts/import", "/reports", "/whatsapp", "/billing", "/settings"]) {
    await page.goto(rig.base + path); await page.locator("h1").waitFor(); await page.locator(".skel").waitFor({ state: "detached" }).catch(() => {}); await page.waitForTimeout(350);
    expect(await page.locator("html").getAttribute("dir"), path).toBe(dir);
    const name = path === "/" ? "home" : path === report ? "report" : path.endsWith(tpl) ? "template" : path.replace(/[^a-z]/g, "");
    for (const width of [320, 390, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 860 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) wrong.push(`${path} @${width}: +${over}`); for (const c of await cut(page)) wrong.push(`${path} @${width} ${c}`);
      if (shots && (width === 390 || (width === 1280 && lang === "en"))) await page.screenshot({ path: `${shots}/${lang}-${width}-${name}.png`, fullPage: true });
    }
  }
  expect(wrong).toEqual([]);
}, 100_000);
