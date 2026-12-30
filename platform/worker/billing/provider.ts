import type { AppEnv } from "../env";
import { moyasar } from "./moyasar";

/** ما تحتاجه المنصة من أي بوابة. إضافة بوابة أخرى تعني تنفيذ هذه الواجهة فقط. */
export interface ProviderPayment { id: string; status: "paid" | "failed" | "pending" | "refunded" | "voided"; amount: number; refunded: number; method: string; message: string; createdAt: number }
export interface ProviderInvoice { ref: string; url: string; status: "open" | "paid" | "closed"; amount: number; currency: string; orderId: string | null; payments: ProviderPayment[] }
export interface PaymentProvider {
  name: string;
  /** null: غير مهيأة. */
  mode(env: AppEnv): "live" | "test" | null;
  create(env: AppEnv, o: { orderId: string; tenantId: string; amount: number; description: string; successUrl: string; backUrl: string; expiresAt: number }): Promise<ProviderInvoice>;
  fetch(env: AppEnv, ref: string): Promise<ProviderInvoice>;
  cancel(env: AppEnv, ref: string): Promise<void>;
  refund(env: AppEnv, paymentId: string, amount: number): Promise<void>;
  /** يتحقق من صدق الإشعار ويعيد مرجع الفاتورة. الإشعار تنبيه فقط، والحالة تُقرأ من البوابة. */
  webhook(env: AppEnv, body: any): { ref: string | null; note?: string } | null;
}
export const provider: PaymentProvider = moyasar;

export class PaymentError extends Error {
  /** ambiguous: لا نعرف هل نُفّذ الطلب (انقطاع أو خطأ خادم). */
  constructor(message: string, public ambiguous: boolean, public status = 0) { super(message); }
}
