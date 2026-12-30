import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;

export function westernDigits(s: string): string {
  return s.replace(ARABIC_DIGITS, (d) => {
    const c = d.charCodeAt(0);
    return String(c >= 0x06f0 ? c - 0x06f0 : c - 0x0660);
  });
}

/** guessed: رقم دولي كُتب دون + أو 00، ففُهم من طوله وبدايته. قد يكون رقماً محلياً فيه خطأ، فيراه العميل قبل حفظه. */
export interface PhoneInfo { phone: string; country: string; guessed: boolean; noWhatsapp: boolean }
export function readPhone(raw: unknown, country: string): PhoneInfo | null {
  const text = westernDigits(String(raw ?? ""));
  if (/\p{L}/u.test(text)) return null; // «جوال 2: 055…» يختلط فيه رقم الترتيب برقم الهاتف
  let s = text.replace(/[^\d+]/g, "");
  if (s.length < 7 || s.length > 20) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  // Excel يحذف الصفر البادئ وعلامة + عند حفظ الأرقام كقيم عددية؛ نجرّب التفسير المحلي ثم الدولي.
  let p = parsePhoneNumberFromString(s, country as CountryCode), guessed = false;
  if (!p?.isValid() && !s.startsWith("+")) { p = parsePhoneNumberFromString("+" + s); guessed = p?.country !== country; }
  if (!p?.isValid()) return null;
  // الهاتف الثابت والأرقام الموحدة والمجانية نادراً ما يكون عليها واتساب
  return { phone: p.number.slice(1), country: p.country ?? "", guessed, noWhatsapp: ["FIXED_LINE", "UAN", "TOLL_FREE", "SHARED_COST", "PREMIUM_RATE"].includes(p.getType() ?? "") };
}
/** يعيد الرقم بصيغة E.164 دون علامة + أو null إن لم يكن صالحاً. */
export const normalizePhone = (raw: unknown, country: string): string | null => readPhone(raw, country)?.phone ?? null;
