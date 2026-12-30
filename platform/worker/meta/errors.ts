export type Action =
  | "retry"        // خطأ مؤقت: أعد المحاولة لاحقاً لهذا المستلم
  | "fail"         // فشل نهائي لهذا المستلم
  | "suppress"     // المستلم لا يريد رسائلنا: فشل + قائمة المنع
  | "pause";       // مشكلة على مستوى الحملة أو الحساب: أوقف الحملة وأعد الرسالة إلى الطابور

const RETRY = new Set([1, 2, 4, 80007, 130429, 131000, 131016, 131056, 131057, 133004]);
const SUPPRESS = new Set([131050, 130403]);
const PAUSE = new Set([
  0, 3, 10, 100, 190, 200, 368,
  131005, 131008, 131009, 131031, 131042, 131045, 131048, 131063, 131064,
  132000, 132001, 132007, 132012, 132015, 132016, 133010, 134100, 134101,
]);
/** أخطاء تعني أن الربط نفسه تعطّل. */
const REAUTH = new Set([0, 10, 190, 200, 131005]);
const RESTRICTED = new Set([368, 131031]);
/** تُستبعد من مؤشر الفشل الخطِر لأنها قرار توزيع من Meta وليست دليلاً على قائمة رديئة. */
export const BENIGN = [131049, 131066, 130472];

/** أخطاء في قيم المتغيرات: تخص المستلم إن قُبلت رسائل غيره من الحملة نفسها، وإلا فالقالب نفسه معطوب. */
export const PARAMS = new Set([131008, 131009, 132012]);

export function classify(code: number): Action {
  if (SUPPRESS.has(code)) return "suppress";
  if (RETRY.has(code)) return "retry";
  if (PAUSE.has(code) || (code >= 200 && code <= 299)) return "pause";
  return "fail";
}
export function accountStatusFor(code: number): "needs_reauth" | "restricted" | null {
  if (REAUTH.has(code) || (code >= 200 && code <= 299)) return "needs_reauth";
  if (RESTRICTED.has(code)) return "restricted";
  return null;
}
export const MAX_ATTEMPTS = 5;
/** توصي Meta بالانتظار 4^X ثانية، مع تشتيت بسيط حتى لا تتزامن المحاولات. */
export const backoff = (attempt: number) => 4 ** attempt * 1000 * (0.9 + Math.random() * 0.2);
