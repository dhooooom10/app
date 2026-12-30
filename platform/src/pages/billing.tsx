import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Minus, Tag, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import type { Period, Plan, Quote, Subscription } from "../../shared/billing";
import { api, post, put } from "../lib/api";
import { useI18n, type I18n } from "../lib/i18n";
import { errorText, methodText, PAY_STATUS } from "../lib/messages";
import { Badge, Button, Dialog, IconButton, LoadError, Note, PageHead, Segmented, Skeleton, TextField, useFail, useToast } from "../ui/kit";

interface Data {
  plan: { nameAr: string; nameEn: string; limits: Plan["limits"]; state: "free" | "active" | "grace" | "expired"; endsAt: number | null }; used: { contacts: number; numbers: number; messages: number; storage: number; campaigns: number; users: number };
  mode: "live" | "test" | null; graceEndsAt: number | null; vatRate: number; supportEmail: string; current: Subscription | null; next: Subscription | null; plans: Plan[]; history: Subscription[];
  payments: { id: string; status: string; amount: number; refunded: number; method: string; createdAt: number }[]; invoices: { id: string; number: string; type: string; total: number; issuedAt: number }[]; details: { vatNumber: string; address: string }; pending: { id: string; payUrl: string; amount: number } | null;
}
export const limitRows = (i: I18n, l: Plan["limits"]) => {
  const size = `\u2068${l.storage_mb >= 1000 ? `${i.n(l.storage_mb / 1000)} GB` : `${i.n(l.storage_mb)} MB`}\u2069`;
  return [
    { t: i.count(l.messages_per_month, ["لا رسائل", "رسالة واحدة شهرياً", "رسالتان شهرياً", "# رسائل شهرياً", "# رسالة شهرياً", "# رسالة شهرياً"], ["# message a month", "# messages a month"]), on: true },
    { t: i.count(l.contacts, ["لا جهات اتصال", "جهة اتصال واحدة", "جهتا اتصال", "# جهات اتصال", "# جهة اتصال", "# جهة اتصال"], ["# contact", "# contacts"]), on: true },
    { t: l.campaigns_per_month === null ? i.L("حملات بلا حد", "Unlimited campaigns") : i.count(l.campaigns_per_month, ["لا حملات", "حملة واحدة شهرياً", "حملتان شهرياً", "# حملات شهرياً", "# حملة شهرياً", "# حملة شهرياً"], ["# campaign a month", "# campaigns a month"]), on: true },
    { t: i.count(l.numbers, ["لا أرقام واتساب", "رقم واتساب واحد", "رقما واتساب", "# أرقام واتساب", "# رقم واتساب", "# رقم واتساب"], ["# WhatsApp number", "# WhatsApp numbers"]), on: true },
    { t: i.count(l.users, ["لا مستخدمين", "مستخدم واحد", "مستخدمان", "# مستخدمين", "# مستخدماً", "# مستخدم"], ["# user", "# users"]), on: true },
    { t: i.L(`${size} للملفات`, `${size} file storage`), on: true }, { t: i.L("جدولة الحملات", "Campaign scheduling"), on: l.scheduling },
    { t: i.count(l.ai_per_month, ["مساعد الكتابة", "اقتراح واحد من المساعد شهرياً", "اقتراحان من المساعد شهرياً", "# اقتراحات من المساعد شهرياً", "# اقتراحاً من المساعد شهرياً", "# اقتراح من المساعد شهرياً"], ["# writing suggestion a month", "# writing suggestions a month"]), on: l.ai_per_month > 0 },
  ];
};
const day = { dateStyle: "long" } as const;

export function Billing() {
  const i = useI18n(), { L } = i, q = useQuery<Data>({ queryKey: ["billing"], queryFn: () => api("/billing") }), [period, setPeriod] = useState<Period>("month"), [buy, setBuy] = useState<Plan | null>(null), [params, setParams] = useSearchParams();
  const d = q.data, order = params.get("order");
  if (q.error && !d) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (!d) return <><PageHead title={L("الاشتراك والفواتير", "Plan and billing")} /><Skeleton h={120} /><Skeleton h={320} /></>;
  const name = (p: { planAr: string; planEn: string }) => L(p.planAr, p.planEn), cur = d.current;
  const price = (p: Plan) => (period === "month" ? p.priceMonth : p.priceYear), monthly = (p: Plan) => p.priceMonth ?? (p.priceYear ?? 0) / 12;
  const curPlan = cur && d.plans.find((p) => p.id === cur.planId), shown = d.plans.filter((p) => !p.isFree), rows = shown.map((p) => limitRows(i, p.limits));
  const cta = (p: Plan) => cur?.planId === p.id ? L("تجديد", "Renew") : curPlan && d.plan.state === "active" && monthly(p) > monthly(curPlan) ? L("ترقية", "Upgrade") : cur ? L("التحويل إليها", "Switch") : L("اشترك", "Subscribe");
  const meter = (label: string, used: number, max: number | null, f = i.n) => <div className="stack tight"><div className="row between small"><span>{label}</span><span className="num muted">{max === null ? f(used) : L(`${f(used)} من ${f(max)}`, `${f(used)} of ${f(max)}`)}</span></div>{max !== null && <div className="meter" role="img" aria-label={`${label} ${i.pct(used, max)}`}><span style={{ width: `${Math.min(100, (used / Math.max(1, max)) * 100)}%`, ...(used > max && { background: "var(--bad)" }) }} /></div>}</div>;
  const mb = (v: number) => `${i.n(Math.round(v))} MB`, l = d.plan.limits;
  return <>
    <PageHead title={L("الاشتراك والفواتير", "Plan and billing")} />
    {order && <OrderStatus id={order} onDone={() => setParams({}, { replace: true })} />}
    {!order && d.pending && <Note tone="warn"><div className="row between"><span className="grow">{L(`لديك عملية دفع لم تكتمل بمبلغ ${i.money(d.pending.amount)}.`, `You have an unfinished payment of ${i.money(d.pending.amount)}.`)}</span><a className="btn btn-plain btn-sm" href={d.pending.payUrl}>{L("متابعة الدفع", "Continue payment")}</a></div></Note>}
    {d.mode === "test" && <Note>{L("الدفع في وضع الاختبار، ولا تُخصم مبالغ حقيقية.", "Payments are in test mode. No real money is charged.")}</Note>}
    <section className="plan-now">
      <div className="stack tight"><span className="muted">{L("باقتك الحالية", "Your current plan")}</span><strong className="plan-name">{L(d.plan.nameAr, d.plan.nameEn)}</strong>
        <p>{d.plan.state === "active" && cur ? <>{L("تنتهي في ", "Ends on ")}<strong>{i.date(cur.endsAt, day)}</strong>{!d.next && L("، ولا يُخصم منك شيء تلقائياً.", ". Nothing is charged automatically.")}</> : d.plan.state === "grace" ? L(`انتهى اشتراكك، ويستمر حسابك كما هو حتى ${i.date(d.graceEndsAt!, day)}.`, `Your subscription ended. Everything keeps working until ${i.date(d.graceEndsAt!, day)}.`)
          : d.plan.state === "expired" ? L("انتهى اشتراكك وتُطبَّق الآن حدود الباقة المجانية. بياناتك محفوظة كاملة.", "Your subscription ended and the Free plan's limits apply. All your data is safe.") : L("مجانية دون مدة محددة.", "Free, with no end date.")}</p>
        {d.next && <p>{L(`مدفوع مقدماً: باقة ${name(d.next)} من ${i.date(d.next.startsAt, day)} حتى ${i.date(d.next.endsAt, day)}.`, `Paid ahead: ${name(d.next)} from ${i.date(d.next.startsAt, day)} to ${i.date(d.next.endsAt, day)}.`)}</p>}</div>
      <div className="grid-2 plan-use">{meter(L("رسائل هذا الشهر", "Messages this month"), d.used.messages, l.messages_per_month)}{meter(L("جهات الاتصال", "Contacts"), d.used.contacts, l.contacts)}{meter(L("حملات هذا الشهر", "Campaigns this month"), d.used.campaigns, l.campaigns_per_month)}{meter(L("المستخدمون", "Users"), d.used.users, l.users)}{meter(L("أرقام واتساب", "WhatsApp numbers"), d.used.numbers, l.numbers)}{meter(L("الملفات", "Files"), d.used.storage / 1048576, l.storage_mb, mb)}</div>
    </section>

    <section className="stack"><div className="row between"><h2>{L("الباقات", "Plans")}</h2><Segmented label={L("مدة الاشتراك", "Billing period")} value={period} onChange={setPeriod} options={[{ value: "month", label: L("شهري", "Monthly") }, { value: "year", label: L("سنوي", "Yearly") }]} /></div>
      {d.next && <Note>{errorText(i, { code: "subscription_queued" })}</Note>}
      {!d.mode && <Note tone="warn">{errorText(i, { code: "payments_unavailable" })}</Note>}
      <div className="plans" style={{ "--n": shown.length } as React.CSSProperties}>{shown.map((p, k) => { const v = price(p), save = period === "year" && p.priceMonth && p.priceYear ? p.priceMonth * 12 - p.priceYear : 0; return <article key={p.id} className={cur?.planId === p.id ? "mine" : ""}>
        <div><h3>{L(p.nameAr, p.nameEn)}</h3><p className="small muted">{L(p.descriptionAr, p.descriptionEn)}</p></div>
        <div>{v ? <><p className="price num"><bdi>{i.money(v)}</bdi> <span>{period === "month" ? L("شهرياً", "a month") : L("سنوياً", "a year")}</span></p><p className="small muted">{save > 0 && L(`توفر ${i.money(save)} عن الدفع الشهري`, `Save ${i.money(save)} over monthly`)}</p></> : <p className="muted">{L("غير متاحة بهذه المدة", "Not offered for this period")}</p>}</div>
        <Button kind={cur?.planId === p.id || !cur ? "primary" : "plain"} disabled={!v || !d.mode || !!d.next} onClick={() => setBuy(p)} aria-label={`${cta(p)}: ${L(p.nameAr, p.nameEn)}`}>{cta(p)}</Button>
        <ul>{rows[k]!.map((r) => <li key={r.t} className={r.on ? "" : "off"}>{r.on ? <Check size={16} aria-hidden /> : <Minus size={16} aria-label={L("غير متاح", "Not included")} />}<span>{r.t}</span></li>)}</ul>
      </article>; })}</div>
      <p className="muted small">{L("هذه رسوم المنصة فقط. رسوم رسائل واتساب منفصلة عنها، وتدفعها مباشرة إلى Meta وفق أسعارها.", "These are platform fees only. WhatsApp message fees are separate and paid directly to Meta at its rates.")}{d.vatRate > 0 && L(" الأسعار شاملة ضريبة القيمة المضافة.", " Prices include VAT.")}{d.supportEmail && <> {L("تحتاج حدوداً أكبر؟ ", "Need higher limits? ")}<a href={`mailto:${d.supportEmail}`}>{L("راسلنا للاتفاق", "Write to us")}</a>.</>}</p>
    </section>

    <div className="split even">
      <section className="stack"><h2>{L("الفواتير", "Invoices")}</h2>{d.invoices.length ? <div className="table-wrap"><table><tbody>{d.invoices.map((v) => <tr key={v.id}><td><Link className="cell-link" to={`/billing/invoices/${v.id}`}><bdi dir="ltr" className="num">{v.number}</bdi></Link><div className="small muted num">{v.type === "credit_note" && L("إشعار دائن، ", "Credit note, ")}{i.date(v.issuedAt, { dateStyle: "medium" })}</div></td><td className="end num"><bdi>{v.type === "credit_note" && "−"}{i.money(v.total)}</bdi></td></tr>)}</tbody></table></div> : <p className="muted">{L("تظهر فواتيرك هنا بعد أول اشتراك.", "Your invoices appear here after your first subscription.")}</p>}</section>
      <section className="stack"><h2>{L("سجل المدفوعات", "Payments")}</h2>{d.payments.length ? <div className="table-wrap"><table><tbody>{d.payments.map((p) => <tr key={p.id}><td className="num"><bdi>{i.money(p.amount)}</bdi><div className="small muted">{methodText(i, p.method)}، {i.date(p.createdAt)}</div></td><td className="end"><Badge tone={PAY_STATUS[p.status]?.tone}>{i.L(...(PAY_STATUS[p.status]?.t ?? [p.status, p.status]))}</Badge></td></tr>)}</tbody></table></div> : <p className="muted">{L("لا توجد مدفوعات بعد.", "No payments yet.")}</p>}</section>
      {d.history.length > 0 && <section className="stack"><h2>{L("سجل الاشتراكات", "Subscription history")}</h2><div className="table-wrap"><table><tbody>{d.history.map((s) => <tr key={s.id}><td>{name(s)}<div className="small muted num">{i.date(s.startsAt, { dateStyle: "medium" })} {L("إلى", "to")} {i.date(s.endsAt, { dateStyle: "medium" })}</div></td><td className="end small">{s.status === "replaced" ? L("استُبدلت", "Replaced") : s.status === "refunded" ? L("استُردت", "Refunded") : s.startsAt > Date.now() ? L("قادمة", "Upcoming") : s.endsAt > Date.now() ? L("سارية", "Active") : L("انتهت", "Ended")}</td></tr>)}</tbody></table></div></section>}
      <Details d={d.details} />
    </div>
    {buy && <Checkout plan={buy} period={period} test={d.mode === "test"} onClose={() => setBuy(null)} />}
  </>;
}

function Details({ d }: { d: Data["details"] }) {
  const { L } = useI18n(), fail = useFail(), toast = useToast(), [busy, setBusy] = useState(false);
  return <form className="stack" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await put("/billing/details", Object.fromEntries(new FormData(e.currentTarget))); toast("good", L("تم الحفظ، وتظهر في فواتيرك القادمة", "Saved. It will appear on future invoices.")); } catch (x) { fail(x); } finally { setBusy(false); } }}>
    <h2>{L("بيانات الفاتورة", "Invoice details")}</h2><TextField name="vatNumber" dir="ltr" inputMode="numeric" pattern="3\d{13}3" title={L("15 رقماً يبدأ وينتهي بالرقم 3", "15 digits starting and ending with 3")} label={L("الرقم الضريبي لجهتك", "Your VAT number")} hint={L("اختياري", "Optional")} defaultValue={d.vatNumber} /><TextField name="address" label={L("العنوان", "Address")} hint={L("اختياري", "Optional")} maxLength={300} defaultValue={d.address} /><div className="end"><Button type="submit" busy={busy}>{L("حفظ بيانات الفاتورة", "Save invoice details")}</Button></div></form>;
}

function Checkout({ plan, period, test, onClose }: { plan: Plan; period: Period; test: boolean; onClose: () => void }) {
  const i = useI18n(), { L } = i, qc = useQueryClient(), toast = useToast(), [coupon, setCoupon] = useState<string | null | undefined>(undefined), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState<"" | "code" | "pay">("");
  const ask = (c: string | null | undefined) => post<Quote>("/billing/quote", { planId: plan.id, period, coupon: c });
  const q = useQuery({ queryKey: ["quote", plan.id, period, coupon ?? String(coupon)], queryFn: () => ask(coupon), gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false, placeholderData: (p) => p }), v = q.data;
  const apply = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const c = String(new FormData(e.currentTarget).get("code")).trim(); if (!c) return; setBusy("code"); setErr(null); try { const n = await ask(c); qc.setQueryData(["quote", plan.id, period, n.coupon ?? c], n); setCoupon(n.coupon); } catch (x) { setErr(errorText(i, x)); } finally { setBusy(""); } };
  const pay = async () => { if (!v) return; setBusy("pay"); try { const r = await post<{ orderId: string; url: string | null }>("/billing/checkout", { planId: plan.id, period, coupon: v.coupon, total: v.total }); if (r.url) location.href = r.url; else { await Promise.all([qc.invalidateQueries({ queryKey: ["billing"] }), qc.invalidateQueries({ queryKey: ["me"] })]); toast("good", L("تم تفعيل اشتراكك", "Your subscription is active")); onClose(); } } catch (x) { toast("bad", errorText(i, x)); setBusy(""); if ((x as { code?: string }).code !== "payment_gateway") q.refetch(); } };
  const line = (t: string, n: number) => <div className="row between nowrap"><dt>{t}</dt><dd className="num"><bdi>{i.money(n)}</bdi></dd></div>;
  return <Dialog title={L(`باقة ${plan.nameAr}، ${period === "month" ? "شهر" : "سنة"}`, `${plan.nameEn} plan, ${period === "month" ? "1 month" : "1 year"}`)} onClose={onClose}>
    {q.error ? <Note tone="bad">{errorText(i, q.error)}</Note> : !v ? <Skeleton h={200} /> : <>
      <p className="muted">{v.kind === "upgrade" ? L("تبدأ فوراً، ويُحسب لك ما لم تستخدمه من باقتك الحالية.", "Starts right away, with credit for the unused part of your current plan.") : v.kind === "new" ? L("تبدأ فور إتمام الدفع.", "Starts as soon as you pay.") : L(`تبدأ من ${i.date(v.startsAt, day)}، فلا تخسر شيئاً من مدتك الحالية.`, `Starts on ${i.date(v.startsAt, day)}, so you keep all of your current period.`)} {L(`تنتهي في ${i.date(v.endsAt, day)} ولا تتجدد تلقائياً.`, `Ends on ${i.date(v.endsAt, day)} and doesn't renew automatically.`)}</p>
      <dl className="sumup" aria-live="polite">{line(L("سعر الباقة", "Plan price"), v.list)}{v.discount > 0 && line(L(`خصم ${v.coupon}`, `Discount ${v.coupon}`), -v.discount)}{v.credit > 0 && line(L("رصيد باقتك الحالية", "Credit from current plan"), -v.credit)}<div className="row between nowrap total"><dt>{L("المطلوب الآن", "Due now")}</dt><dd className="num"><bdi>{i.money(v.total)}</bdi></dd></div>{v.vat > 0 && <p className="small muted">{L(`يشمل ضريبة القيمة المضافة ${i.money(v.vat)}`, `Includes ${i.money(v.vat)} VAT`)}</p>}</dl>
      {v.coupon ? <div className="row between coupon-on"><span className="row"><Tag size={18} aria-hidden /><bdi>{v.coupon}</bdi></span><IconButton label={L("إزالة القسيمة", "Remove coupon")} onClick={() => setCoupon(null)}><X size={18} /></IconButton></div>
        : <form className="coupon-form" onSubmit={apply}><TextField name="code" label={L("قسيمة الخصم", "Coupon code")} dir="ltr" autoComplete="off" maxLength={40} error={err} onChange={() => setErr(null)} /><Button type="submit" busy={busy === "code"}>{L("تطبيق", "Apply")}</Button></form>}
      <Button kind="primary" busy={busy === "pay"} onClick={pay}>{v.total ? L(`المتابعة لدفع ${i.money(v.total)}`, `Continue to pay ${i.money(v.total)}`) : L("تفعيل الاشتراك", "Activate subscription")}</Button>
      <p className="small muted">{v.total > 0 && (test ? L("تنتقل إلى صفحة دفع تجريبية. ", "You'll go to a test payment page. ") : L("تدفع في صفحة Moyasar الآمنة، ولا تمر بيانات بطاقتك بمنصتنا. ", "You pay on Moyasar's secure page. Your card details never reach us. "))}{L("لا يشمل المبلغ رسوم رسائل واتساب لدى Meta.", "Meta's WhatsApp message fees aren't included.")}</p>
    </>}</Dialog>;
}

/** بعد العودة من صفحة الدفع: لا نفترض النجاح، بل نسأل الخادم حتى يتأكد من البوابة. */
function OrderStatus({ id, onDone }: { id: string; onDone: () => void }) {
  const i = useI18n(), { L } = i, qc = useQueryClient(), began = useRef(Date.now()), done = useRef(false);
  const q = useQuery<{ status: string; lastPayment: string | null; payUrl: string | null }>({ queryKey: ["order", id], queryFn: () => post(`/billing/orders/${id}/refresh`), retry: false, refetchInterval: (x) => (x.state.data?.status === "pending" && Date.now() - began.current < 180_000 ? 3000 : false) });
  const s = q.data;
  useEffect(() => { if (s?.status === "paid" && !done.current) { done.current = true; qc.invalidateQueries({ queryKey: ["billing"] }); qc.invalidateQueries({ queryKey: ["me"] }); } }, [s?.status]);
  if (q.error) return <LoadError error={q.error} retry={() => q.refetch()} />;
  const ok = <Button small onClick={onDone}>{L("حسناً", "OK")}</Button>;
  if (s?.status === "paid") return <Note tone="good"><div className="row between"><span className="grow">{L("تم الدفع وتفعّل اشتراكك. تجد الفاتورة أدناه.", "Payment received and your subscription is active. The invoice is below.")}</span>{ok}</div></Note>;
  if (s?.status === "pending" && s.lastPayment === "failed") return <Note tone="bad"><div className="row between"><span className="grow">{L("رُفضت عملية الدفع. جرّب مرة أخرى أو استخدم بطاقة أخرى.", "The payment was declined. Try again or use another card.")}</span>{s.payUrl && <a className="btn btn-plain btn-sm" href={s.payUrl}>{L("متابعة الدفع", "Continue payment")}</a>}</div></Note>;
  if (s && s.status !== "pending") return <Note tone="warn"><div className="row between"><span className="grow">{L("لم تكتمل عملية الدفع هذه. اختر الباقة وابدأ من جديد.", "This payment wasn't completed. Choose a plan to start again.")}</span>{ok}</div></Note>;
  return <Note><strong>{L("نتأكد من الدفع لدى البوابة…", "Confirming your payment with the gateway…")}</strong><div className="small">{L("يستغرق ذلك ثوانٍ عادةً. يمكنك مغادرة الصفحة، وسنفعّل اشتراكك فور التأكيد.", "This usually takes seconds. You can leave this page; we'll activate your plan once confirmed.")}</div></Note>;
}
