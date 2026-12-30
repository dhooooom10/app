import { BRAND } from "../../shared/brand";
import type { AppEnv } from "../env";

const COPY = {
  verify_email: {
    ar: [`تأكيد بريدك في ${BRAND.ar}`, "اضغط الزر لتأكيد بريدك الإلكتروني.", "تأكيد البريد"],
    en: [`Confirm your email for ${BRAND.en}`, "Use the button below to confirm your email address.", "Confirm email"],
  },
  reset_password: {
    ar: ["إعادة تعيين كلمة المرور", "طُلب تعيين كلمة مرور جديدة لحسابك. إن لم تطلب ذلك فتجاهل الرسالة. الرابط صالح لساعة واحدة.", "تعيين كلمة مرور جديدة"],
    en: ["Reset your password", "A new password was requested for your account. Ignore this email if it wasn't you. The link is valid for one hour.", "Set a new password"],
  },
} as const;

export const sendMail = (env: AppEnv, to: string, locale: string, kind: keyof typeof COPY, url: string) => notice(env, to, locale, kind, COPY[kind][locale === "en" ? "en" : "ar"], url);

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!).replace(/\n/g, "<br>");
export async function notice(env: AppEnv, to: string, locale: string, kind: string, [subject, text, cta]: readonly [string, string, string], url: string) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) {
    // لا نسجل الرابط إلا محلياً: ظهوره في سجلات الإنتاج يعادل تسريب صلاحية الدخول.
    if (new URL(env.APP_URL).hostname === "localhost") console.log(`[mail:${kind}] ${url}`);
    else console.error("mail_not_configured");
    return;
  }
  const dir = locale === "en" ? "ltr" : "rtl";
  const html = `<div dir="${dir}" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.7;color:#13211c"><p>${esc(text)}</p><p><a href="${url}" style="display:inline-block;background:#067a57;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none">${esc(cta)}</a></p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to, subject, html, text: `${text}\n${url}` }),
  });
  if (!r.ok) console.error("mail_failed", r.status);
}
