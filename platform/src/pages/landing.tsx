import { useQuery } from "@tanstack/react-query";
import { Check, CheckCheck, CircleCheck, FileSpreadsheet, Languages, Minus, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { Period, Plan } from "../../shared/billing";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { Segmented, Skeleton } from "../ui/kit";
import { LegalLinks } from "./legal";
import { BRAND, brandName } from "../../shared/brand";
import { Logo, Mark } from "../ui/logo";
import { Bubble } from "../ui/preview";
import { Glow, Play, Tilt } from "../ui/pointer";
import { Num, Track } from "../ui/track";
import { limitRows } from "./billing";
import "../landing.css";

/** مشهد إنشاء حملة: أربع خطوات تتقدم وحدها حتى يلمسها الزائر. */
function Scene() {
  const i = useI18n(), { L } = i, still = useReducedMotion(), [at, setAt] = useState(0), [auto, setAuto] = useState(true);
  const run = auto && !still;
  useEffect(() => { if (!run) return; const t = setTimeout(() => setAt((k) => (k + 1) % 4), at === 3 ? 5200 : 3400); return () => clearTimeout(t); }, [at, run]);
  const steps = [L("المستلمون", "Recipients"), L("الرسالة", "Message"), L("الفحص", "Check"), L("الإرسال", "Sending")];
  const names = L("نورة العتيبي,خالد الشمري,سارة القحطاني", "Noura Ali,Khalid Omar,Sara Nasser").split(","), state = [L("مقروءة", "Read"), L("تم التسليم", "Delivered"), L("مرسلة", "Sent")];
  const line = (k: number, c: ReactNode, cls = "") => <motion.li key={k} className={cls} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + k * 0.18, duration: 0.3 }}>{c}</motion.li>;
  const scene = [
    <div className="stack" key="0"><div className="sc-file"><FileSpreadsheet size={26} color="var(--brand)" aria-hidden /><div className="grow"><strong><bdi>{L("عملاء الرياض.xlsx", "riyadh-customers.xlsx")}</bdi></strong><motion.div className="meter"><motion.span initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 0.9, ease: "easeOut" }} style={{ transition: "none" }} /></motion.div></div></div>
      <ul className="sc-list">{line(2, <><span>{L("أرقام صالحة", "Valid numbers")}</span><b className="num">{i.n(1240)}</b></>)}{line(3, <><span>{L("مكررة، دُمجت", "Duplicates, merged")}</span><b className="num">{i.n(36)}</b></>)}{line(4, <><span>{L("غير صالحة، استُبعدت", "Invalid, left out")}</span><b className="num">{i.n(12)}</b></>)}</ul></div>,
    <div className="paper" key="1"><Bubble d={{ headerType: "NONE", headerText: "", body: L("أهلاً {{1}}،\nطلبك رقم {{2}} جاهز للاستلام من فرع {{3}}.\nنسعد بخدمتك.", "Hi {{1}},\nOrder {{2}} is ready to collect from our {{3}} branch.\nThank you."), footer: "", language: i.locale, buttons: [{ type: "QUICK_REPLY", text: L("سأستلمه اليوم", "I'll collect it today") }], values: { 1: names[0]!, 2: "4821", 3: L("العليا", "Olaya") } }} /></div>,
    <ul className="sc-list checks-mini" key="2">{[L("القالب معتمد من Meta", "Template approved by Meta"), L("كل المتغيرات مكتملة", "All variables complete"), L("ضمن حد الإرسال لرقمك", "Within your number's limit")].map((t, k) => line(k, <><CircleCheck size={20} color="var(--good)" aria-hidden /><span className="grow">{t}</span></>))}{line(3, <><TriangleAlert size={20} color="var(--warn)" aria-hidden /><span className="grow">{L("8 دون موافقة مسجلة، سيُستبعدون", "8 without consent will be excluded")}</span></>)}</ul>,
    <div className="stack" key="3"><ul className="sc-list">{names.map((n, k) => line(k, <><span className="grow"><bdi>{n}</bdi></span>{k < 2 ? <CheckCheck size={18} color={k ? "var(--ink-3)" : "var(--s-read)"} aria-hidden /> : <Check size={18} color="var(--ink-3)" aria-hidden />}<span className="small">{state[k]}</span></>))}</ul>
      <div className="bar" aria-hidden>{[["var(--s-read)", 58], ["var(--s-delivered)", 26], ["var(--s-sent)", 13], ["var(--s-failed)", 3]].map(([c, w]) => <motion.span key={c} style={{ background: c as string, transition: "none" }} initial={{ width: 0 }} animate={{ width: `${w}%` }} transition={{ duration: 1.2, delay: 0.4, ease: "easeOut" }} />)}</div></div>,
  ];
  return <figure className="scene" aria-label={L("مثال توضيحي لإنشاء حملة", "An example of creating a campaign")}>
    <div className="sc-tabs">{steps.map((t, k) => <button key={t} type="button" aria-pressed={k === at} onClick={() => { setAuto(false); setAt(k); }}><span>{t}</span>{k === at && <motion.i layoutId="sc" />}</button>)}</div>
    <div className="sc-body" onClick={() => { setAuto(false); setAt((k) => (k + 1) % 4); }}><AnimatePresence mode="wait"><motion.div key={`${at}${i.locale}`} initial={{ opacity: 0, x: i.dir === "rtl" ? -14 : 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.24 }}>{scene[at]}</motion.div></AnimatePresence></div>
    <figcaption className="small muted">{L("مثال توضيحي", "Illustration")}</figcaption></figure>;
}

export default function Landing() {
  const i = useI18n(), { L } = i, [period, setPeriod] = useState<Period>("month");
  const q = useQuery<{ plans: Plan[]; vatRate: number; supportEmail: string }>({ queryKey: ["public-plans"], queryFn: () => api("/public/plans"), staleTime: 300_000 }), d = q.data;
  useEffect(() => { document.title = `${brandName(i.locale)} | ${L("رسائلك تصل بذكاء", "Your messages, delivered smartly")}`; }, [i.locale]);
  const nav = [["#how", L("طريقة العمل", "How it works")], ["#features", L("المزايا", "Features")], ["#pricing", L("الأسعار", "Pricing")], ["#faq", L("الأسئلة", "FAQ")]] as const;
  const start = <Link className="btn btn-primary btn-lg" to="/register">{L("ابدأ الآن", "Start now")}</Link>;
  const free = d?.plans.find((p) => p.isFree), paid = d?.plans.filter((p) => !p.isFree) ?? [];
  const how = [
    [L("اربط رقمك", "Connect your number"), L("من نافذة Meta الرسمية، ويبقى الرقم والحساب باسم جهتك.", "In Meta's official window. The number and account stay yours.")],
    [L("ارفع قائمتك", "Upload your list"), L("ملف Excel أو CSV. ننظّف الأرقام ونزيل المكرر ونبيّن ما استُبعد ولماذا.", "Excel or CSV. We clean numbers, merge duplicates and show what was left out and why.")],
    [L("اكتب رسالتك", "Write your message"), L("أضف الاسم والمدينة ورقم الطلب، ثم أرسل النص لاعتماد Meta من المكان نفسه.", "Add name, city or order number, then submit it for Meta's approval from the same place.")],
    [L("راجع وأرسل", "Review and send"), L("الآن أو في موعد تحدده، ثم تابع كل رسالة حتى تُسلَّم.", "Now or on schedule, then follow each message until it's delivered.")],
  ];
  const faq = [
    [L("هل تعتمد المنصة على واتساب ويب؟", "Does the platform use WhatsApp Web?"), L("لا. الإرسال كله عبر WhatsApp Business Platform الرسمية من Meta، لذلك تلزم موافقة المستلمين وقوالب معتمدة، وتسري حدود Meta على رقمك.", "No. Everything is sent through Meta's official WhatsApp Business Platform, so recipient consent, approved templates and Meta's limits apply.")],
    [L("هل أحتاج رقماً جديداً؟", "Do I need a new number?"), L("يمكنك استخدام رقم جديد أو رقم يعمل على تطبيق واتساب للأعمال إذا كان مؤهلاً لدى Meta. تظهر لك الخيارات أثناء الربط.", "Use a new number, or one on the WhatsApp Business app if Meta considers it eligible. You'll see the options while connecting.")],
    [L("كم تكلفة الرسائل؟", "What do messages cost?"), L("تدفع للمنصة اشتراكاً ثابتاً، وتدفع رسوم الرسائل لـ Meta مباشرة بحسب بلد المستلم ونوع الرسالة. لا نضيف عليها شيئاً.", "You pay us a fixed subscription and pay message fees to Meta directly, based on country and message type. We add nothing on top.")],
    [L("كم يستغرق اعتماد القالب؟", "How long does approval take?"), L("غالباً دقائق، وقد يمتد إلى 24 ساعة أو أكثر. القرار لدى Meta، ونعرض لك سبب الرفض إن حدث.", "Often minutes, sometimes 24 hours or more. Meta decides, and we show you the reason if it's rejected.")],
    [L("هل يمكن الإرسال لأي قائمة أرقام؟", "Can I message any list?"), L("لا. يلزم أن يكون المستلم قد وافق على استقبال رسائلك. نسجّل مصدر الموافقة، ونستبعد من لم يوافق، ونوقف الإرسال فوراً لمن يطلب ذلك.", "No. Recipients must have agreed to hear from you. We record where consent came from, exclude anyone without it, and stop at once when asked.")],
    [L("هل يتجدد الاشتراك تلقائياً؟", "Does the subscription renew by itself?"), L("لا. تدفع للمدة التي تختارها، ونذكّرك قبل انتهائها.", "No. You pay for the period you choose, and we remind you before it ends.")],
  ];
  const feats: [string, string, ReactNode][] = [
    [L("تعرف ما سيحدث قبل أن ترسل", "Know what will happen before you send"), L("فحص واحد يقرأ القائمة والقالب والمتغيرات وحدود رقمك. ما يمنع الإرسال يوقفه، وما يحتاج انتباهك يشرحه لك.", "One check reads your list, template, variables and limits. Blockers stop the launch; the rest is explained."),
      <dl className="figs review" key="a">{([[L("سيستلمون", "Will receive"), 1232], [L("مكررة", "Duplicates"), 36], [L("دون موافقة", "No consent"), 8]] as const).map(([t, v]) => <div key={t}><dt>{t}</dt><dd><Num value={v} from={0} /></dd></div>)}</dl>],
    [L("نتيجة كل رسالة، لا متوسطات فقط", "Every message's result, not just averages"), L("مرسلة، أو تم تسليمها، أو قُرئت، أو فشلت مع السبب بكلام مفهوم. وتعرف من ضغط أي زر، فتتابع معه وحده.", "Sent, delivered, read, or failed with a plain reason. See who tapped which button and follow up with just them."), <Track key="b" play d={{ total: 1232, accepted: 1204, delivered: 1131, read: 842, failed: 28, attempted: 1232 }} />],
    [L("نص أوضح في دقيقة", "Clearer copy in a minute"), L("اكتب هدفك، ويقترح المساعد صياغة مهنية ومختصرة ورسمية. تعدّلها كما تشاء، ولا يُرسل شيء دون مراجعتك.", "Describe your goal and get professional, short and formal versions. Edit freely; nothing goes out without your review."),
      <div className="paper" key="c"><Bubble d={{ headerType: "NONE", headerText: "", body: L("مرحباً {{name}}، نفتتح فرعنا الجديد في {{city}} يوم {{date}}، ويسعدنا حضورك.", "Hi {{name}}, our new {{city}} branch opens on {{date}}. We'd love to see you."), footer: "", language: i.locale, buttons: [{ type: "QUICK_REPLY", text: L("سأحضر", "I'll be there") }], values: {} }} /></div>],
  ];
  const more = [L("جدولة الحملات بتوقيت منطقتك", "Scheduling in your time zone"), L("أكثر من رقم لفروعك وأقسامك", "Several numbers for branches and teams"), L("صلاحيات محددة لكل عضو في الفريق", "Roles for each team member"), L("إيقاف الحملة واستكمالها في أي لحظة", "Pause and resume at any moment"), L("قائمة منع تُحدَّث وحدها لمن يطلب الإيقاف", "A block list that updates itself"), L("تصدير النتائج إلى Excel", "Export results to Excel")];
  return <div className="land">
    <header className="land-top"><Link to="/" className="brand"><Logo size={32} /></Link><nav aria-label={L("أقسام الصفحة", "Page sections")}>{nav.map(([h, t]) => <a key={h} href={h}>{t}</a>)}</nav>
      <div className="row nowrap"><button type="button" className="icon-btn" aria-label={i.locale === "ar" ? "English" : "العربية"} onClick={() => i.setLocale(i.locale === "ar" ? "en" : "ar")}><Languages size={20} /></button><Link className="btn btn-quiet" to="/login">{L("دخول", "Sign in")}</Link><Link className="btn btn-primary not-sm" to="/register">{L("ابدأ الآن", "Start now")}</Link></div></header>
    <main>
      <section className="hero-field"><Glow /><div className="hero"><div className="hero-copy"><h1>{L("أرسل رسائلك إلى جمهورك… وأدر حملاتك بذكاء", "Reach your audience, and run your campaigns smartly")}</h1><p>{L(`${BRAND.ar} منصة لإرسال حملات واتساب من رقمك الرسمي: ترفع قائمتك، تكتب رسالتك، وتتابع وصولها رسالة برسالة.`, `${BRAND.en} sends WhatsApp campaigns from your own official number: upload your list, write your message, and follow every delivery.`)}</p>
        <div className="row">{start}<a className="btn btn-quiet btn-lg" href="#how">{L("شاهد طريقة العمل", "See how it works")}</a></div>{free && <p className="small muted">{L("تبدأ مجاناً، دون بطاقة بنكية.", "Start free, no card needed.")}</p>}</div><Tilt><Scene /></Tilt></div></section>

      <section id="how" className="wrap"><h2>{L("من ملف Excel إلى رسالة مقروءة", "From a spreadsheet to a read message")}</h2><ol className="how">{how.map(([t, s], k) => <li key={t}><span className="num" aria-hidden>{i.n(k + 1)}</span><h3>{t}</h3><p>{s}</p></li>)}</ol></section>

      <section id="features" className="wrap feats">{feats.map(([t, s, v]) => <div key={t} className="feat"><div><h2>{t}</h2><p>{s}</p></div><div className="feat-v lit"><Play>{(k) => <Fragment key={k}>{v}</Fragment>}</Play></div></div>)}
        <ul className="more">{more.map((t) => <li key={t}><Check size={18} color="var(--brand)" aria-hidden />{t}</li>)}</ul></section>

      <section className="band"><div className="wrap"><Mark size={64} dark /><div><h2>{L("رسمي من أول رسالة", "Official from the first message")}</h2><p>{L("نعمل على WhatsApp Business Platform من Meta وحدها. لا أتمتة لواتساب ويب، ولا تجاوز لحدود الإرسال، ولا رسائل لمن لم يوافق. هكذا يبقى رقمك سليماً وتبقى ثقة جمهورك.", "We run only on Meta's WhatsApp Business Platform. No WhatsApp Web automation, no bypassing limits, no messages without consent. That keeps your number healthy and your audience's trust intact.")}</p></div></div></section>

      <section id="pricing" className="wrap"><div className="row between"><h2>{L("أسعار واضحة", "Clear pricing")}</h2>{paid.length > 0 && <Segmented label={L("مدة الاشتراك", "Billing period")} value={period} onChange={setPeriod} options={[{ value: "month", label: L("شهري", "Monthly") }, { value: "year", label: L("سنوي", "Yearly") }]} />}</div>
        {q.error ? <p className="muted">{L("تعذّر تحميل الأسعار الآن. حدّث الصفحة، أو أنشئ حسابك وتجدها في صفحة الاشتراك.", "Prices didn't load. Refresh, or find them in your account.")}</p> : !d ? <Skeleton h={360} /> : <>
          {free && <p className="free"><span className="grow"><strong>{L(`${free.nameAr}: مجاناً`, `${free.nameEn}: free`)}</strong> <span className="muted">{L("جرّب المنصة برقمك قبل أن تختار باقة. ", "Try it with your own number first. ")}{limitRows(i, free.limits).slice(0, 2).map((r) => r.t).join(L("، ", ", "))}.</span></span><Link className="btn btn-plain" to="/register">{L("ابدأ مجاناً", "Start free")}</Link></p>}
          {paid.length > 0 && <div className="plans" style={{ "--n": paid.length } as React.CSSProperties}>{paid.map((p) => { const v = period === "month" ? p.priceMonth : p.priceYear, save = period === "year" && p.priceMonth && p.priceYear ? p.priceMonth * 12 - p.priceYear : 0; return <article key={p.id}><div><h3>{L(p.nameAr, p.nameEn)}</h3><p className="small muted">{L(p.descriptionAr, p.descriptionEn)}</p></div>
            <div>{v ? <><p className="price num"><bdi>{i.money(v)}</bdi> <span>{period === "month" ? L("شهرياً", "a month") : L("سنوياً", "a year")}</span></p><p className="small muted">{save > 0 && L(`توفر ${i.money(save)} عن الدفع الشهري`, `Save ${i.money(save)} over monthly`)}</p></> : <p className="muted">{L("غير متاحة بهذه المدة", "Not offered for this period")}</p>}</div>
            <Link className="btn btn-plain" to="/register" aria-label={`${L("ابدأ الآن", "Start now")}: ${L(p.nameAr, p.nameEn)}`}>{L("ابدأ الآن", "Start now")}</Link><ul>{limitRows(i, p.limits).map((r) => <li key={r.t} className={r.on ? "" : "off"}>{r.on ? <Check size={16} aria-hidden /> : <Minus size={16} aria-label={L("غير متاح", "Not included")} />}<span>{r.t}</span></li>)}</ul></article>; })}</div>}
          <p className="small muted">{L("رسوم رسائل واتساب منفصلة، وتدفعها مباشرة إلى Meta وفق أسعارها.", "WhatsApp message fees are separate and paid directly to Meta at its rates.")}{d.vatRate > 0 && L(" الأسعار شاملة ضريبة القيمة المضافة.", " Prices include VAT.")}</p></>}</section>

      <section id="faq" className="wrap faq"><h2>{L("أسئلة قبل أن تبدأ", "Before you start")}</h2><div>{faq.map(([a, b]) => <details key={a}><summary>{a}</summary><p>{b}</p></details>)}</div></section>
      <section className="wrap last"><h2>{L("رسالتك القادمة تستحق أن تصل", "Your next message deserves to arrive")}</h2><p>{L("أنشئ حسابك، واربط رقمك، وجرّب حملة على أرقامك أولاً.", "Create an account, connect your number, and try a campaign on your own phones first.")}</p>{start}</section>
    </main>
    <footer className="land-foot"><Logo size={26} /><p className="small muted grow">{L(`${BRAND.ar} منصة مستقلة تستخدم WhatsApp Business Platform، وليست تابعة لـ Meta أو واتساب ولا معتمدة منهما. واتساب علامة تجارية لشركة WhatsApp LLC.`, `${BRAND.en} is an independent platform that uses the WhatsApp Business Platform. It isn't affiliated with or endorsed by Meta or WhatsApp. WhatsApp is a trademark of WhatsApp LLC.`)}</p><LegalLinks />{d?.supportEmail && <a className="small" href={`mailto:${d.supportEmail}`}><bdi>{d.supportEmail}</bdi></a>}</footer>
  </div>;
}
