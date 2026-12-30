import { useQuery } from "@tanstack/react-query";
import { CircleCheck, Circle } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api";
import { can, useAccounts, useCampaigns, useMe, useTemplates } from "../lib/data";
import { recipients, useI18n } from "../lib/i18n";
import { campaignReason, STATUS } from "../lib/messages";
import { ActivityChart } from "../ui/chart";
import { Badge, LoadError, PageHead, Segmented, Skeleton } from "../ui/kit";
import { Bar, Track } from "../ui/track";
import { NumberState } from "./whatsapp";

export function Dashboard() {
  const i = useI18n(), me = useMe().data!, [days, setDays] = useState("30");
  const q = useQuery<any>({ queryKey: ["dashboard", days], queryFn: () => api(`/dashboard?days=${days}`), refetchInterval: 15_000, placeholderData: (p: any) => p });
  const acc = useAccounts(), tpl = useTemplates(), cam = useCampaigns();
  const d = q.data;
  const numbers = acc.data?.flatMap((a) => a.numbers.map((n) => ({ n, a }))) ?? [];
  const steps = [
    { done: acc.data?.some((a) => a.status === "connected"), to: "/whatsapp", t: i.L("اربط رقم واتساب", "Connect your WhatsApp number"), s: i.L("عبر نافذة Meta الرسمية", "Through Meta's official window") },
    { done: (d?.used.contacts ?? 0) > 0, to: "/contacts/import", t: i.L("استورد المستلمين من Excel", "Import recipients from Excel"), s: i.L("ونفحص الأرقام قبل الحفظ", "We check numbers before saving") },
    { done: tpl.data?.some((t) => t.status === "APPROVED"), to: "/messages/new", t: i.L("اكتب رسالتك وأرسلها للاعتماد", "Write a message and submit it"), s: i.L("تراجعها Meta غالباً خلال دقائق، وقد تطول إلى يوم", "Meta usually reviews within minutes, up to a day") },
    { done: (d?.campaigns ?? 0) > 0, to: "/campaigns/new", t: i.L("أطلق حملة تجريبية", "Launch a test campaign"), s: i.L("لعدد قليل من أرقامك أولاً", "To a few of your own numbers first") },
  ];
  const loaded = d && acc.data && tpl.data, ready = loaded && steps.every((s) => s.done), next = steps.findIndex((s) => !s.done);
  const active = cam.data?.filter((c) => ["running", "paused", "scheduled"].includes(c.status)).slice(0, 4) ?? [];
  const meter = (label: string, used: number, max: number) => <div className="stack tight"><div className="row between small"><span>{label}</span><span className="num muted">{i.L(`${i.n(used)} من ${i.n(max)}`, `${i.n(used)} of ${i.n(max)}`)}</span></div><div className="meter" role="img" aria-label={`${label} ${i.pct(used, max)}`}><span style={{ width: `${Math.min(100, (used / max) * 100)}%` }} /></div></div>;
  if (q.error && !d) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (!loaded) return <><PageHead title={i.L(`أهلاً ${me.user.name.split(" ")[0]}`, `Hello ${me.user.name.split(" ")[0]}`)} /><Skeleton h={180} /><Skeleton h={260} /></>;
  return <>
    <PageHead title={i.L(`أهلاً ${me.user.name.split(" ")[0]}`, `Hello ${me.user.name.split(" ")[0]}`)} sub={ready ? undefined : i.L("أربع خطوات تفصلك عن أول حملة.", "Four steps to your first campaign.")}>
      {ready && <Link className="btn btn-primary" to="/campaigns/new">{i.L("حملة جديدة", "New campaign")}</Link>}</PageHead>
    {!ready && <ol className="checks panel" style={{ paddingBlock: ".5rem" }}>{steps.map((s, k) => <li key={s.to} style={{ alignItems: "center" }}>{s.done ? <CircleCheck className="ok" size={26} aria-label={i.L("تم", "Done")} /> : <Circle size={26} color="var(--line-2)" aria-hidden />}<div className="grow"><strong style={{ fontWeight: 600, color: s.done ? "var(--ink-3)" : undefined }}>{s.t}</strong><div className="muted small">{s.s}</div></div>{!s.done && <Link className={`btn btn-sm ${k === next ? "btn-primary" : "btn-plain"}`} to={s.to}>{i.L("ابدأ", "Start")}</Link>}</li>)}</ol>}
    {d.campaigns > 0 && <div className="split">
      <div className="stack-lg">
        <section className="stack"><div className="row between"><h2>{i.L("أداء الرسائل", "Message performance")}</h2><Segmented label={i.L("الفترة", "Period")} value={days} onChange={setDays} options={[{ value: "7", label: i.L("7 أيام", "7 days") }, { value: "30", label: i.L("30 يوماً", "30 days") }, { value: "90", label: i.L("90 يوماً", "90 days") }]} /></div>
          <Track d={{ total: d.attempted, accepted: d.sent, delivered: d.delivered, read: d.read, failed: d.failed }} /></section>
        <section className="stack"><h2>{i.L("نشاط الإرسال اليومي", "Daily sending")}</h2>{d.sent ? <ActivityChart data={d.series} /> : <p className="muted">{i.L("يظهر الرسم هنا بعد إرسال أول حملة.", "The chart appears after your first campaign.")}</p>}</section>
      </div>
      <aside className="aside">
        <section><div className="row between"><h2>{i.L("الحملات", "Campaigns")}</h2><Link to="/campaigns" className="small">{i.L("عرض الكل", "View all")}</Link></div>
          <p className="muted">{i.L(`${i.n(d.campaigns)} إجمالاً، ${i.n(d.active)} نشطة، وصلت إلى ${recipients(i, d.recipients)} في هذه الفترة`, `${i.n(d.campaigns)} total, ${i.n(d.active)} active, ${recipients(i, d.recipients)} reached in this period`)}</p>
          {active.map((c) => <Link key={c.id} to={`/campaigns/${c.id}`} className="stack tight" style={{ color: "inherit", textDecoration: "none" }}><div className="row between nowrap"><span className="trunc" style={{ fontWeight: 500 }}>{c.name}</span><Badge tone={STATUS[c.status]!.tone}>{i.L(...STATUS[c.status]!.t)}</Badge></div>{c.status === "scheduled" ? <span className="small muted">{i.date(c.scheduledAt!)}</span> : <Bar thin d={c.counts!} />}{c.reason && <span className="small muted">{campaignReason(i, c.reason)}</span>}</Link>)}</section>
        <section><div className="row between"><h2>{i.L("واتساب", "WhatsApp")}</h2><Link to="/whatsapp" className="small">{i.L("إدارة", "Manage")}</Link></div>
          {numbers.length ? numbers.map(({ n, a }) => <div key={n.id} className="row between"><bdi dir="ltr" className="num">{n.displayPhone}</bdi><NumberState account={a} number={n} /></div>) : <p className="muted">{i.L("لا يوجد رقم مرتبط بعد.", "No number connected yet.")}</p>}</section>
        <section><div className="row between"><h2>{i.L("الاشتراك", "Subscription")}</h2>{can(me, "admin") && <Link to="/billing" className="small">{i.L("إدارة", "Manage")}</Link>}</div>
          <p>{i.L(`باقة ${d.plan.nameAr}`, `${d.plan.nameEn} plan`)}{d.plan.state === "active" && d.plan.endsAt && <span className="muted">{i.L("، التجديد قبل ", ", renew by ")}{i.date(d.plan.endsAt, { dateStyle: "long" })}</span>}</p>
          {meter(i.L("رسائل هذا الشهر", "Messages this month"), d.used.messages, d.plan.limits.messages_per_month)}{meter(i.L("جهات الاتصال", "Contacts"), d.used.contacts, d.plan.limits.contacts)}
          <p className="muted small">{i.L("رسوم رسائل واتساب منفصلة عن باقتك، وتدفعها مباشرة إلى Meta.", "WhatsApp message fees are separate from your plan and paid directly to Meta.")}</p></section>
      </aside>
    </div>}</>;
}
