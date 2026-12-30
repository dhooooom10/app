import { Send } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { normalizeText } from "../../shared/text";
import { can, useAccounts, useCampaigns, useMe } from "../lib/data";
import { recipients, useI18n } from "../lib/i18n";
import { campaignReason, STATUS } from "../lib/messages";
import { Badge, Empty, LoadError, PageHead, Segmented, Skeleton } from "../ui/kit";
import { Bar } from "../ui/track";

type F = "all" | "now" | "scheduled" | "draft" | "done";
const GROUP: Record<string, F> = { running: "now", paused: "now", scheduled: "scheduled", draft: "draft", completed: "done", cancelled: "done" };
export function Campaigns() {
  const i = useI18n(), { L } = i, q = useCampaigns(), op = can(useMe().data, "operator"), numbers = useAccounts().data?.flatMap((a) => a.numbers) ?? [];
  const [f, setF] = useState<F>("all"), [text, setText] = useState("");
  const create = op && <Link className="btn btn-primary" to="/campaigns/new">{L("إنشاء حملة جديدة", "Create a campaign")}</Link>;
  const list = useMemo(() => { const t = normalizeText(text), r = (q.data ?? []).filter((c) => (f === "all" || GROUP[c.status] === f) && (!t || normalizeText(c.name).includes(t))); return f === "scheduled" ? r.sort((a, b) => a.scheduledAt! - b.scheduledAt!) : r; }, [q.data, f, text]);
  const n = (k: F) => q.data!.filter((c) => GROUP[c.status] === k).length;
  const all: { value: F; label: string }[] = [{ value: "all", label: L("الكل", "All") }, { value: "now", label: L("جارية", "In progress") }, { value: "scheduled", label: L("مجدولة", "Scheduled") }, { value: "draft", label: L("مسودات", "Drafts") }, { value: "done", label: L("منتهية", "Finished") }];
  return <><PageHead title={L("الحملات", "Campaigns")}>{!!q.data?.length && create}</PageHead>
    {q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton h={320} /> : !q.data.length ? <Empty icon={<Send size={40} />} title={L("أرسل أول حملة لك", "Send your first campaign")} action={create}>{L("اختر المستلمين ثم القالب ثم الموعد. نفحص كل شيء معك قبل أن تُرسل أي رسالة.", "Pick recipients, a template and a time. We check everything with you before anything is sent.")}</Empty> : <>
      {q.data.length > 5 && <div className="filters"><Segmented label={L("الحالة", "Status")} value={f} onChange={setF} options={all.filter((o) => o.value === "all" || o.value === f || n(o.value) > 0)} /><input className="input" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={L("ابحث باسم الحملة", "Search by name")} aria-label={L("بحث في الحملات", "Search campaigns")} /></div>}
      {!list.length ? <p className="muted">{L("لا توجد حملات مطابقة.", "No campaigns match.")}</p> : <div className="table-wrap"><table className="cards-sm"><thead><tr><th>{L("الحملة", "Campaign")}</th><th>{L("الحالة", "Status")}</th><th>{L("المستلمون", "Recipients")}</th><th style={{ width: "24%" }}>{L("التسليم", "Delivery")}</th></tr></thead><tbody>{list.map((c) => { const s = STATUS[c.status]!, k = c.counts!, num = numbers.length > 1 && numbers.find((x) => x.id === c.numberId); return <tr key={c.id}>
        <td><Link className="cell-link" to={c.status === "draft" ? `/campaigns/${c.id}/edit` : `/campaigns/${c.id}`}><bdi>{c.name}</bdi></Link>{c.isTest && <span className="small muted"> {L("(تجريبية)", "(test)")}</span>}<div className="small muted">{c.status === "scheduled" ? L("موعدها ", "Scheduled for ") + i.date(c.scheduledAt!) : i.date(c.startedAt ?? c.createdAt)}{num && <>{L("، من ", ", from ")}{num.label ? <bdi>{num.label}</bdi> : <bdi dir="ltr" className="num">{num.displayPhone}</bdi>}</>}</div>{c.reason && c.reason !== "user" && <div className="small" style={{ color: "var(--warn)" }}>{campaignReason(i, c.reason)}</div>}</td>
        <td><Badge tone={s.tone}>{L(...s.t)}</Badge></td><td className="num hide-sm">{c.total ? recipients(i, c.total) : "—"}</td><td className="hide-sm">{c.total > 0 && <div className="stack tight"><Bar thin d={k} /><span className="small muted num">{L(`سُلّم ${i.pct(k.delivered, c.total)}`, `${i.pct(k.delivered, c.total)} delivered`)}</span></div>}</td></tr>; })}</tbody></table></div>}
      {q.data.length >= 200 && <p className="small muted">{L("تعرض القائمة أحدث 200 حملة. تجد نتائج الأقدم في التقارير.", "This list shows your latest 200 campaigns. Older results are in Reports.")}</p>}</>}</>;
}
