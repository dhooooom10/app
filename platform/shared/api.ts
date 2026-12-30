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
  user: { id: string; name: string; email: string; locale: string; emailVerified: boolean };
  tenant: { id: string; name: string; kind: string; country: string; timezone: string; status: string };
  role: Role;
  platformAdmin: boolean;
  plan: { nameAr: string; nameEn: string; state: "free" | "active" | "grace" | "expired"; endsAt: number | null; scheduling: boolean };
}
export interface WaNumber {
  id: string; accountId: string; displayPhone: string; verifiedName: string; nameStatus: string | null;
  quality: string | null; status: string | null; isOnBizApp: boolean; syncedAt: number | null;
}
export interface WaAccount {
  id: string; wabaId: string; name: string | null; status: string; statusReason: string | null;
  limitTier: string | null; numbers: WaNumber[];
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
  total: number; pending: number; accepted: number; delivered: number; read: number; failed: number;
  unknown: number; skipped: number; cancelled: number;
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
}
export const MAX_RATE = 25;
export const TEST_MAX = 10;
