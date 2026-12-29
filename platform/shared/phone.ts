import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/max";

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;

export function westernDigits(s: string): string {
  return s.replace(ARABIC_DIGITS, (d) => {
    const c = d.charCodeAt(0);
    return String(c >= 0x06f0 ? c - 0x06f0 : c - 0x0660);
  });
}

/** يعيد الرقم بصيغة E.164 دون علامة + أو null إن لم يكن صالحاً. */
export function normalizePhone(raw: unknown, country: string): string | null {
  let s = westernDigits(String(raw ?? "")).replace(/[^\d+]/g, "");
  if (s.length < 7 || s.length > 20) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  // Excel يحذف الصفر البادئ وعلامة + عند حفظ الأرقام كقيم عددية؛ نجرّب التفسير المحلي ثم الدولي.
  const local = parsePhoneNumberFromString(s, country as CountryCode);
  if (local?.isValid()) return local.number.slice(1);
  if (!s.startsWith("+")) {
    const intl = parsePhoneNumberFromString("+" + s);
    if (intl?.isValid()) return intl.number.slice(1);
  }
  return null;
}

export function formatPhone(e164: string): string {
  return parsePhoneNumberFromString("+" + e164)?.formatInternational() ?? "+" + e164;
}
