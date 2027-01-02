import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, expect, test } from "vitest";
import { approvedTemplate, boot, connect, importRows, phones, until, type Client, type Rig } from "../integration/harness";
import { shots } from "./browser";

const { chromium } = createRequire(import.meta.url)("playwright") as typeof import("playwright");
let rig: Rig, c: Client, ctx: BrowserContext, site: Page, pop: Page, id = ""; const out = mkdtempSync(join(tmpdir(), "rasel-ext-")), problems: string[] = [], hosts = new Set<string>();
const shot = (n: string) => shots ? pop.screenshot({ path: `${shots}/ext-${n}.png` }) : undefined;
beforeAll(async () => {
  rig = await boot(8850); c = await rig.signup("شركة الأفق");
  const b = spawnSync("npx", ["vite", "build", "--config", "extension/vite.config.ts"], { encoding: "utf8", env: { ...process.env, VITE_RASEL_URL: rig.base, EXT_OUT: out } }); if (b.status) throw new Error(b.stderr);
  // إضافة حقيقية محمّلة في كروم كما يثبّتها المستخدم
  ctx = await chromium.launchPersistentContext("", { channel: "chromium", locale: "ar-SA", args: [`--disable-extensions-except=${out}`, `--load-extension=${out}`] });
  const list = await ctx.newPage(); await list.goto("chrome://extensions"); id = await until(async () => list.evaluate(() => (globalThis as any).chrome.developerPrivate.getExtensionsInfo().then((l: any[]) => l.find((x) => x.name.includes("RASEL"))?.id)));
  site = list; await site.goto(`${rig.base}/login`); await site.getByLabel("البريد الإلكتروني").fill(c.email); await site.getByLabel("كلمة المرور").fill("correct horse battery"); await site.getByRole("button", { name: "دخول" }).click(); await site.getByText("أداء الحملات").waitFor();
  await open();
}, 120_000);
afterAll(async () => { await ctx?.close(); rig?.stop(); rmSync(out, { recursive: true, force: true }); });
async function open() {
  await pop?.close(); pop = await ctx.newPage(); await pop.setViewportSize({ width: 380, height: 600 }); pop.setDefaultTimeout(15_000);
  pop.on("pageerror", (e) => problems.push(e.message)); pop.on("console", (m) => m.type() === "error" && !/40\d/.test(m.text()) && problems.push(m.text())); pop.on("request", (r) => hosts.add(new URL(r.url()).origin));
  await pop.goto(`chrome-extension://${id}/popup.html`);
}

test("صلاحية واحدة للحفظ، ولا وصول إلى أي موقع", () => {
  const m = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8"));
  expect(m.permissions).toEqual(["storage"]); for (const k of ["host_permissions", "optional_host_permissions", "content_scripts", "background", "externally_connectable", "web_accessible_resources"]) expect(m[k]).toBeUndefined();
  expect(m.content_security_policy.extension_pages).toContain(`connect-src ${rig.base};`);
});

test("الربط برمز من صفحة الحساب، ثم توجيه واضح قبل ربط الرقم", async () => {
  await pop.getByLabel("اكتب الرمز هنا").fill("AAAAABBBBB"); await pop.getByRole("button", { name: "ربط الإضافة" }).click(); await pop.getByText("الرمز غير صحيح أو انتهت مهلته").waitFor(); await shot("pair");
  await site.goto(`${rig.base}/settings`); await site.getByRole("button", { name: "إنشاء رمز ربط" }).click(); const code = await site.locator(".link-code").innerText();
  if (shots) { await site.locator("#extension").scrollIntoViewIfNeeded(); await site.screenshot({ path: `${shots}/ext-settings.png` }); }
  await pop.getByLabel("اكتب الرمز هنا").fill(code.toLowerCase()); await pop.getByRole("button", { name: "ربط الإضافة" }).click();
  await pop.getByText("اربط رقم واتساب أولاً").waitFor(); await shot("no-number");
  await site.getByText("Google Chrome").waitFor(); expect(await site.locator(".link-code").count()).toBe(0);
});

test("يكتب ويغلق النافذة فلا يضيع ما كتبه، ثم يفحص ويرسل ويتابع", async () => {
  const acc = await connect(c); await approvedTemplate(c, acc.id); await importRows(c, phones(5), { group: "المدعوون" }); await open();
  await pop.getByRole("button", { name: /دعوة/ }).click(); await pop.getByLabel("المجموعة", { exact: true }).selectOption({ label: "المدعوون (5 جهات اتصال)" });
  await pop.getByText("حدّد قيمة date").waitFor(); await pop.getByLabel("{{date}}").selectOption("t:"); await pop.getByLabel("النص", { exact: true }).fill("الخميس"); await pop.locator(".bubble").getByText("الخميس").waitFor(); await shot("compose");
  // زر الفحص ظاهر كله فوق الشريط السفلي أينما كان التمرير
  for (const y of [0, 9999]) { const [go, bar] = await pop.evaluate((t) => { document.querySelector(".ext-main")!.scrollTop = t; return [document.querySelector(".ext-go .btn")!.getBoundingClientRect().bottom, document.querySelector(".tabs-bottom")!.getBoundingClientRect().top]; }, y); expect(go).toBeLessThanOrEqual(bar!); }
  await open(); await pop.locator(".bubble").getByText("الخميس").waitFor(); // نافذة الإضافة أُغلقت وفُتحت
  await pop.getByRole("button", { name: "فحص قبل الإرسال" }).click(); await pop.getByText("جاهزة للإرسال").waitFor(); await pop.waitForTimeout(shots ? 700 : 0); await shot("check");
  await pop.getByRole("button", { name: "إرسال إلى 5 مستلمين" }).click(); await pop.getByText("آخر الحملات").waitFor(); await pop.getByText("اكتملت").waitFor({ timeout: 30_000 }); await pop.waitForTimeout(shots ? 4500 : 0); await shot("campaigns");
  const list = (await c.get("/api/campaigns")).json; expect(list).toHaveLength(1); expect(list[0].counts.accepted).toBe(5);
});

test("رقم جديد بموافقته، ومن بلا موافقة لا يُختار", async () => {
  await importRows(c, ["0555555551"], { group: "بلا موافقة", consent: false }); await open();
  await pop.getByRole("button", { name: /دعوة/ }).click(); await pop.getByRole("button", { name: "أشخاص" }).click();
  await pop.getByLabel("بحث في جهات الاتصال").fill("0555555551"); expect(await pop.getByRole("button", { name: /بلا موافقة/ }).isDisabled()).toBe(true);
  await pop.getByLabel("بحث في جهات الاتصال").fill(""); await pop.getByRole("button", { name: "رقم جديد" }).click(); await pop.getByLabel("رقم الجوال").fill("0501112223"); await pop.getByLabel("الاسم", { exact: true }).fill("سارة"); await pop.getByLabel("كيف وافق").fill("طلبت مني مباشرة");
  await pop.getByRole("button", { name: "حفظ وإضافة" }).click(); await pop.locator(".chips").getByText("سارة").waitFor(); await pop.getByLabel("{{date}}").selectOption("t:"); await pop.getByLabel("النص", { exact: true }).fill("الأحد"); await shot("people");
  await pop.getByRole("button", { name: "فحص قبل الإرسال" }).click(); await pop.getByRole("button", { name: "إرسال إلى مستلم واحد" }).click(); await pop.getByText("آخر الحملات").waitFor();
  expect((await c.get("/api/campaigns")).json[0].total).toBe(1);
});

test("إلغاء الربط من المنصة يُخرج الإضافة، ولا اتصال بغير رَسِل", async () => {
  await pop.locator(".tabs-bottom").getByText("الحساب").click(); await pop.getByText("شركة الأفق").last().waitFor(); await pop.waitForTimeout(shots ? 600 : 0); await shot("account");
  expect(await pop.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await site.goto(`${rig.base}/settings`); await site.locator("#extension").getByRole("button", { name: "إلغاء الربط" }).click(); await expect.poll(() => site.locator(".ext-row").count()).toBe(0);
  await open(); await pop.getByText("اربط الإضافة بحسابك").waitFor();
  expect([...hosts].filter((h) => h !== `chrome-extension://${id}` && h !== "null")).toEqual([rig.base]); expect(problems).toEqual([]);
});
