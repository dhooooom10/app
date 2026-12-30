import type { Browser, Page } from "playwright";
import { afterAll, beforeAll, expect, test } from "vitest";
import { approvedTemplate, boot, campaign, connect, importRows, phones, until, type Client, type Rig } from "../integration/harness";
import { launch, shots } from "./browser";

let rig: Rig, browser: Browser, owner: Client, c: Client;
const PW = "correct horse battery";
const errors: string[] = [];
async function enter(email: string, lang = "ar", viewport = { width: 1280, height: 860 }) {
  const ctx = await browser.newContext({ locale: lang === "ar" ? "ar-SA" : "en-US", timezoneId: "Asia/Riyadh", viewport, deviceScaleFactor: shots ? 2 : 1 });
  const page = await ctx.newPage(); page.setDefaultTimeout(12_000);
  page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (/Content Security Policy|unique "key"/.test(m.text())) errors.push(m.text()); });
  await page.goto(rig.base + "/login"); await page.evaluate((l) => localStorage.setItem("locale", l), lang); await page.reload();
  await page.locator("input[name=email]").fill(email); await page.locator("input[name=password]").fill(PW); await page.locator("button[type=submit]").click();
  await page.locator(".shell").waitFor();
  return page;
}
const go = async (p: Page, path: string) => { await p.goto(rig.base + path); await p.locator("h1").first().waitFor(); await p.locator(".skel").first().waitFor({ state: "detached" }).catch(() => {}); };
const btn = (p: Page, name: string | RegExp) => p.getByRole("button", { name });

beforeAll(async () => {
  [rig, browser] = await Promise.all([boot(8860, { realLimits: true }), launch()]);
  owner = await rig.signup("مؤسسة المالك", rig.admin); c = await rig.signup("جمعية رعاية الأيتام بمنطقة مكة المكرمة");
}, 90_000);
afterAll(async () => { await browser?.close(); rig?.stop(); });

test("المالك يجهّز البيع وينشئ خصماً لجمعية، ثم تشترك الجمعية وتدفع وترى فاتورتها", async () => {
  const o = await enter(rig.admin);
  await o.getByRole("link", { name: "لوحة المالك" }).click();
  await o.getByRole("link", { name: "بيانات البائع على الفواتير" }).click();
  await o.getByLabel("اسم المنشأة القانوني").fill("مؤسسة رسل التقنية"); await o.getByLabel("الرقم الضريبي").fill("310122393500003"); await o.getByLabel("نسبة الضريبة %").fill("15"); await o.getByLabel("العنوان الوطني").fill("الرياض، حي العليا"); await o.getByLabel("بريد الدعم").fill("support@example.test");
  await btn(o, "حفظ إعدادات البيع").click(); await o.getByText("تم الحفظ").waitFor();
  await go(o, "/admin/plans");
  await o.locator("article", { hasText: "البداية" }).getByRole("button", { name: "تعديل" }).click();
  await o.getByLabel("السعر الشهري بالريال").fill("59"); await btn(o, "حفظ الباقة").click();
  await o.locator("article", { hasText: "البداية" }).getByText("59").waitFor();
  await go(o, "/admin/coupons"); await btn(o, "قسيمة جديدة").first().click();
  await o.getByLabel("الرمز").fill("aytam25"); await o.getByLabel("اسم داخلي").fill("خصم الجمعية"); await o.getByLabel("النسبة %").fill("25");
  await btn(o, "جهات محددة").click(); await btn(o, "حفظ القسيمة").click(); await o.getByText("أضف جهة واحدة على الأقل.").waitFor();
  await o.getByLabel("الجهة", { exact: true }).fill("الأيتام"); await o.getByRole("button", { name: /جمعية رعاية الأيتام/ }).click();
  await o.getByLabel("مدة الخصم للعميل الواحد").selectOption("always");
  if (shots) await o.screenshot({ path: `${shots}/flow-coupon-form.png` });
  await btn(o, "حفظ القسيمة").click(); await o.getByText("AYTAM25").waitFor();

  const p = await enter(c.email, "ar", { width: 390, height: 844 });
  await go(p, "/settings"); await p.getByRole("link", { name: "الاشتراك والفواتير", exact: true }).click();
  await btn(p, "اشترك: النمو").click();
  await p.getByLabel("قسيمة الخصم").fill("خطأ"); await btn(p, "تطبيق").click(); await p.getByText("هذا الرمز غير صحيح أو أُوقف.").waitFor();
  await p.getByLabel("قسيمة الخصم").fill("AYTAM25"); await btn(p, "تطبيق").click();
  await btn(p, /المتابعة لدفع.*111\.75/).waitFor();
  if (shots) await p.screenshot({ path: `${shots}/flow-checkout.png` });
  await btn(p, /المتابعة لدفع/).click();
  // رفض ثم رجوع: الواجهة تعرض عملية غير مكتملة ولا تفعّل شيئاً
  await btn(p, "دفع مرفوض").click(); await p.getByText("رُفضت العملية").waitFor();
  await p.getByRole("link", { name: "رجوع إلى المنصة" }).click();
  await p.getByText("لديك عملية دفع لم تكتمل").waitFor(); expect(await p.locator(".plan-name").innerText()).toBe("المجانية");
  await p.getByRole("link", { name: "متابعة الدفع" }).click(); await btn(p, "دفع ناجح").click();
  await p.getByText("تم الدفع وتفعّل اشتراكك").waitFor(); await p.locator(".plan-name", { hasText: "النمو" }).waitFor();
  if (shots) await p.screenshot({ path: `${shots}/flow-paid.png`, fullPage: true });
  await p.getByRole("link", { name: "TEST-000001" }).click();
  await p.getByRole("heading", { name: "فاتورة ضريبية مبسطة" }).waitFor();
  expect(await p.locator(".inv-qr svg").count()).toBe(1); expect(await p.locator(".invoice").innerText()).toContain("14.58");
  // التجديد يحمل الخصم المتكرر دون إدخال الرمز
  await go(p, "/billing"); await btn(p, "تجديد: النمو").click(); await btn(p, /المتابعة لدفع.*111\.75/).waitFor();
}, 90_000);

test("صفحة النجاح وحدها لا تفعّل شيئاً", async () => {
  const x = await rig.signup("متلاعب"), q = await x.post("/api/billing/checkout", { planId: "starter", period: "month", coupon: null, total: 5900 });
  const p = await enter(x.email);
  await p.goto(`${rig.base}/billing?order=${q.json.orderId}`);
  await p.getByText("نتأكد من الدفع لدى البوابة").waitFor(); await p.waitForTimeout(3500);
  expect(await p.locator(".plan-name").innerText()).toBe("المجانية");
}, 30_000);

test("المالك يسترد مبلغاً ويوقف عميلاً ثم يعيده، والعميل يدعو زميلاً", async () => {
  const p = await enter(c.email);
  await go(p, "/settings"); await p.getByLabel("دعوة زميل بالبريد").fill("mate@example.test"); await btn(p, "إرسال الدعوة").click(); await p.getByText("دعوة معلّقة، مشغّل حملات").waitFor();
  const token = await until(async () => rig.log().match(/\[mail:invite\] \S*token=(\S+)/)?.[1]);
  const j = await (await browser.newContext({ locale: "ar-SA" })).newPage(); await j.goto(`${rig.base}/join?token=${token}`);
  await j.getByRole("heading", { name: /الانضمام إلى جمعية رعاية/ }).waitFor(); if (shots) await j.screenshot({ path: `${shots}/flow-join.png` });
  await j.getByLabel("اسمك").fill("سعود"); await j.getByLabel("كلمة المرور").fill(PW); await btn(j, "إنشاء حسابي والانضمام").click(); await j.locator(".shell").waitFor();
  expect(await j.getByRole("link", { name: "الاشتراك والفواتير", exact: true }).count()).toBe(0);
  await j.goto(rig.base + "/admin"); await j.locator(".shell").waitFor(); expect(new URL(j.url()).pathname).toBe("/");

  const o = await enter(rig.admin); await go(o, "/admin/payments");
  await o.locator("tr", { hasText: "الأيتام" }).first().getByRole("button").click();
  await o.getByLabel("المبلغ بالريال").fill("11.75"); await o.getByLabel("السبب").fill("تعويض"); await btn(o, "تنفيذ الاسترداد").click(); await o.getByText("تم الاسترداد وصدر إشعار دائن").waitFor();
  await go(o, "/admin/customers"); await o.getByLabel("بحث").fill("الأيتام"); await o.locator("tbody tr").first().getByRole("link").click();
  await btn(o, "إيقاف الحساب").click(); await o.getByRole("dialog").getByLabel("السبب").fill("تجربة"); await o.getByRole("dialog").getByRole("button", { name: "إيقاف الحساب" }).click(); await o.locator("h1").getByText("موقوف").waitFor();
  await p.reload(); await p.getByText("هذا الحساب موقوف").waitFor();
  await btn(o, "إعادة التفعيل").click(); await o.getByRole("dialog").getByRole("button", { name: "إعادة التفعيل" }).click(); await o.locator("h1").getByText("سارٍ").waitFor();
}, 90_000);

test("الصفحات الجديدة من 320 إلى 1920 دون تجاوز أفقي", async () => {
  const acc = await connect(owner), tpl = await approvedTemplate(owner, acc.id); const { groupId } = await importRows(owner, phones(12).concat("0550000001"));
  const k = await owner.post("/api/campaigns", campaign({ numberId: acc.numbers[0].id, templateId: tpl, audience: { type: "groups", ids: [groupId] } })); await owner.post(`/api/campaigns/${k.json.id}/launch`);
  const cid = (await c.get("/api/me")).json.tenant.id, oid = (await owner.get("/api/me")).json.tenant.id;
  await owner.post(`/api/admin/customers/${oid}/grant`, { planId: "business", endsAt: Date.now() + 5 * 86_400_000, note: "حساب المالك" });
  // بيانات شهور سابقة للرسم فقط
  for (let m = 1; m < 8; m++) rig.sql(`INSERT INTO invoices SELECT 'old${m}',0,900+${m},'invoice',NULL,tenant_id,'old${m}',seller,buyer,lines,${[0, 412000, 365000, 298000, 310000, 187000, 90000, 45000][m]},15,0,'mada',issued_at-${m}*30*86400000 FROM invoices WHERE seq=1 AND live=0`);
  const inv = (await c.get("/api/billing")).json.invoices[0].id;
  const run = async (lang: "ar" | "en") => {
    const page = await enter(rig.admin, lang), wrong: string[] = [];
    for (const path of ["/", "/billing", "/settings", "/admin", "/admin/customers", `/admin/customers/${cid}`, "/admin/payments", "/admin/payments?tab=invoices", `/admin/invoices/${inv}`, "/admin/plans", "/admin/coupons", "/admin/whatsapp", "/admin/logs", "/admin/settings"]) {
      await go(page, path); await page.waitForTimeout(300);
      expect(await page.locator("html").getAttribute("dir"), path).toBe(lang === "ar" ? "rtl" : "ltr");
      const name = path === "/" ? "home" : path.replace(cid, "one").replace(inv, "one").replace(/[^a-z]/g, "");
      for (const width of [320, 390, 768, 1024, 1280, 1920]) {
        await page.setViewportSize({ width, height: 860 });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 0) wrong.push(`${path} @${width}: +${over}`);
        if (shots && ((width === 390 && lang === "ar") || width === 1280)) { await page.waitForTimeout(150); await page.screenshot({ path: `${shots}/${lang}-${width}-${name}.png`, fullPage: true }); }
      }
    }
    await page.setViewportSize({ width: 390, height: 844 }); await go(page, "/admin/settings"); await page.waitForTimeout(300);
    const box = (await page.locator(".admin-tabs [aria-selected=true]").boundingBox())!;
    if (box.x < 0 || box.x + box.width > 390) wrong.push(`${lang}: active tab hidden at ${box.x}`);
    return wrong;
  };
  expect((await Promise.all([run("ar"), run("en")])).flat()).toEqual([]);
  expect(errors).toEqual([]);
}, 120_000);
