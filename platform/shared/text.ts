import { westernDigits } from "./phone";

/** تطبيع عربي موحّد للبحث والمطابقة: حذف التشكيل والتطويل وتوحيد صور الحروف. */
export function normalizeText(s: string): string {
  return westernDigits(s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const STOP_WORDS = new Set(
  ["ايقاف", "ايقاف الرسايل", "ايقاف الرسائل", "الغاء", "الغاء الاشتراك", "توقف", "stop", "unsubscribe", "opt out", "cancel"].map(normalizeText),
);
const START_WORDS = new Set(["اشتراك", "تفعيل", "start", "subscribe"].map(normalizeText));

/** نطابق الرسالة كاملة لا جزءاً منها حتى لا تُفهم جملة عادية على أنها طلب إيقاف. */
export function optIntent(text: string): "stop" | "start" | null {
  const t = normalizeText(text).replace(/[.!؟?،,]/g, "").trim();
  if (STOP_WORDS.has(t)) return "stop";
  if (START_WORDS.has(t)) return "start";
  return null;
}
