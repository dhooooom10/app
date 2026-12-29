import { Send } from "lucide-react";
import { Link } from "react-router";
import { can, useCampaigns, useMe } from "../lib/data";
import { recipients, useI18n } from "../lib/i18n";
import { campaignReason, STATUS } from "../lib/messages";
import { Badge, Empty, LoadError, PageHead, Skeleton } from "../ui/kit";
import { Bar } from "../ui/track";

export function Campaigns() {
  const i = useI18n(), { L } = i, q = useCampaigns(), op = can(useMe().data, "operator");
  const create = op && <Link className="btn btn-primary" to="/campaigns/new">{L("حملة جديدة", "New campaign")}</Link>;
  return <><PageHead title={L("الحملات", "Campaigns")}>{!!q.data?.length && create}</PageHead>
    {q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton h={320} /> : !q.data.length ? <Empty icon={<Send size={40} />} title={L("لم تنشئ حملة بعد", "No campaigns yet")} action={create}>{L("خمس خطوات قصيرة، وفي آخرها نفحص كل شيء قبل الإرسال.", "Five short steps, and we check everything before sending.")}</Empty> :
      <div className="table-wrap"><table className="cards-sm"><thead><tr><th>{L("الحملة", "Campaign")}</th><th>{L("الحالة", "Status")}</th><th>{L("المستلمون", "Recipients")}</th><th style={{ width: "24%" }}>{L("التسليم", "Delivery")}</th></tr></thead><tbody>{q.data.map((c) => { const s = STATUS[c.status]!, k = c.counts!; return <tr key={c.id}>
        <td><Link className="cell-link" to={c.status === "draft" ? `/campaigns/${c.id}/edit` : `/campaigns/${c.id}`}><bdi>{c.name}</bdi></Link>{c.isTest && <span className="small muted"> {L("(تجريبية)", "(test)")}</span>}<div className="small muted">{c.status === "scheduled" ? L("موعدها ", "Scheduled for ") + i.date(c.scheduledAt!) : i.date(c.startedAt ?? c.createdAt)}</div>{c.reason && c.reason !== "user" && <div className="small" style={{ color: "var(--warn)" }}>{campaignReason(i, c.reason)}</div>}</td>
        <td><Badge tone={s.tone}>{L(...s.t)}</Badge></td><td className="num hide-sm">{c.total ? recipients(i, c.total) : "—"}</td><td className="hide-sm">{c.total > 0 && <div className="stack tight"><Bar thin d={k} /><span className="small muted num">{L(`وصلت ${i.pct(k.delivered, c.total)}`, `${i.pct(k.delivered, c.total)} delivered`)}</span></div>}</td></tr>; })}</tbody></table></div>}</>;
}
