import { useQuery } from "@tanstack/react-query";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Link } from "react-router";
import { api } from "../lib/api";
import { useMe } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { RevenueChart } from "../ui/chart";
import { LoadError, Note, PageHead, Skeleton } from "../ui/kit";

export function Overview() {
  const i = useI18n(), { L } = i, me = useMe().data!, q = useQuery<any>({ queryKey: ["admin", "overview"], queryFn: () => api("/admin/overview"), refetchInterval: 300_000 }), d = q.data;
  if (q.error && !d) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (!d) return <><PageHead title={L("نظرة عامة", "Overview")} /><Skeleton h={110} /><Skeleton h={260} /></>;
  const fig = (t: string, v: string, s?: string) => <div><dt>{t}</dt><dd className="num"><bdi>{v}</bdi></dd>{s && <span className="small muted">{s}</span>}</div>;
  const s = d.setup, setup = [
    { ok: s.seller, t: L("بيانات البائع على الفواتير", "Seller details on invoices"), to: "/admin/settings" }, { ok: !!s.payments, t: s.payments === "test" ? L("Moyasar متصلة بمفتاح اختبار", "Moyasar connected with a test key") : L("مفاتيح Moyasar", "Moyasar keys") },
    { ok: !!s.paymentWebhookAt, t: s.paymentWebhookAt ? L(`وصل آخر إشعار من Moyasar في \u2068${i.date(s.paymentWebhookAt)}\u2069`, `Last Moyasar webhook: ${i.date(s.paymentWebhookAt)}`) : L("لم يصل أي إشعار من Moyasar بعد", "No Moyasar webhook received yet") },
    { ok: s.meta, t: L("إعدادات تطبيق Meta", "Meta app settings") }, { ok: s.mail, t: L("خدمة البريد من نطاقك", "Email from your own domain") },
    { ok: me.user.twoFactor, t: L("التحقق بخطوتين لحسابك", "Two-step sign-in on your account"), to: "/settings" },
    { ok: s.signups, t: s.signups ? L("التسجيل مفتوح للجميع", "Sign-up is open to everyone") : L("التسجيل للمدعوين فقط", "Sign-up is by invitation only") },
  ];
  const line = (t: string, v: number, to?: string) => <div className="row between nowrap"><dt>{to ? <Link to={to}>{t}</Link> : t}</dt><dd className="num">{i.n(v)}</dd></div>;
  return <><PageHead title={L("نظرة عامة", "Overview")} />
    {!d.live && <Note>{L("الإيراد المعروض من مدفوعات تجريبية، لأن Moyasar في وضع الاختبار.", "Revenue shown comes from test payments because Moyasar is in test mode.")}</Note>}
    {d.today && d.today.left < d.today.max * 0.3 && <Note tone="warn">{L(`بقي من سعة المنصة اليوم ${i.n(d.today.left)} رسالة من ${i.n(d.today.max)}، وتتجدد عند 3 صباحاً. إن تكرر هذا التنبيه فقد حان الانتقال إلى خطة Workers Paid.`, `${i.n(d.today.left)} of ${i.n(d.today.max)} messages left in today's capacity, renewing at 3 am Riyadh time. If you see this often, it's time to move to Workers Paid.`)}</Note>}
    <dl className="figs big">{fig(L("إيراد هذا الشهر", "Revenue this month"), i.money(d.revenueMonth), L("بعد خصم المستردات", "Net of refunds"))}{fig(L("اشتراكات مدفوعة سارية", "Paid subscriptions"), i.n(d.subscriptions.paid))}{fig(L("العملاء", "Customers"), i.n(d.customers.total), L(`أرسل منهم خلال 30 يوماً: ${i.n(d.customers.active)}`, `${i.n(d.customers.active)} sent in the last 30 days`))}{fig(L("رسائل هذا الشهر", "Messages this month"), i.n(d.messages.month), L(`${i.n(d.messages.total)} إجمالاً`, `${i.n(d.messages.total)} all time`))}</dl>
    <div className="split"><section className="stack"><h2>{L("الإيراد الشهري بالريال", "Monthly revenue, SAR")}</h2>{d.revenue.some((r: any) => r.total > 0) ? <RevenueChart data={d.revenue} /> : <p className="muted">{L("يظهر الرسم بعد أول اشتراك مدفوع.", "The chart appears after your first paid subscription.")}</p>}</section>
      <aside className="aside">
        <section><h2>{L("الاشتراكات", "Subscriptions")}</h2><dl className="stack tight">{line(L("في مهلة السداد", "In grace period"), d.subscriptions.grace, "/admin/customers?state=grace")}{line(L("منتهية", "Expired"), d.subscriptions.expired, "/admin/customers?state=expired")}{line(L("ممنوحة دون دفع", "Granted without payment"), d.subscriptions.granted)}{line(L("حسابات موقوفة", "Suspended accounts"), d.customers.suspended, "/admin/customers?state=suspended")}</dl></section>
        <section><h2>{L("أرقام واتساب", "WhatsApp numbers")}</h2><dl className="stack tight">{line(L("مرتبطة", "Linked"), d.whatsapp.numbers, "/admin/whatsapp")}{line(L("جودتها منخفضة", "Low quality"), d.whatsapp.red, "/admin/whatsapp")}{line(L("جودتها متوسطة", "Medium quality"), d.whatsapp.yellow, "/admin/whatsapp")}{line(L("انقطع ربطها", "Disconnected"), d.whatsapp.disconnected, "/admin/whatsapp")}{line(L("أخطاء ربط خلال 24 ساعة", "Integration errors, 24 h"), d.errors24h, "/admin/logs")}{d.today && line(L("سعة اليوم المتبقية، رسالة", "Messages left today"), d.today.left)}</dl></section>
        <section><h2>{L("جاهزية المنصة", "Platform readiness")}</h2><ul className="setup">{setup.map((x) => <li key={x.t}>{x.ok ? <CircleCheck size={18} className="ok" aria-label={L("جاهز", "Ready")} /> : <CircleAlert size={18} className="no" aria-label={L("ناقص", "Missing")} />}{!x.ok && x.to ? <Link to={x.to}>{x.t}</Link> : <span>{x.t}</span>}</li>)}</ul></section>
      </aside></div></>;
}
