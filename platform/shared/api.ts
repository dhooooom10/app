import type { Button, HeaderType } from "./template";

export type Role = "owner" | "admin" | "operator" | "viewer";
export type VarSource = { type: "field"; key: string; fallback: string } | { type: "text"; value: string };
export type VarMap = Record<string, VarSource>;
export type Audience =
  | { type: "none" }
  | { type: "all" }
  | { type: "groups"; ids: string[] }
  | { type: "contacts"; ids: string[] };

export interface Me {
  user: { id: string; name: string; email: string; locale: string; emailVerified: boolean; twoFactor: boolean };
  tenant: { id: string; name: string; kind: string; country: string; timezone: string; status: string };
  role: Role;
  platformAdmin: boolean;
  plan: { nameAr: string; nameEn: string; state: "free" | "active" | "grace" | "expired"; endsAt: number | null; scheduling: boolean };
}
export interface WaNumber {
  id: string; accountId: string; displayPhone: string; verifiedName: string; nameStatus: string | null;
  quality: string | null; status: string | null; isOnBizApp: boolean; label: string; syncedAt: number | null;
}
export interface WaAccount {
  id: string; wabaId: string; name: string | null; status: string; statusReason: string | null;
  limitTier: string | null; expiresAt: number | null; numbers: WaNumber[];
}
export interface Template {
  id: string; accountId: string | null; name: string | null; title: string; language: string;
  category: "MARKETING" | "UTILITY"; status: string; reason: string | null; named: boolean; supported: boolean;
  headerType: HeaderType; headerText: string; headerMediaId: string | null; body: string; footer: string;
  buttons: Button[]; examples: Record<string, string>; updatedAt: number;
}
export interface Contact {
  id: string; phone: string; name: string; email: string; org: string; fields: Record<string, string>;
  consent: "granted" | "none" | "revoked"; consentSource: string | null; consentAt: number | null;
  suppressed: boolean; groupIds: string[]; createdAt: number;
}
export interface Group { id: string; name: string; origin: string; count: number }
export interface Counts {
  total: number; pending: number; accepted: number; delivered: number; read: number; failed: number; attempted: number;
  unknown: number; skipped: number; cancelled: number; replied: number; stopped: number;
}
export interface Campaign {
  id: string; name: string; description: string; numberId: string | null; templateId: string | null;
  headerMediaId: string | null; audience: Audience; varMap: VarMap; isTest: boolean; rate: number;
  timezone: string; scheduledAt: number | null; status: string; reason: string | null; total: number;
  startedAt: number | null; finishedAt: number | null; createdAt: number; counts?: Counts;
}
export interface Check { code: string; level: "ok" | "warn" | "block"; value?: number | string; extra?: string }
export interface Preflight {
  audience: number; eligible: number; overlap: number; noConsent: number; suppressed: number;
  limit: number | null; limitUsed: number; canLaunch: boolean; checks: Check[]; checkedAt: number;
  /** أرقام رفضها الاستيراد في المجموعات المختارة. */
  invalid?: number; cost?: Cost | null;
}
/** تقدير من متوسط ما دفعه العميل فعلاً لـ Meta. covered: من لهم سعر سابق في بلدهم. */
export interface Cost { amount: number; currency: string; covered: number; uncovered: number }
/** سعة كل رقم ونشاطه خلال 30 يوماً. الحد مشترك بين أرقام المحفظة التجارية الواحدة. */
export interface NumberUsage { id: string; limit: number | null; used: number; sharedWith: number; accepted: number; delivered: number; failed: number; busy: string | null }
export interface Suggestion { title: string; versions: { kind: "professional" | "short" | "formal"; body: string }[]; examples: Record<string, string>; buttons: string[] }
export interface ReportRow { id: string; name: string; numberId: string | null; templateId: string | null; startedAt: number; accepted: number; delivered: number; read: number; failed: number; attempted: number; replied: number; stopped: number }
export interface Report { rows: ReportRow[]; total: Omit<ReportRow, "id" | "name" | "numberId" | "templateId" | "startedAt">; previous: Report["total"]; errors: { code: number | null; n: number }[]; from: number; to: number }
/** ما تعرفه إضافة المتصفح عن الحساب. لا بريد ولا معرّفات. */
export interface ExtMe { name: string; org: string; role: Role; status: string; timezone: string; emailVerified: boolean; planAr: string; planEn: string; expiresAt: number }
export interface LinkedExtension { id: string; browser: string; createdAt: number; usedAt: number | null; expiresAt: number }
export const MAX_RATE = 25;
export const TEST_MAX = 10;
