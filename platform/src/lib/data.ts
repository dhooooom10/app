import { useQuery } from "@tanstack/react-query";
import type { Campaign, Group, Me, NumberUsage, Preflight, Template, WaAccount } from "../../shared/api";
import { api } from "./api";

/** من ينتظر تأكيد بريده يعود من تبويب الرسالة، فنسأل فوراً كي لا يبقى التنبيه بعد التأكيد. */
export const useMe = () => useQuery<Me>({ queryKey: ["me"], queryFn: () => api("/me"), staleTime: 60_000, retry: false, refetchOnWindowFocus: (q) => (q.state.data && !q.state.data.user.emailVerified ? "always" : true) });
export const useAccounts = () => useQuery<WaAccount[]>({ queryKey: ["accounts"], queryFn: () => api("/whatsapp/accounts") });
export const useNumberUsage = () => useQuery<NumberUsage[]>({ queryKey: ["accounts", "usage"], queryFn: () => api("/whatsapp/usage"), staleTime: 15_000 });
export const useGroups = () => useQuery<Group[]>({ queryKey: ["groups"], queryFn: () => api("/groups") });
export const useFields = () => useQuery<string[]>({ queryKey: ["fields"], queryFn: () => api("/contacts/fields") });
export const useTemplates = () => useQuery<Template[]>({
  queryKey: ["templates"], queryFn: () => api("/templates"),
  // نتابع القوالب المعلّقة حتى تصل نتيجة المراجعة
  refetchInterval: (q) => (q.state.data?.some((t) => t.status === "PENDING") ? 5000 : false),
});
/** كل تحديث يعدّ رسائل الحملات المعروضة، فالحملة الأكبر تُحدَّث أبطأ: القراءة في الدقيقة شبه ثابتة مهما كبرت، والحد اليومي لقاعدة البيانات مشترك. */
const every = (messages: number, perMessage: number, least: number) => Math.min(120_000, Math.max(least, messages * perMessage));
const live = (c: Campaign) => c.status === "running" && c.reason !== "waiting_limit";
export const useCampaigns = () => useQuery<Campaign[]>({ queryKey: ["campaigns"], queryFn: () => api("/campaigns"), refetchInterval: (q) => { const d = q.state.data ?? [], n = d.reduce((s, c) => s + c.total, 0); return d.some(live) ? every(n, 5, 8000) : every(n, 30, 60_000); } });
export type CampaignDetail = Campaign & { preflight: Preflight | null; errors: { code: number | null; n: number }[]; buttons: { text: string; n: number }[] };
export const useCampaign = (id: string) => useQuery<CampaignDetail>({
  queryKey: ["campaign", id], queryFn: () => api(`/campaigns/${id}`),
  // بعد الاكتمال تستمر حالات التسليم والقراءة بالوصول، فنتابعها ببطء
  refetchInterval: (q) => { const c = q.state.data; return !c ? false : live(c) ? every(c.total, 5, 2000) : c.finishedAt && Date.now() - c.finishedAt < 3_600_000 ? every(c.total, 15, 6000) : every(c.total, 30, 60_000); },
});
export const can = (me: Me | undefined, role: "operator" | "admin" | "owner") => ({ viewer: 0, operator: 1, admin: 2, owner: 3 })[me?.role ?? "viewer"] >= { operator: 1, admin: 2, owner: 3 }[role];

export async function xlsx(name: string, header: string[], rows: (string | number)[][]) {
  const { default: write } = await import("write-excel-file/browser");
  const data = [header.map((value) => ({ value, fontWeight: "bold" as const })), ...rows.map((r) => r.map((v) => (typeof v === "number" ? { value: v, type: Number } : { value: v, type: String })))];
  await (write as any)(data, { columns: header.map(() => ({ width: 22 })) }).toFile(`${name.replace(/[\\/:*?"<>|]/g, " ").trim()}.xlsx`);
}
