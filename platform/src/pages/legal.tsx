import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import "../landing.css";
import { api } from "../lib/api";
import { brandName } from "../../shared/brand";
import { useI18n } from "../lib/i18n";
import { Logo } from "../ui/logo";

interface Site { seller: { nameAr: string; nameEn: string; crNumber: string; address: string }; supportEmail: string }
type Part = [title: string, ...lines: string[]];
/** تاريخ آخر تعديل في النص. حدّثه مع كل تغيير، واعتمد النص قبل النشر. */
const UPDATED = Date.UTC(2026, 11, 30);

/** صفحات تشترطها Meta وأنظمة حماية البيانات. النص يصف ما تفعله المنصة فعلاً: أي تغيير في purge.ts أو في مزودي الخدمة يُعكس هنا. */
export default function Legal() {
  const i = useI18n(), { L } = i, at = useLocation().pathname, d = useQuery<Site>({ queryKey: ["public-site"], queryFn: () => api("/public/site"), staleTime: 300_000 }).data;
  const brand = brandName(i.locale), who = (d && L(d.seller.nameAr, d.seller.nameEn || d.seller.nameAr)) || brand;
  const pages: Record<string, { t: string; lead: string; parts: Part[] }> = {
    "/privacy": {
      t: L("سياسة الخصوصية", "Privacy policy"),
      lead: L(`توضح هذه الصفحة البيانات التي تعالجها ${brand}، ولماذا، ومتى تُحذف.`, `This page explains what data ${brand} processes, why, and when it is deleted.`),
      parts: [
        [L("من المسؤول عن بياناتك", "Who is responsible"), L(`${who} مسؤولة عن بيانات حسابك في المنصة. أما قوائم جهات الاتصال ومحتوى الرسائل فالمسؤول عنها هو الجهة المشتركة التي رفعتها، ونحن نعالجها بتعليماتها فقط.`, `${who} is the controller of your account data. For contact lists and message content, the subscribing organization that uploaded them is the controller, and we process them only on its instructions.`)],
        [L("ما نجمعه", "What we collect"),
          L("بيانات الحساب: الاسم والبريد واسم الجهة ونوعها، وكلمة المرور بصيغة مشفرة لا يمكن استرجاعها.", "Account data: name, email, organization name and type, and a one-way hash of your password."),
          L("جهات الاتصال التي ترفعها: رقم الجوال والاسم والحقول التي تضيفها، وحالة الموافقة ومصدرها.", "Contacts you upload: phone number, name, the fields you add, and consent status and source."),
          L("الحملات: نص الرسالة والمرفقات، وحالة كل رسالة كما تصلنا من Meta، وضغطات الأزرار وطلبات الإيقاف.", "Campaigns: message text and attachments, delivery status from Meta, button taps and stop requests."),
          L("بيانات من Meta بعد موافقتك في نافذتها: معرّف حساب واتساب للأعمال، والأرقام وجودتها وحدودها، وتكلفة الرسائل، ورمز وصول نحفظه مشفراً.", "From Meta, after you agree in its window: your WhatsApp Business Account ID, phone numbers with their quality and limits, message costs, and an access token stored encrypted."),
          L("سجلات الأمان: عنوان IP ونوع المتصفح ووقت الدخول والعمليات المهمة.", "Security records: IP address, browser type, sign-in time and important actions.")],
        [L("لماذا نستخدمها", "Why we use it"), L("لتشغيل الخدمة التي طلبتها، وإرسال حملاتك، وعرض نتائجها، وحماية الحساب، وإصدار الفواتير. لا نبيع البيانات، ولا نستخدم جهات اتصالك أو بيانات واتساب للإعلان أو لتدريب نماذج ذكاء اصطناعي.", "To run the service you asked for, send your campaigns, show results, protect accounts and issue invoices. We don't sell data, and we don't use your contacts or WhatsApp data for advertising or to train AI models.")],
        [L("من يعالجها معنا", "Who processes it with us"),
          L("Meta: لإرسال الرسائل واستقبال حالتها.", "Meta: to send messages and receive their status."),
          L("Cloudflare: لاستضافة المنصة وقاعدة البيانات والملفات. قد تُعالج البيانات خارج المملكة.", "Cloudflare: to host the platform, database and files. Data may be processed outside Saudi Arabia."),
          L("Moyasar: لمعالجة المدفوعات. لا تصل بيانات بطاقتك إلى خوادمنا.", "Moyasar: to process payments. Your card details never reach our servers."),
          L("Resend: لإرسال رسائل البريد الخاصة بالحساب.", "Resend: to send account emails."),
          L("Anthropic: عند استخدام مساعد الكتابة فقط، ونرسل إليها وصف الحملة الذي تكتبه دون جهات الاتصال.", "Anthropic: only when you use the writing assistant, and only the campaign description you type, never your contacts.")],
        [L("مدة الاحتفاظ", "How long we keep it"),
          L("تبقى بياناتك ما دام حسابك قائماً، ويمكنك حذف جهات الاتصال في أي وقت.", "Your data stays while your account is open, and you can delete contacts at any time."),
          L("بعد 12 شهراً من انتهاء الحملة تُمحى هوية مستلميها وتبقى الأرقام الإجمالية.", "Twelve months after a campaign ends, recipients' identities are erased and only totals remain."),
          L("سجلات الربط التقنية 90 يوماً، وسجل العمليات سنتان.", "Technical integration logs are kept 90 days, and the activity log two years."),
          L("تبقى الفواتير بعد حذف الحساب للمدة التي يفرضها النظام.", "Invoices remain after account deletion for as long as the law requires.")],
        [L("حقوقك", "Your rights"), L("يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو نسخة منها أو حذفها، وسحب موافقتك. إن وصلتك رسالة من جهة تستخدم المنصة فتواصل معها، أو راسلنا ونحيل طلبك إليها.", "You can ask to access, correct, copy or delete your data, and withdraw consent. If you received a message from an organization that uses the platform, contact it, or write to us and we'll pass your request on.")],
        [L("ملفات الارتباط", "Cookies"), L("نستخدم ملف ارتباط واحداً ضرورياً لإبقائك مسجلاً. لا نستخدم ملفات تتبع أو إعلانات. تفتح مكتبة Meta فقط في صفحة ربط الرقم.", "We use one essential cookie to keep you signed in. No tracking or advertising cookies. Meta's library loads only on the page where you connect a number.")],
      ],
    },
    "/terms": {
      t: L("شروط الاستخدام", "Terms of use"),
      lead: L(`باستخدامك ${brand} توافق على هذه الشروط بينك وبين ${who}.`, `By using ${brand} you agree to these terms between you and ${who}.`),
      parts: [
        [L("الخدمة", "The service"), L("منصة لإدارة حملات الرسائل عبر WhatsApp Business Platform الرسمية من Meta. المنصة مستقلة وليست تابعة لـ Meta، ويخضع استخدامك أيضاً لشروط Meta وسياساتها.", "A platform for managing message campaigns through Meta's official WhatsApp Business Platform. It is independent and not affiliated with Meta, and Meta's own terms and policies also apply to you.")],
        [L("التزاماتك", "Your responsibilities"),
          L("ترسل فقط إلى من وافق على استقبال رسائلك، وتحتفظ بما يثبت الموافقة.", "Message only people who agreed to hear from you, and keep proof of that consent."),
          L("تحترم طلبات الإيقاف. المنصة تستبعد من طلب الإيقاف تلقائياً، ولا يجوز التحايل على ذلك.", "Respect stop requests. The platform excludes people who ask to stop, and you may not work around this."),
          L("لا ترسل محتوى مخالفاً للأنظمة أو لسياسات واتساب للأعمال، ولا تنتحل صفة جهة أخرى.", "Don't send content that breaks the law or WhatsApp's business policies, and don't impersonate others."),
          L("تحافظ على سرية حسابك، وتتحمل ما يتم من خلاله.", "Keep your account secure. You are responsible for what happens through it.")],
        [L("الرسوم", "Fees"), L("تدفع اشتراك المنصة مقدماً بحسب الباقة. رسوم الرسائل منفصلة وتدفعها مباشرة إلى Meta. لا يتجدد الاشتراك تلقائياً، وتنبهك المنصة قبل انتهائه.", "Platform plans are paid in advance. Message fees are separate and paid directly to Meta. Plans don't renew automatically, and we remind you before they end.")],
        [L("حدود الخدمة", "Service limits"), L("قرارات Meta بشأن القوالب والأرقام وجودتها وحدود الإرسال والتسليم خارجة عن سيطرتنا، ولا نضمن تسليم رسالة بعينها أو نتيجة تجارية.", "Meta decides on templates, numbers, quality, sending limits and delivery. We don't guarantee that any specific message is delivered or any business outcome.")],
        [L("الإيقاف والإنهاء", "Suspension and ending"), L("يمكنك حذف حسابك في أي وقت من الإعدادات. ونوقف الحساب الذي يخالف هذه الشروط أو سياسات Meta أو يعرّض الآخرين للضرر.", "You can delete your account in Settings at any time. We suspend accounts that break these terms or Meta's policies, or that put others at risk.")],
        [L("النظام المطبق", "Governing law"), L("تخضع هذه الشروط لأنظمة المملكة العربية السعودية.", "These terms are governed by the laws of Saudi Arabia.")],
      ],
    },
    "/data-deletion": {
      t: L("حذف البيانات", "Data deletion"),
      lead: L("طرق حذف بياناتك من المنصة، وما يحدث بعد كل طريقة.", "How to delete your data, and what happens after each step."),
      parts: [
        [L("حذف الحساب كاملاً", "Delete the whole account"), L("ادخل بحساب المالك، ثم افتح الإعدادات، ثم «حذف الحساب»، وأدخل كلمة المرور. تُحذف فوراً جهات الاتصال والحملات والرسائل والملفات وبيانات الربط مع Meta. تبقى الفواتير وحدها لأنها سجل محاسبي.", "Sign in as the owner, open Settings, choose Delete account and enter your password. Contacts, campaigns, messages, files and Meta connection data are deleted right away. Only invoices remain, as accounting records.")],
        [L("فصل حساب واتساب فقط", "Disconnect WhatsApp only"), L("افتح «رقم واتساب» ثم «فصل». نحذف رمز الوصول ويتوقف الإرسال. ويمكنك أيضاً إزالة التطبيق من إعدادات النشاط التجاري في Meta.", "Open WhatsApp number and choose Disconnect. We delete the access token and sending stops. You can also remove the app in Meta Business Settings.")],
        [L("إن كنت مستلماً لرسالة", "If you received a message"), L("اضغط «إيقاف الرسائل» في الرسالة أو رد بكلمة «إيقاف»، فلا تصلك رسائل تلك الجهة. ولحذف بياناتك راسلها، أو راسلنا برقمك واسم الجهة.", "Tap Stop messages or reply STOP and that organization can't message you again. To have your data deleted, contact it, or write to us with your number and its name.")],
        [L("الطلب بالبريد", "Request by email"), d?.supportEmail ? L(`راسلنا على ${d.supportEmail} من البريد المسجل. نرد خلال 30 يوماً.`, `Write to ${d.supportEmail} from your registered email. We reply within 30 days.`) : L("راسلنا على بريد الدعم من البريد المسجل. نرد خلال 30 يوماً.", "Write to our support email from your registered address. We reply within 30 days.")],
      ],
    },
  };
  const p = pages[at] ?? pages["/privacy"]!;
  useEffect(() => { document.title = `${p.t} · ${brand}`; scrollTo(0, 0); }, [at, i.locale]);
  return <div className="land">
    <header className="land-top"><Link to="/"><Logo size={30} /></Link><span className="grow" /><button type="button" className="btn btn-quiet btn-sm" lang={L("en", "ar")} onClick={() => i.setLocale(i.locale === "ar" ? "en" : "ar")}>{L("English", "العربية")}</button></header>
    <main className="legal"><h1>{p.t}</h1><p className="lead">{p.lead}</p><p className="small muted">{L("آخر تحديث: ", "Last updated: ")}{i.date(UPDATED, { dateStyle: "long", timeZone: "UTC" })}</p>
      {p.parts.map(([t, ...x]) => <section key={t}><h2>{t}</h2>{x.length > 1 ? <ul>{x.map((l) => <li key={l}>{l}</li>)}</ul> : <p>{x[0]}</p>}</section>)}
      <section><h2>{L("التواصل", "Contact")}</h2><p>{who}{d?.seller.crNumber && L(`، السجل التجاري ${d.seller.crNumber}`, `, commercial registration ${d.seller.crNumber}`)}{d?.seller.address && L(`، ${d.seller.address}`, `, ${d.seller.address}`)}</p>{d?.supportEmail && <a href={`mailto:${d.supportEmail}`}><bdi>{d.supportEmail}</bdi></a>}</section>
    </main><footer className="land-foot"><LegalLinks /></footer></div>;
}
export function LegalLinks() {
  const { L } = useI18n();
  return <nav className="legal-links small" aria-label={L("الصفحات القانونية", "Legal")}><Link to="/privacy">{L("الخصوصية", "Privacy")}</Link><Link to="/terms">{L("الشروط", "Terms")}</Link><Link to="/data-deletion">{L("حذف البيانات", "Data deletion")}</Link></nav>;
}
