import type { Audience, VarMap } from "../shared/api";

declare const chrome: { storage: Record<"local" | "session", { get(k: string): Promise<Record<string, any>>; set(v: object): Promise<void>; remove(k: string): Promise<void> }> };

/** المفتاح يبقى بعد إغلاق المتصفح. لا صفحات محقونة في الإضافة، فلا يقرؤه موقع. */
export const key = {
  get: async (): Promise<string> => (await chrome.storage.local.get("key")).key ?? "",
  set: (v: string) => chrome.storage.local.set({ key: v }),
  clear: () => chrome.storage.local.remove("key"),
};
export interface Draft { cid: string | null; numberId: string | null; templateId: string | null; to: "group" | "people"; groupId: string; people: { id: string; name: string; phone: string }[]; varMap: VarMap }
export const EMPTY: Draft = { cid: null, numberId: null, templateId: null, to: "group", groupId: "", people: [], varMap: {} };
/** النافذة تُغلق بمجرد الضغط خارجها، فنحفظ ما كُتب حتى يُغلق المتصفح. */
export const draft = {
  get: async (): Promise<Draft> => ({ ...EMPTY, ...(await chrome.storage.session.get("draft")).draft }),
  set: (v: Draft) => chrome.storage.session.set({ draft: v }),
  clear: () => chrome.storage.session.remove("draft"),
};
export const audienceOf = (d: Draft): Audience => d.to === "group" ? (d.groupId ? { type: "groups", ids: [d.groupId] } : { type: "none" }) : d.people.length ? { type: "contacts", ids: d.people.map((p) => p.id) } : { type: "none" };
