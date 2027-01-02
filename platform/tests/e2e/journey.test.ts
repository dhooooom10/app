import type { Browser, BrowserContext, Page } from "playwright";
import { afterAll, beforeAll, expect, test } from "vitest";
import writeXlsx from "write-excel-file/node";
import { boot, until, type Rig } from "../integration/harness";
import { launch, shots } from "./browser";

// متصفح حقيقي فوق خادم حقيقي. SHOTS=مجلد يحفظ لقطات لكل خطوة.
let rig: Rig, browser: Browser, ctx: BrowserContext, page: Page;
const problems: string[] = [];
const shot = async (name: string) => { if (shots) { await page.waitForTimeout(450); await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); } };

beforeAll(async () => {
  rig = await boot(8840);
  browser = await launch();
  ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, locale: "ar-SA", timezoneId: "Asia/Riyadh", acceptDownloads: true });
  page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  page.on("console", (m) => { if (m.type() === "error" && !/status of (400|401|409|422)/.test(m.text())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
}, 90_000);
afterAll(async () => { await browser?.close(); rig?.stop(); });

test("الرحلة كاملة: تسجيل ← ربط ← استيراد ← رسالة ← حملة ← نتائج", async () => {
  await page.goto(rig.base);
  await page.getByRole("heading", { level: 1, name: /أرسل رسائلك إلى جمهورك/ }).waitFor();
  await page.locator("article", { hasText: "النمو" }).getByText("149").waitFor(); // الأسعار من الخادم
  await shot("01-landing");
  await page.getByRole("link", { name: "ابدأ الآن" }).first().click();
  await page.getByLabel("اسمك").fill("نورة العتيبي");
  await page.getByLabel("اسم الجهة").fill("شركة الأفق");
  await page.getByLabel("البريد الإلكتروني").fill("owner@example.test");
  await page.getByLabel("كلمة المرور").fill("correct horse battery");
  await shot("02-register");
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await page.getByText("4 خطوات تفصلك").waitFor();
  // اللوحة كاملة من أول دخول، بأصفار صريحة لا بأرقام مثال
  await page.getByText("يبدأ الرسم من أول رسالة ترسلها").waitFor();
  expect(new Set(await page.locator(".kpis dd .num, .steps-bars dd .num:first-child").allInnerTexts())).toEqual(new Set(["0"]));
  expect(await page.locator(".chart .col").count()).toBe(0);
  await shot("03-onboarding");
  const token = await until(async () => rig.log().match(/\[mail:verify_email\] \S*token=(\S+)/)?.[1]);
  await page.goto(`${rig.base}/verify?token=${token}`);
  await page.getByText("تم تأكيد بريدك").waitFor();
  await page.getByRole("link", { name: "المتابعة" }).click();

  // الربط
  await page.getByRole("link", { name: "ربط الرقم" }).first().click();
  await shot("04-whatsapp-empty");
  const popup = page.waitForEvent("popup");
  await page.getByRole("button", { name: "ربط حساب واتساب" }).click();
  await (await popup).locator("button").first().click();
  await page.getByText("جاهز للإرسال").waitFor();
  await shot("05-whatsapp");

  // الاستيراد: 6 صحيحة، وواحد غير صحيح، وواحد مكرر، وواحد ناقص
  const rows = [["الاسم", "رقم الجوال", "الموعد"], ["سارة القحطاني", "0551234567", "الأحد"], ["خالد", "٠٥٥٢٢٢٣٣٣٣", "الاثنين"], ["منى", "966553330001", "الأحد"], ["فهد", "+966 55 444 0002", "الأحد"], ["", 559876543, "الأحد"], ["ريم", "0555556666", ""], ["خطأ", "12345", "الأحد"], ["مكرر", "0551234567", "الأحد"], ["ناقص", "", "الأحد"]];
  const buffer = await writeXlsx(rows.map((r) => r.map((value) => ({ value: value as string, type: (typeof value === "number" ? Number : String) as StringConstructor })))).toBuffer();
  await page.goto(`${rig.base}/contacts/import`);
  await shot("06-import");
  await page.locator("input[type=file]").setInputFiles({ name: "ضيوف الافتتاح.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer });
  await expect.poll(() => page.locator(".map-row select").evaluateAll((s) => s.map((x) => (x as HTMLSelectElement).value))).toEqual(["name", "phone", "field"]);
  await shot("07-map");
  await page.getByRole("button", { name: "فحص الأرقام" }).click();
  await page.getByText("نتيجة الفحص").waitFor();
  expect(await page.locator(".figs dd").allInnerTexts()).toEqual(["6", "1", "1", "1"]);
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "تنزيل التقرير" }).click();
  expect((await dl).suggestedFilename()).toContain(".xlsx");
  await page.getByLabel(/أقر بأن/).check();
  await page.getByLabel("مصدر الموافقة").fill("نموذج التسجيل في الموقع");
  await shot("08-review");
  await page.getByRole("button", { name: /^استيراد/ }).click();
  await page.getByText("حفظنا").waitFor();
  await shot("09-imported");
  await page.getByRole("link", { name: "عرض القائمة" }).click();
  await page.getByText("سارة القحطاني").waitFor();
  await shot("10-contacts");

  // الرسالة
  await page.goto(`${rig.base}/messages/new`);
  await page.getByLabel("عنوان داخلي").fill("دعوة افتتاح الفرع");
  const body = page.getByRole("textbox", { name: "نص الرسالة" });
  await body.fill("مرحباً {{name}}،\nندعوك لحضور افتتاح فرعنا الجديد يوم ");
  await body.press("End");
  await page.getByRole("button", { name: "بيانات المستلم" }).click();
  await shot("11-editor-menu");
  await page.getByRole("button", { name: /الموعد/ }).click();
  await body.press("Control+End");
  await body.pressSequentially(". نسعد بحضورك 🌟");
  await shot("12-editor");
  await page.getByRole("button", { name: "إرسال للاعتماد" }).click();
  await page.getByText("معتمدة").first().waitFor();
  await shot("13-approved");

  // حملة تجريبية
  await page.goto(`${rig.base}/campaigns/new`);
  await page.getByLabel("اسم الحملة").fill("دعوة الافتتاح (تجريبية)");
  await shot("14-step1");
  const next = page.getByRole("button", { name: "التالي" });
  await next.click();
  await page.getByText("مجموعة محفوظة").click();
  await page.locator("tbody").getByText("ضيوف الافتتاح").click();
  await page.getByText("ستصل إلى").waitFor();
  await shot("15-step2");
  await next.click();
  await page.getByRole("group", { name: "الرسائل المعتمدة" }).getByRole("button").first().click();
  await page.getByLabel("{{date}}").selectOption({ label: "الموعد" });
  await page.getByLabel("بديل عند غياب البيانات").first().fill("ضيفنا الكريم");
  await page.getByLabel("بديل عند غياب البيانات").nth(1).fill("الأحد");
  await shot("16-step3");
  await next.click();
  await page.getByText("تجريبية", { exact: true }).click();
  await shot("17-step4");
  await page.getByRole("button", { name: "فحص الحملة" }).click();
  await page.getByText("الحملة جاهزة للإطلاق").waitFor();
  await shot("18-step5");
  await page.getByRole("button", { name: "إطلاق الحملة" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "إطلاق الآن" }).click();
  await page.getByText("انطلقت حملتك").waitFor(); await shot("18b-launched");
  await page.getByText("اكتملت").first().waitFor({ timeout: 30_000 });
  await page.getByText("لماذا فشلت؟").waitFor();
  await page.waitForTimeout(2500);
  await shot("19-report");
  const to = rig.sim.sent.map((s: any) => s.to);
  expect(new Set(to).size).toBe(to.length); // لا تكرار
  const texts = JSON.stringify(rig.sim.sent.map((s: any) => s.payload));
  expect(texts).toContain("سارة القحطاني"); expect(texts).toContain("ضيفنا الكريم");
  const x = page.waitForEvent("download");
  await page.getByRole("button", { name: "تصدير إلى Excel" }).click();
  expect((await x).suggestedFilename()).toContain("دعوة الافتتاح");

  // التجريبية تتحول إلى مسودة فعلية
  await page.getByRole("button", { name: "إنشاء الحملة الفعلية" }).click();
  await page.waitForURL(/\/edit$/);
  await expect.poll(() => page.getByLabel("اسم الحملة").inputValue()).toBe("دعوة الافتتاح");
  await page.goto(rig.base);
  await page.getByText("أداء الحملات").waitFor();
  await expect.poll(async () => (await page.locator(".kpis dd .num").allInnerTexts()).slice(0, 4)).toEqual(["1", "6", "4", "2"]); // حملة، 6 محاولات: 4 سُلّمت و2 فشلت
  await shot("20-dashboard");
  await page.goto(`${rig.base}/campaigns`); await page.locator("tbody tr").first().waitFor(); await shot("21-campaigns");
  await page.goto(`${rig.base}/messages`); await page.locator(".msg-card").first().waitFor(); await shot("22-messages");
  await page.goto(`${rig.base}/settings`); await page.getByText("سجل العمليات").waitFor(); await shot("23-settings");
}, 180_000);

test("الحوارات والتحكم بالحملة من الجوال", async () => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${rig.base}/contacts`);
  await page.getByRole("button", { name: "إضافة جهة" }).click();
  await page.getByLabel("رقم الجوال").fill("123");
  await page.getByLabel(/وافق على استلام/).check();
  await page.getByLabel("مصدر الموافقة").fill("طلب مباشر");
  await page.getByRole("dialog").getByLabel("الاسم").fill("هند");
  await shot("30-add-contact");
  await page.getByRole("button", { name: "حفظ" }).click();
  await page.locator(".toast, [role=status], [role=alert]").filter({ hasText: /رقم/ }).first().waitFor();
  await page.getByLabel("رقم الجوال").fill("0551112222");
  await page.getByRole("button", { name: "حفظ" }).click();
  await page.getByText("هند").waitFor();
  // المعاينة على الجوال
  await page.goto(`${rig.base}/messages/new`);
  await page.getByRole("button", { name: "معاينة على الجوال" }).click();
  await page.getByRole("dialog").getByText("إيقاف الرسائل").waitFor(); await shot("31-preview-dialog");
  // حملة أكبر: إيقاف ثم استكمال ثم إلغاء
  await page.evaluate(async () => {
    const j = async (p: string, b: unknown) => (await fetch("/api" + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) })).json();
    const imp = await j("/imports", { fileName: "كبير", newGroup: "قائمة كبيرة", consent: { source: "نموذج", at: Date.now() - 1000 } });
    await j(`/imports/${imp.id}/rows`, { rows: Array.from({ length: 300 }, (_, k) => ({ phone: String(966561000100 + k), name: "ضيف " + k, org: "", email: "", fields: {} })) });
  });
  await page.goto(`${rig.base}/campaigns`);
  await page.locator("a[href$='/edit']").first().click();
  await page.getByLabel("اسم الحملة").waitFor();
  await page.getByRole("button", { name: "التالي" }).click();
  await page.getByText("مجموعة محفوظة").click();
  await page.locator("tbody").getByText("قائمة كبيرة").click();
  await page.getByRole("button", { name: "التالي" }).click();
  await page.getByText("من أين تأتي البيانات؟").waitFor();
  await page.getByRole("button", { name: "التالي" }).click();
  await page.getByRole("button", { name: "فحص الحملة" }).click();
  await page.getByText("الحملة جاهزة للإطلاق").waitFor(); await shot("32-review-mobile");
  await page.getByRole("button", { name: "إطلاق الحملة" }).click();
  await page.getByRole("button", { name: "إطلاق الآن" }).click();
  await page.getByText(/عولج/).waitFor(); await shot("33-running");
  await page.getByRole("button", { name: "إيقاف مؤقت" }).click();
  await page.getByRole("button", { name: "استكمال الإرسال" }).waitFor();
  await page.waitForTimeout(1500); const at = rig.sim.sent.length; await page.waitForTimeout(2000);
  expect(rig.sim.sent.length).toBe(at);
  await page.getByRole("button", { name: "استكمال الإرسال" }).click();
  await expect.poll(() => rig.sim.sent.length, { timeout: 10_000 }).toBeGreaterThan(at);
  await page.getByRole("button", { name: "إلغاء الحملة" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "إلغاء الحملة" }).click();
  await page.getByText("ملغاة").or(page.getByText("أُلغيت")).or(page.getByText("ألغيت")).first().waitFor(); await shot("34-cancelled");
}, 90_000);

test("داخل الحملة: استيراد ملف جديد، ثم جدولة وتغيير الموعد وتعديل", async () => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const next = page.getByRole("button", { name: "التالي" }), cell = (value: string) => ({ value, type: String });
  await page.goto(`${rig.base}/campaigns/new`);
  await page.getByLabel("اسم الحملة").fill("تذكير بالموعد"); await next.click();
  await page.getByRole("button", { name: /استيراد ملف جديد/ }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "عملاء جدة.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: await writeXlsx([["الاسم", "الجوال"], ["ليلى", "0567771111"], ["عمر", "0567772222"]].map((r) => r.map(cell))).toBuffer() });
  await page.getByRole("button", { name: "فحص الأرقام" }).click();
  await page.getByLabel(/أقر بأن/).check(); await page.getByLabel("مصدر الموافقة").fill("المتجر"); await shot("40-inline-import");
  await page.getByRole("button", { name: /^استيراد/ }).last().click();
  await page.getByText("ستصل إلى").waitFor(); // عدنا إلى الخطوة والقائمة مختارة
  expect(await page.locator("tbody tr", { hasText: "عملاء جدة" }).getByRole("checkbox").isChecked()).toBe(true);
  await next.click(); await page.getByRole("group", { name: "الرسائل المعتمدة" }).getByRole("button").first().click();
  await page.getByLabel("بديل عند غياب البيانات").first().fill("عميلنا"); await page.getByLabel("{{date}}").selectOption({ label: "الموعد" }); await page.getByLabel("بديل عند غياب البيانات").nth(1).fill("الأحد"); await next.click();
  await page.getByText("في موعد لاحق").click();
  const day = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  await page.locator("input[type=datetime-local]").fill(`${day(3)}T11:00`); await shot("41-schedule");
  await page.getByRole("button", { name: "فحص الحملة" }).click();
  await page.getByText("تكلفة الرسائل لدى Meta").waitFor(); await shot("42-review");
  await page.getByRole("button", { name: /جدولة/ }).last().click(); await page.getByRole("dialog").getByRole("button", { name: "تأكيد الجدولة" }).click();
  await page.getByRole("button", { name: "تغيير الموعد" }).click();
  await page.getByLabel("التاريخ والوقت").fill(`${day(5)}T12:30`); await page.getByRole("button", { name: "حفظ الموعد" }).click();
  await page.getByText("تغيّر الموعد").waitFor(); await page.getByText(/12:30/).first().waitFor(); await shot("43-scheduled");
  await page.getByRole("button", { name: "تعديل الحملة" }).click(); await page.waitForURL(/\/edit$/);
  await expect.poll(() => page.getByLabel("اسم الحملة").inputValue()).toBe("تذكير بالموعد");
}, 70_000);

test("المساعد يعبّئ المحرر ولا يرسل، ويبقى زر الإيقاف", async () => {
  await page.goto(`${rig.base}/messages/new`);
  await page.getByRole("button", { name: "ساعدني في الكتابة" }).click();
  await page.getByLabel("ما هدف رسالتك؟").fill("أريد دعوة العملاء لحضور افتتاح فرع جديد"); await page.getByRole("button", { name: "اقترح رسالة" }).click();
  await page.getByRole("button", { name: "رسمية" }).click(); await shot("44-assistant");
  await page.getByRole("button", { name: "استخدام في المحرر" }).click();
  expect((await page.getByRole("textbox", { name: "نص الرسالة" }).inputValue()).length).toBeGreaterThan(20);
  expect(await page.getByLabel("عنوان داخلي").inputValue()).not.toBe("");
  await page.locator(".phone").getByText("إيقاف الرسائل").waitFor(); await shot("45-assistant-used");
}, 40_000);

test("ملف Excel من 5,000 صف من المتصفح", async () => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const cell = (value: string) => ({ value, type: String });
  const buffer = await writeXlsx([["الاسم", "الجوال", "الفرع"].map(cell), ...Array.from({ length: 5000 }, (_, k) => [`عميل ${k}`, k % 100 === 99 ? "خطأ" : `05${70_000_000 + k}`, "الرياض"].map(cell))]).toBuffer();
  await page.goto(`${rig.base}/contacts/import`);
  const t = Date.now();
  await page.locator("input[type=file]").setInputFiles({ name: "عملاء.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer });
  await page.getByRole("button", { name: "فحص الأرقام" }).click();
  await page.getByText("نتيجة الفحص").waitFor();
  expect((await page.locator(".figs dd").allInnerTexts()).slice(0, 2)).toEqual(["4,950", "50"]);
  await page.getByRole("button", { name: /^استيراد/ }).click();
  await page.getByText("جديدة: 4,950").waitFor({ timeout: 40_000 });
  console.log("xlsx 5000 end to end:", Date.now() - t, "ms");
}, 70_000);

test("لا أخطاء في وحدة تحكم المتصفح", () => { expect(problems).toEqual([]); });

test("ملف كما يصل من العميل: عنوان فوق الأعمدة ووقت ورقم دولي مشكوك فيه، وانقطاع أثناء الحفظ", async () => {
  const S = (value: string) => ({ value, type: String }), many = Array.from({ length: 700 }, (_, k) => [S(`ضيف ${k}`), S(`05${64_000_000 + k}`), null]);
  const buffer = await writeXlsx([[S("كشف المدعوين")], [], [S("الاسم"), S("الجوال"), S("الوقت")],
    [S("سلمى"), S("0561110001"), { value: new Date(Date.UTC(1899, 11, 31, 10, 30)), type: Date, format: "hh:mm" }], [], [S("خطأ"), S("5512345678")], [S("ناصر"), S("971501234567")], ...many] as any).toBuffer();
  await page.goto(`${rig.base}/contacts/import`);
  await page.locator("input[type=file]").setInputFiles({ name: "كشف.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer });
  await expect.poll(() => page.locator(".map-row select").evaluateAll((s) => s.map((x) => (x as HTMLSelectElement).value))).toEqual(["name", "phone", "field"]);
  expect(await page.locator(".map-row").nth(2).innerText()).toContain("10:30");
  await page.getByRole("button", { name: "فحص الأرقام" }).click();
  await page.getByText("أرقام تبدو دولية وكُتبت دون علامة +").waitFor(); await shot("50-foreign");
  expect(await page.locator(".figs dd").first().innerText()).toBe("701");
  await page.getByLabel("هي أرقام دولية صحيحة، استوردها").check();
  await expect.poll(async () => Number((await page.locator(".figs dd").first().innerText()).replace(/\D/g, ""))).toBeGreaterThan(701);
  await page.getByLabel("هي أرقام دولية صحيحة، استوردها").uncheck();
  let calls = 0; await page.route("**/api/imports/*/rows", (r) => (++calls === 2 ? r.abort() : r.continue()));
  const save = page.getByRole("button", { name: /^استيراد/ });
  await save.click(); await page.getByText(/حفظنا 50 من 701/).waitFor(); await shot("51-stopped");
  await save.click(); await page.getByText("جديدة: 701").waitFor();
  expect(rig.sql("SELECT COUNT(*) n FROM imports WHERE file_name='كشف.xlsx'")[0].n).toBe(1);
}, 60_000);

test("رابط التأكيد من جهاز بلا جلسة: يدخل ثم يكتمل", async () => {
  const c = rig.client(), email = "late@example.test"; await c.post("/api/auth/register", { name: "متأخر", org: "جهة", email, password: "correct horse battery", kind: "company", locale: "ar" });
  const token = await until(async () => [...rig.log().matchAll(/\[mail:verify_email\] \S*token=(\S+)/g)].at(-1)?.[1]);
  await until(async () => !(await c.get("/api/me")).json.user.emailVerified && token);
  const x = await browser.newContext({ locale: "ar-SA" }), p = await x.newPage();
  await p.goto(`${rig.base}/verify?token=${token}`); await p.getByText("ادخل بحسابك لإكمال تأكيد البريد.").waitFor();
  await p.getByLabel("البريد الإلكتروني").fill(email); await p.getByLabel("كلمة المرور", { exact: true }).fill("correct horse battery"); await p.locator("form button[type=submit]").click();
  await p.getByText("تم تأكيد بريدك.").waitFor(); await x.close();
}, 40_000);
