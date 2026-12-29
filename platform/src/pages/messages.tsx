import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, MessageSquareText, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Template } from "../../shared/api";
import { del, post } from "../lib/api";
import { can, useMe, useTemplates } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { TPL_STATUS } from "../lib/messages";
import { Badge, Button, Confirm, Empty, IconButton, LoadError, PageHead, Segmented, Skeleton, useFail, useToast } from "../ui/kit";

export const TplBadge = ({ s }: { s: string }) => { const { L } = useI18n(), x = TPL_STATUS[s]; return <Badge tone={x?.tone}>{x ? L(...x.t) : s}</Badge>; };
export function useDuplicate() {
  const { L } = useI18n(), go = useNavigate(), qc = useQueryClient(), fail = useFail();
  return (t: Template) => post(`/templates/${t.id}/duplicate`, { title: L(`نسخة من ${t.title}`, `Copy of ${t.title}`).slice(0, 120) }).then(({ id }) => { qc.invalidateQueries({ queryKey: ["templates"] }); go(`/messages/${id}`); }, fail);
}
export function Messages() {
  const { L } = useI18n(), q = useTemplates(), qc = useQueryClient(), op = can(useMe().data, "operator"), fail = useFail(), toast = useToast(), dup = useDuplicate();
  const [f, setF] = useState<"all" | "APPROVED" | "DRAFT" | "other">("all"), [cat, setCat] = useState<"" | "MARKETING" | "UTILITY">(""), [rm, setRm] = useState<Template | null>(null);
  const sync = useMutation({ mutationFn: () => post("/templates/sync"), onSuccess: () => { toast("good", L("تمت المزامنة مع Meta", "Synced with Meta")); qc.invalidateQueries({ queryKey: ["templates"] }); }, onError: fail });
  const list = (q.data ?? []).filter((t) => (f === "all" || (f === "other" ? !["APPROVED", "DRAFT"].includes(t.status) : t.status === f)) && (!cat || t.category === cat));
  return <><PageHead title={L("الرسائل", "Messages")} sub={L("تراجع Meta كل رسالة قبل استخدامها في الحملات. اكتبها مرة واحدة وأعد استخدامها.", "Meta reviews each message before campaigns can use it. Write once, reuse often.")}>{op && <><Button busy={sync.isPending} onClick={() => sync.mutate()}><RefreshCw size={18} aria-hidden />{L("مزامنة مع Meta", "Sync with Meta")}</Button><Link className="btn btn-primary" to="/messages/new">{L("رسالة جديدة", "New message")}</Link></>}</PageHead>
    {q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton h={300} /> : !q.data.length ? <Empty icon={<MessageSquareText size={40} />} title={L("اكتب رسالتك الأولى", "Write your first message")} action={op && <Link className="btn btn-primary" to="/messages/new">{L("رسالة جديدة", "New message")}</Link>}>{L("اكتب النص وأدرج اسم المستلم وبياناته، وشاهد شكلها على الجوال قبل إرسالها للاعتماد.", "Write the text, insert each recipient's details, and preview it on a phone before submitting.")}</Empty> : <>
      <div className="row between"><Segmented label={L("الحالة", "Status")} value={f} onChange={setF} options={[{ value: "all", label: L("الكل", "All") }, { value: "APPROVED", label: L("معتمدة", "Approved") }, { value: "DRAFT", label: L("مسودات", "Drafts") }, { value: "other", label: L("مراجعة أو مرفوضة", "In review or rejected") }]} /><select className="select" style={{ width: "auto" }} aria-label={L("نوع الاستخدام", "Use")} value={cat} onChange={(e) => setCat(e.target.value as "")}><option value="">{L("كل الأنواع", "All types")}</option><option value="MARKETING">{L("تسويقية", "Marketing")}</option><option value="UTILITY">{L("خدمية", "Utility")}</option></select></div>
      {list.length ? <div className="msg-cards">{list.map((t) => <article key={t.id} className="msg-card"><div className="row between nowrap"><Link className="cell-link trunc" to={`/messages/${t.id}`}><bdi>{t.title}</bdi></Link><TplBadge s={t.status} /></div><p dir="auto">{t.body}</p><div className="row between"><span className="small muted">{t.category === "MARKETING" ? L("تسويقية", "Marketing") : t.category === "UTILITY" ? L("خدمية", "Utility") : t.category}</span>{op && <div className="row nowrap" style={{ gap: 0 }}><IconButton label={L("نسخ الرسالة", "Duplicate")} onClick={() => dup(t)}><Copy size={18} /></IconButton>{t.status === "DRAFT" && <IconButton label={L("حذف المسودة", "Delete draft")} onClick={() => setRm(t)}><Trash2 size={18} /></IconButton>}</div>}</div></article>)}</div> : <p className="muted">{L("لا توجد رسائل بهذه الحالة.", "No messages match.")}</p>}</>}
    {rm && <Confirm bad title={L("حذف المسودة؟", "Delete draft?")} action={L("حذف", "Delete")} onClose={() => setRm(null)} onConfirm={() => del(`/templates/${rm.id}`).then(() => { setRm(null); qc.invalidateQueries({ queryKey: ["templates"] }); }, fail)}>{L(`ستُحذف «${rm.title}» نهائياً.`, `“${rm.title}” will be deleted permanently.`)}</Confirm>}</>;
}
