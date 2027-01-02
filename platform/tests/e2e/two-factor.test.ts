import { afterAll, beforeAll, expect, test } from "vitest";
import type { Browser } from "playwright";
import { totpAt } from "../../worker/lib/totp";
import { boot, until, type Rig } from "../integration/harness";
import { launch, shots } from "./browser";

let rig: Rig, browser: Browser;
beforeAll(async () => { rig = await boot(8846, { invited: "pilot@example.test" }); browser = await launch(); }, 90_000);
afterAll(async () => { await browser?.close(); rig?.stop(); });

test("مدعو يسجل، ويفعّل التحقق بخطوتين، ثم يدخل بالرمز", async () => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar-SA" })).newPage();
  page.setDefaultTimeout(15_000);
  const shot = async (n: string) => { if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/2fa-${n}.png` }); } };
  await page.goto(`${rig.base}/register`);
  await page.getByText("لمن دُعي فقط").waitFor(); await shot("1-register");
  await page.getByLabel("اسمك").fill("نورة"); await page.getByLabel("اسم الجهة").fill("الأفق");
  await page.getByLabel("البريد الإلكتروني").fill("other@example.test"); await page.getByLabel("كلمة المرور").fill("correct horse battery");
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await page.getByRole("alert").getByText("لمن دُعي فقط").waitFor();
  await page.getByLabel("البريد الإلكتروني").fill("pilot@example.test");
  await page.getByRole("button", { name: "إنشاء الحساب" }).click();
  await page.getByText("خطوات تفصلك").waitFor();
  // لا يُفعّل قبل تأكيد البريد
  await page.goto(`${rig.base}/settings`);
  await page.getByRole("button", { name: "تفعيل", exact: true }).click();
  await page.getByRole("dialog").getByLabel("كلمة المرور").fill("correct horse battery"); await page.getByRole("dialog").getByRole("button", { name: "متابعة" }).click();
  await page.getByText("أكّد بريدك").last().waitFor(); await shot("2-unverified");
  await page.goto(`${rig.base}/verify?token=${await until(async () => rig.log().match(/\[mail:verify_email\] \S*token=(\S+)/)?.[1])}`);
  await until(async () => rig.sql("SELECT email_verified_at v FROM users")[0].v);
  await page.goto(`${rig.base}/settings`);
  await page.getByRole("button", { name: "تفعيل", exact: true }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("كلمة المرور").fill("correct horse battery"); await dlg.getByRole("button", { name: "متابعة" }).click();
  const secret = (await dlg.locator(".key2").innerText()).replace(/\s/g, ""), at = (d = 0) => totpAt(secret, Math.floor(Date.now() / 30_000) + d);
  await shot("2-scan");
  await dlg.getByLabel("رمز التحقق").fill(at(-1)); await dlg.getByRole("button", { name: "تفعيل" }).click();
  await dlg.getByText("تظهر هذه الرموز مرة واحدة").waitFor(); expect(await dlg.locator(".codes2 li").count()).toBe(8); await shot("3-codes");
  await dlg.getByRole("button", { name: "حفظتها" }).click();
  await page.getByText("مفعّل", { exact: true }).waitFor();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.context().clearCookies();
  await page.goto(`${rig.base}/login`);
  await page.getByLabel("البريد الإلكتروني").fill("pilot@example.test"); await page.getByLabel("كلمة المرور").fill("correct horse battery");
  await page.getByRole("button", { name: "دخول" }).click();
  await page.getByLabel("رمز التحقق").fill(at(1)); await shot("4-login");
  await page.getByRole("button", { name: "دخول" }).click();
  await page.getByText("خطوات تفصلك").waitFor();
});
