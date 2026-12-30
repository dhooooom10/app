export type Period = "month" | "year";
export interface PlanLimits { users: number; numbers: number; contacts: number; messages_per_month: number; campaigns_per_month: number | null; storage_mb: number; scheduling: boolean; ai_per_month: number }
export interface Plan { id: string; nameAr: string; nameEn: string; descriptionAr: string; descriptionEn: string; priceMonth: number | null; priceYear: number | null; public: boolean; active: boolean; sort: number; limits: PlanLimits; isFree: boolean }
export type SubState = "free" | "active" | "grace" | "expired";
export interface Subscription { id: string; planId: string; planAr: string; planEn: string; period: string; startsAt: number; endsAt: number; status: string; amount: number; granted: boolean }
export interface Quote { planId: string; period: Period; kind: "new" | "renew" | "upgrade" | "change"; list: number; discount: number; credit: number; total: number; vatRate: number; vat: number; coupon: string | null; startsAt: number; endsAt: number }
export interface Seller { nameAr: string; nameEn: string; vatNumber: string; crNumber: string; address: string; supportEmail: string; vatRate: number }
export interface Invoice { id: string; number: string; type: "invoice" | "credit_note"; relatedNumber: string | null; seller: Seller; buyer: { name: string; vatNumber: string; address: string }; lines: { ar: string; en: string; amount: number }[]; total: number; vatRate: number; vat: number; method: string; issuedAt: number; live: boolean }

/** أقل مبلغ تقبله البوابة: ريال واحد. */
export const MIN_CHARGE = 100;

/** يضيف شهراً أو سنة ميلادية. 31 يناير + شهر = آخر يوم من فبراير. */
export function addPeriod(t: number, p: Period) {
  const d = new Date(t), day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + (p === "year" ? 12 : 1));
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}
/** الضريبة المشمولة داخل مبلغ إجمالي. */
export const vatInside = (total: number, rate: number) => (rate ? Math.round((total * rate) / (100 + rate)) : 0);

export const discountOf = (c: { kind: string; value: number }, list: number) =>
  Math.min(list, c.kind === "percent" ? Math.round((list * c.value) / 100) : c.value);

/** قيمة ما لم يُستخدم من المدة الحالية. */
export function unusedCredit(s: { amount: number; startsAt: number; endsAt: number }, now: number) {
  const left = Math.max(0, Math.min(1, (s.endsAt - now) / (s.endsAt - s.startsAt)));
  return Math.floor(s.amount * left);
}
/** ما يُدفع فعلاً. null إذا كان الرصيد أكبر من السعر. ما دون الريال يُعفى لأن البوابة لا تقبله. */
export function payable(list: number, discount: number, credit: number): number | null {
  const v = list - discount - credit;
  return v < 0 ? (credit ? null : 0) : v < MIN_CHARGE ? 0 : v;
}
/** محتوى رمز الاستجابة للفاتورة المبسطة (المرحلة الأولى لهيئة الزكاة): خمسة حقول TLV ثم Base64. */
export function zatcaQr(f: { seller: string; vatNumber: string; issuedAt: number; total: number; vat: number }) {
  const enc = new TextEncoder(), out: number[] = [];
  [f.seller, f.vatNumber, new Date(f.issuedAt).toISOString().replace(/\.\d+/, ""), (f.total / 100).toFixed(2), (f.vat / 100).toFixed(2)]
    .forEach((v, k) => { const b = enc.encode(v).slice(0, 255); out.push(k + 1, b.length, ...b); });
  return btoa(String.fromCharCode(...out));
}
/** رقم ضريبي سعودي: 15 رقماً يبدأ وينتهي بالرقم 3. */
export const isVatNumber = (s: string) => /^3\d{13}3$/.test(s);
export const normalizeCode = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");
