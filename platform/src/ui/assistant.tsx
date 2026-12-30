import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PenLine } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Suggestion } from "../../shared/api";
import { api, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { errorText } from "../lib/messages";
import { Button, Dialog, Field, Note, Segmented } from "./kit";
import { Bubble } from "./preview";

export const useAssistant = (on: boolean) => useQuery<{ ready: boolean; used: number; max: number }>({ queryKey: ["assistant"], queryFn: () => api("/assistant"), enabled: on, staleTime: 60_000 });

/** يقترح نصاً يعبّئ المحرر فقط. لا شيء يُحفظ أو يُرسل من هنا. */
export function Assistant({ language, category, onUse, onClose }: { language: string; category: string; onUse: (s: Suggestion, body: string) => void; onClose: () => void }) {
  const i = useI18n(), { L } = i, qc = useQueryClient(), info = useAssistant(true).data;
  const [goal, setGoal] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [s, setS] = useState<Suggestion | null>(null), [kind, setKind] = useState("professional");
  const left = info ? Math.max(0, info.max - info.used) : null, body = s?.versions.find((v) => v.kind === kind)?.body ?? "";
  const ask = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try { const r = await post("/assistant", { goal: goal.trim(), language: language.slice(0, 2), category }) as Suggestion; setS(r); setKind(r.versions[0]!.kind); } catch (x) { setErr(errorText(i, x)); } finally { setBusy(false); qc.invalidateQueries({ queryKey: ["assistant"] }); }
  };
  const names: Record<string, string> = { professional: L("مهنية", "Professional"), short: L("مختصرة", "Short"), formal: L("رسمية", "Formal") };
  return <Dialog title={L("مساعد الكتابة", "Writing assistant")} onClose={onClose}>
    <form className="stack" onSubmit={ask}><Field label={L("ما هدف رسالتك؟", "What's the goal?")} hint={L("اذكر المناسبة والتاريخ والمكان إن عرفتها. وما لا تذكره يصبح متغيراً تكمله لاحقاً. لا تكتب بيانات شخصية.", "Include the occasion, date and place if you know them; what's missing becomes a variable. Don't include personal data.")}>{(a) => <textarea {...a} className="textarea" style={{ minHeight: "5.5rem" }} dir="auto" minLength={8} maxLength={600} required value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={L("أريد دعوة العملاء لحضور افتتاح فرع جديد", "I want to invite customers to our new branch opening")} />}</Field>
      <div className="row between"><span className="small muted">{left !== null && i.count(left, ["استخدمت كل اقتراحات هذا الشهر", "بقي اقتراح واحد هذا الشهر", "بقي اقتراحان هذا الشهر", "بقيت # اقتراحات هذا الشهر", "بقي # اقتراحاً هذا الشهر", "بقي # اقتراح هذا الشهر"], ["# suggestion left this month", "# suggestions left this month"])}</span><Button type="submit" kind={s ? "plain" : "primary"} busy={busy} disabled={left === 0}>{s ? L("اقتراح آخر", "Suggest again") : L("اقترح رسالة", "Suggest a message")}</Button></div></form>
    {err && <Note tone="bad">{err}</Note>}
    {s && <div className="stack" aria-live="polite"><Segmented label={L("الأسلوب", "Style")} value={kind} onChange={setKind} options={s.versions.map((v) => ({ value: v.kind, label: names[v.kind] }))} />
      <div className="paper"><Bubble d={{ headerType: "NONE", headerText: "", body, footer: "", buttons: s.buttons.map((text) => ({ type: "QUICK_REPLY", text })), values: {}, language }} /></div>
      <div className="row between"><span className="small muted grow">{L("راجع النص وعدّله قبل إرساله للاعتماد.", "Review and edit before submitting.")}</span><Button kind="primary" onClick={() => onUse(s, body)}><PenLine size={18} aria-hidden />{L("استخدام في المحرر", "Use in editor")}</Button></div></div>}</Dialog>;
}
