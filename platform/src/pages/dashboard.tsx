import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, CircleCheck, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../lib/api";
import { can, useAccounts, useCampaigns, useMe, useTemplates } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { campaignReason, metaReason, STATUS } from "../lib/messages";
import { ActivityChart } from "../ui/chart";
import { Journey, ReadTimes } from "../ui/insight";
import { Badge, LoadError, PageHead, Segmented, Skeleton } from "../ui/kit";
import { Bar, Num } from "../ui/track";
import { NumberState } from "./whatsapp";

export function Dashboard() {
  const i = useI18n(), { L } = i, me = useMe().data!, op = can(me, "operator"), [days, setDays] = useState("30");
  const acc = useAccounts(), tpl = useTemplates(), cam = useCampaigns(), sending = !!cam.data?.some((c) => c.status === "running");
  const q = useQuery<any>({ queryKey: ["dashboard", days], queryFn: () => api(`/dashboard?days=${days}`), refetchInterval: sending ? 120_000 : 600_000, placeholderData: (p: any) => p }), d = q.data;
  const numbers = acc.data?.flatMap((a) => a.numbers.map((n) => ({ n, a }))) ?? [], first = me.user.name.split(" ")[0]!;
  const steps = [
    { done: acc.data?.some((a) => a.status === "connected"), to: "/whatsapp", t: L("اربط رقم واتساب", "Connect your WhatsApp number"), s: L("من نافذة Meta الرسمية", "Through Meta's official window"), go: L("ربط الرقم", "Connect") },
    { done: (d?.used.contacts ?? 0) > 0, to: "/contacts/import", t: L("أضف جهات الاتصال", "Add your contacts"), s: L("من ملف Excel أو CSV، ونفحص الأرقام قبل الحفظ", "From Excel or CSV; we check the numbers first"), go: L("استيراد ملف", "Import a file") },
    { done: tpl.data?.some((t) => t.status === "APPROVED"), to: "/messages/new", t: L("جهّز قالب رسالتك", "Prepare your template"), s: L("تراجعه Meta غالباً خلال دقائق، وقد تطول إلى يوم", "Meta usually reviews it within minutes, up to a day"), go: L("كتابة القالب", "Write it") },
    { done: (d?.campaigns ?? 0) > 0, to: "/campaigns/new", t: L("أطلق حملة تجريبية", "Launch a test campaign"), s: L("إلى بعض أرقامك أولاً", "To a few of your own numbers first"), go: L("بدء الحملة", "Start") },
  ];
  const loaded = d && acc.data && tpl.data && cam.data, left = steps.filter((s) => !s.done).length, next = steps.findIndex((s) => !s.done);
  if (q.error && !d) return <LoadError error={q.error} retry={() => q.refetch()} />;
  const running = cam.data?.filter((c) => c.status === "running").length ?? 0;
  const head = <PageHead title={L(`أهلاً ${first}`, `Hello ${first}`)} sub={!loaded ? undefined : left ? i.count(left, ["", "بقيت خطوة واحدة لتكتمل جاهزيتك.", "بقيت خطوتان لتكتمل جاهزيتك.", "# خطوات تفصلك عن أول حملة.", "# خطوة تفصلك عن أول حملة.", "# خطوة تفصلك عن أول حملة."], ["One step left to get ready.", "# steps to your first campaign."]) : running ? i.count(running, ["", "لديك حملة تُرسل الآن.", "لديك حملتان تُرسلان الآن.", "لديك # حملات تُرسل الآن.", "لديك # حملة تُرسل الآن.", "لديك # حملة تُرسل الآن."], ["# campaign is sending now.", "# campaigns are sending now."]) : L("كل شيء جاهز لحملتك القادمة.", "You're ready for your next campaign.")}>
    {op && <Link className="btn btn-primary btn-lg" to="/campaigns/new"><Plus size={20} aria-hidden />{L("إنشاء حملة جديدة", "Create a campaign")}</Link>}</PageHead>;
  if (!loaded) return <>{head}<Skeleton h={120} /><Skeleton h={300} /></>;
  const figs = [
    { t: L("الحملات المرسلة", "Campaigns sent"), v: d.launched, s: L("منذ البداية", "All time"), to: "/campaigns" }, { t: L("إجمالي الرسائل", "Total messages"), v: d.attempted, s: L("في هذه الفترة، مع التجريبية", "This period, tests included"), to: "/reports" },
    { t: L("رسائل ناجحة", "Successful"), v: d.delivered, s: L(`${i.pct(d.delivered, d.sent)} تم تسليمها`, `${i.pct(d.delivered, d.sent)} delivered`), to: "/reports", dot: "var(--s-delivered)" }, { t: L("رسائل فاشلة", "Failed"), v: d.failed, s: d.failed ? L("اعرف الأسباب", "See why") : L("لا إخفاقات", "None"), to: "/reports", dot: "var(--s-failed)" },
    { t: L("جهات الاتصال", "Contacts"), v: d.used.contacts, s: L(`من ${i.n(d.plan.limits.contacts)} في باقتك`, `of ${i.n(d.plan.limits.contacts)} in your plan`), to: "/contacts" },
  ];
  const people = [{ t: L("جاهزون للمراسلة", "Ready to message"), v: d.audience.ready }, { t: L("دون موافقة مسجلة", "No recorded consent"), v: d.audience.none }, { t: L("ممنوعون أو ألغوا الموافقة", "Blocked or opted out"), v: d.audience.blocked }];
  const wa = <section className="stack tight"><div className="row between"><h2>{L("حساب واتساب", "WhatsApp account")}</h2>{numbers.length > 0 && <Link to="/whatsapp" className="small">{L("إدارة", "Manage")}</Link>}</div>
    {numbers.length ? <ul className="lines">{numbers.map(({ n, a }) => <li key={n.id} className="between"><span className="grow trunc">{n.label && <><bdi>{n.label}</bdi><br /></>}<bdi dir="ltr" className={`num ${n.label ? "small muted" : ""}`}>{n.displayPhone}</bdi></span><NumberState account={a} number={n} /></li>)}</ul> : <p className="muted">{L("لم تربط رقماً بعد. تحتاجه لإرسال أول حملة.", "No number yet. You need one to send.")} <Link to="/whatsapp">{L("ربط رقم", "Connect one")}</Link></p>}</section>;
  const used = d.used.messages / Math.max(1, d.plan.limits.messages_per_month);
  return <>{head}
    {left > 0 && <ol className="setup-path">{steps.map((s, k) => <li key={s.to} data-s={s.done ? "done" : k === next ? "on" : ""}><span className="dot" aria-hidden>{s.done ? <CircleCheck size={24} /> : i.n(k + 1)}</span><div className="grow"><strong>{s.t}{s.done && <span className="sr"> {L("تمت", "Done")}</span>}</strong><span className="small muted">{s.s}</span></div>{!s.done && op && <Link className={`btn btn-sm ${k === next ? "btn-primary" : "btn-quiet"}`} to={s.to}>{s.go}</Link>}</li>)}</ol>}
    <dl className="kpis">{figs.map((f) => <div key={f.t} className="lit"><dt>{f.dot && <i style={{ background: f.dot }} aria-hidden />}<Link to={f.to}>{f.t}</Link></dt><dd><Num value={f.v} intro /><small>{f.s}</small></dd></div>)}</dl>
    <section className="stack"><div className="row between"><h2>{L("أداء الحملات", "Campaign performance")}</h2><Segmented label={L("الفترة", "Period")} value={days} onChange={setDays} options={[{ value: "7", label: L("7 أيام", "7 days") }, { value: "30", label: L("30 يوماً", "30 days") }, { value: "90", label: L("90 يوماً", "90 days") }]} /></div>
      <div className="dash" style={{ opacity: q.isPlaceholderData ? 0.6 : 1 }}>
        <div className="panel wide"><h3>{L("الرسائل المرسلة يومياً", "Messages sent per day")}</h3><ActivityChart data={d.series} empty={d.campaigns ? L("لا رسائل في هذه الفترة.", "No messages in this period.") : L("يبدأ الرسم من أول رسالة ترسلها.", "The chart starts with your first message.")} /></div>
        <div className="panel"><h3>{L("من الإرسال إلى التفاعل", "From sent to replied")}</h3><Journey d={d} /></div>
        <div className="panel"><h3>{L("متى تُقرأ رسائلك", "When your messages are read")}</h3><ReadTimes reads={d.reads} /></div>
        <div className="panel"><h3>{L("جاهزية جمهورك", "Audience readiness")}</h3><ul className="lines">{people.map((p) => <li key={p.t}><span className="grow">{p.t}</span><strong className="num">{i.n(p.v)}</strong></li>)}</ul>
          <p className="small muted">{!d.used.contacts ? L("يظهر التوزيع بعد استيراد قائمتك.", "This fills in after you import a list.") : d.audience.none ? <>{L("من لا موافقة مسجلة له يُستبعد من حملاتك. ", "Contacts without recorded consent are left out. ")}<Link to="/contacts">{L("مراجعة جهات الاتصال", "Review contacts")}</Link></> : L("كل من لم يُمنع جاهز لاستقبال حملاتك.", "Everyone who isn't blocked can receive your campaigns.")}</p></div>
        <div className="panel"><h3>{L("لماذا فشلت رسائل؟", "Why did messages fail?")}</h3>{d.errors.length ? <><ul className="lines">{d.errors.map((e: any) => <li key={e.code}><span className="grow">{metaReason(i, e.code)}</span><strong className="num">{i.n(e.n)}</strong></li>)}</ul><p className="small muted">{L(`${i.n(d.failed)} من ${i.n(d.attempted)} رسالة. `, `${i.n(d.failed)} of ${i.n(d.attempted)} messages. `)}<Link to="/reports">{L("التفاصيل في التقارير", "Details in reports")}</Link></p></> : <p className="muted">{d.attempted ? L("لم تفشل أي رسالة في هذه الفترة.", "No message failed in this period.") : L("إن فشلت رسالة تجد سببها هنا بكلام مفهوم.", "If a message fails, its reason appears here in plain words.")}</p>}</div>
      </div></section>
    <div className="split">{d.campaigns > 0 || cam.data!.length > 0 ? <section className="stack tight"><div className="row between"><h2>{L("آخر الحملات", "Recent campaigns")}</h2><Link to="/campaigns" className="small">{L("عرض الكل", "View all")}</Link></div>
        <ul className="recent">{cam.data!.slice(0, 5).map((c) => <li key={c.id}><Link to={c.status === "draft" ? `/campaigns/${c.id}/edit` : `/campaigns/${c.id}`}><span className="grow"><bdi>{c.name}</bdi><span className="small muted">{c.reason && c.reason !== "user" ? campaignReason(i, c.reason) : c.status === "scheduled" ? L("موعدها ", "Scheduled for ") + i.date(c.scheduledAt!) : i.date(c.startedAt ?? c.createdAt)}</span></span>{c.total > 0 && <span className="mini"><Bar thin d={c.counts!} /></span>}<Badge tone={STATUS[c.status]!.tone}>{L(...STATUS[c.status]!.t)}</Badge><ChevronLeft size={18} className={i.dir === "rtl" ? "" : "mirror"} aria-hidden /></Link></li>)}</ul></section> : <section className="stack tight"><h2>{L("أول حملة لك", "Your first campaign")}</h2><p className="muted">{L("تظهر هنا حملاتك ونتائج كل رسالة: أُرسلت، أو سُلّمت، أو فشلت ولماذا.", "Your campaigns appear here with each message's result: sent, delivered, or failed and why.")}</p></section>}
      <aside className="aside">{wa}<section className="stack tight"><div className="row between"><h2>{L(`باقتك: ${d.plan.nameAr}`, `${d.plan.nameEn} plan`)}</h2>{can(me, "admin") && <Link to="/billing" className="small">{L("إدارة", "Manage")}</Link>}</div><div className="row between small"><span>{L("رسائل هذا الشهر", "Messages this month")}</span><span className="num muted">{L(`${i.n(d.used.messages)} من ${i.n(d.plan.limits.messages_per_month)}`, `${i.n(d.used.messages)} of ${i.n(d.plan.limits.messages_per_month)}`)}</span></div><div className="meter" role="img" aria-label={i.pct(d.used.messages, d.plan.limits.messages_per_month)}><span style={{ width: `${Math.min(100, used * 100)}%` }} /></div></section></aside></div></>;
}
