import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ChartNoAxesColumn, Download } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Report } from "../../shared/api";
import { api } from "../lib/api";
import { can, useAccounts, useMe, useTemplates, xlsx } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { metaReason } from "../lib/messages";
import { Button, Empty, LoadError, PageHead, Segmented, Skeleton, useFail } from "../ui/kit";
import { Num } from "../ui/track";

type K = "accepted" | "delivered" | "read" | "replied" | "failed" | "stopped" | "attempted";
type Row = Record<K, number> & { id: string; name: string; to?: string; sub?: string; n: number };
/** المقام المناسب لكل نسبة: ما قبلته Meta، أو كل ما حاولنا إرساله للفشل. */
const base = (r: Record<K, number>, k: K) => (k === "failed" ? r.attempted : r.accepted), rate = (r: Record<K, number>, k: K) => (base(r, k) ? Math.min(1, r[k] / base(r, k)) : 0);

export default function Reports() {
  const i = useI18n(), { L } = i, fail = useFail(), op = can(useMe().data, "operator"), [days, setDays] = useState("30"), [num, setNum] = useState(""), [by, setBy] = useState<"campaign" | "template" | "number">("campaign"), [sort, setSort] = useState<K | "">("");
  const q = useQuery<Report>({ queryKey: ["report", days, num], queryFn: () => api(`/reports?days=${days}${num ? `&number=${num}` : ""}`), placeholderData: keepPreviousData });
  const numbers = useAccounts().data?.flatMap((a) => a.numbers) ?? [], tpls = useTemplates().data ?? [], d = q.data;
  const nameOf = (id: string | null) => { const n = numbers.find((x) => x.id === id); return n ? n.label || `\u2066${n.displayPhone}\u2069` : L("رقم محذوف", "Removed number"); };
  const rows: Row[] = [];
  for (const r of d?.rows ?? []) {
    const id = by === "campaign" ? r.id : (by === "template" ? r.templateId : r.numberId) ?? "none", x = rows.find((y) => y.id === id);
    if (x) { for (const k of ["accepted", "delivered", "read", "replied", "failed", "stopped", "attempted"] as K[]) x[k] += r[k]; x.n++; }
    else rows.push({ ...r, id, n: 1, ...(by === "campaign" ? { to: `/campaigns/${r.id}`, sub: i.date(r.startedAt, { dateStyle: "medium" }) } : by === "template" ? { name: tpls.find((t) => t.id === id)?.title ?? L("قالب محذوف", "Removed template"), to: `/messages/${id}` } : { name: nameOf(id), to: "/whatsapp" }) });
  }
  if (sort) rows.sort((a, b) => (sort === "accepted" ? b.accepted - a.accepted : rate(b, sort) - rate(a, sort)));
  const cols: [K, string][] = [["accepted", L("مرسلة", "Sent")], ["delivered", L("تم التسليم", "Delivered")], ["read", L("مقروءة", "Read")], ["replied", L("تفاعلوا", "Replied")], ["failed", L("فشلت", "Failed")]];
  const figs: { k: K; t: string; good: boolean }[] = [{ k: "accepted", t: L("رسائل مرسلة", "Messages sent"), good: true }, { k: "delivered", t: L("نسبة التسليم", "Delivery rate"), good: true }, { k: "read", t: L("نسبة القراءة", "Read rate"), good: true }, { k: "replied", t: L("نسبة التفاعل", "Reply rate"), good: true }, { k: "stopped", t: L("طلبوا الإيقاف", "Asked to stop"), good: false }];
  const delta = (k: K, good: boolean) => {
    if (!d?.previous.accepted) return k === "accepted" && <small>{L("لا توجد فترة سابقة للمقارنة", "No earlier period to compare")}</small>;
    const v = k === "accepted" ? Math.round((d.total.accepted / d.previous.accepted - 1) * 100) : Math.round((rate(d.total, k) - rate(d.previous, k)) * 1000) / 10;
    if (!v) return <small>{L("كالفترة السابقة", "Same as before")}</small>;
    const I = v > 0 ? ArrowUp : ArrowDown, a = i.n(Math.abs(v));
    return <small style={{ color: v > 0 === good ? "var(--good)" : "var(--bad-ink)" }}><I size={14} aria-hidden /> {k === "accepted" ? L(`${a}% ${v > 0 ? "أكثر" : "أقل"} من السابق`, `${a}% ${v > 0 ? "more" : "less"} than before`) : L(`${a} نقطة ${v > 0 ? "أعلى" : "أدنى"} من السابق`, `${a} pts ${v > 0 ? "above" : "below"} before`)}</small>;
  };
  const save = () => xlsx(L("تقرير الحملات", "Campaign report"), [L("الاسم", "Name"), ...cols.map((c) => c[1]), L("طلبوا الإيقاف", "Asked to stop")], rows.map((r) => [r.name.replace(/[\u2066\u2069]/g, ""), ...cols.map(([k]) => r[k]), r.stopped])).catch(fail);
  return <><PageHead title={L("التقارير", "Reports")} sub={L("ما الذي نجح؟ قارن حملاتك وقوالبك وأرقامك.", "What worked? Compare campaigns, templates and numbers.")}>{!!d?.rows.length && <Button onClick={save}><Download size={18} aria-hidden />{L("تصدير إلى Excel", "Export to Excel")}</Button>}</PageHead>
    <div className="filters"><Segmented label={L("الفترة", "Period")} value={days} onChange={setDays} options={[{ value: "30", label: L("30 يوماً", "30 days") }, { value: "90", label: L("90 يوماً", "90 days") }, { value: "365", label: L("سنة", "A year") }]} />
      {numbers.length > 1 && <select className="select slim" aria-label={L("الرقم", "Number")} value={num} onChange={(e) => setNum(e.target.value)}><option value="">{L("كل الأرقام", "All numbers")}</option>{numbers.map((n) => <option key={n.id} value={n.id}>{nameOf(n.id)}</option>)}</select>}</div>
    {q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !d ? <Skeleton h={360} /> : !d.rows.length ? <Empty icon={<ChartNoAxesColumn size={40} />} title={L("لا حملات في هذه الفترة", "No campaigns in this period")} action={op && <Link className="btn btn-primary" to="/campaigns/new">{L("إنشاء حملة جديدة", "Create a campaign")}</Link>}>{L("تظهر المقارنة بعد أول حملة فعلية. الحملات التجريبية لا تدخل في الأرقام.", "Comparisons appear after your first live campaign. Tests aren't counted.")}</Empty> : <>
      <dl className="kpis" style={{ opacity: q.isPlaceholderData ? 0.5 : 1 }}>{figs.map((f) => <div key={f.k}><dt>{f.t}</dt><dd>{f.k === "accepted" ? <Num value={d.total.accepted} /> : f.k === "stopped" ? <Num value={d.total.stopped} /> : <span className="num">{i.pct(d.total[f.k], d.total.accepted)}</span>}{f.k === "stopped" ? <small>{L(`${i.n(Math.round(rate(d.total, "stopped") * 1000) / 10)}% من المرسل`, `${i.n(Math.round(rate(d.total, "stopped") * 1000) / 10)}% of sent`)}</small> : delta(f.k, f.good)}</dd></div>)}</dl>
      <section className="stack"><div className="row between"><Segmented label={L("المقارنة حسب", "Compare by")} value={by} onChange={setBy} options={[{ value: "campaign", label: L("الحملات", "Campaigns") }, { value: "template", label: L("القوالب", "Templates") }, ...(numbers.length > 1 ? [{ value: "number" as const, label: L("الأرقام", "Numbers") }] : [])]} /></div>
        <div className="table-wrap"><table className="compare"><thead><tr><th>{by === "campaign" ? L("الحملة", "Campaign") : by === "template" ? L("القالب", "Template") : L("الرقم", "Number")}</th>{cols.map(([k, t]) => <th key={k} aria-sort={sort === k ? "descending" : undefined}><button type="button" aria-pressed={sort === k} onClick={() => setSort(sort === k ? "" : k)}>{t}{sort === k && <ArrowDown size={14} aria-hidden />}</button></th>)}</tr></thead>
          <tbody>{rows.slice(0, 100).map((r) => <tr key={r.id}><td><Link className="cell-link" to={r.to!}><bdi>{r.name}</bdi></Link><div className="small muted">{r.sub ?? i.count(r.n, ["", "حملة واحدة", "حملتان", "# حملات", "# حملة", "# حملة"], ["# campaign", "# campaigns"])}</div></td>{cols.map(([k]) => <td key={k} className="num">{k === "accepted" ? i.n(r.accepted) : <div className="cellbar" title={i.n(r[k])}><span>{i.pct(r[k], base(r, k))}</span><i><b style={{ width: `${rate(r, k) * 100}%`, background: k === "failed" ? "var(--s-failed)" : "var(--s-delivered)" }} /></i></div>}</td>)}</tr>)}</tbody></table></div>
        <p className="small muted">{L("«تفاعلوا» من ضغط زراً أو ردّ على الرسالة نفسها. وقد تكون القراءة أعلى من المعروض، لأن بعض المستلمين يخفون إشعار القراءة.", "“Replied” means tapped a button or answered that message. Reads may be higher than shown, since some people hide read receipts.")}</p></section>
      {d.errors.length > 0 && <section className="stack tight" style={{ maxWidth: 720 }}><h2>{L("أسباب الفشل", "Failure reasons")}</h2><ul className="lines">{d.errors.map((e) => <li key={e.code}><span className="grow">{metaReason(i, e.code)}</span><strong className="num">{i.n(e.n)}</strong></li>)}</ul></section>}</>}</>;
}
