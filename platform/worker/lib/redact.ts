/** رسائل Meta قد تذكر رقم مستلم؛ نخفي أي تسلسل يشبه رقم هاتف. */
export const redact = (s: string) => s.replace(/\+?\d[\d\s()-]{6,}\d/g, "•••");
