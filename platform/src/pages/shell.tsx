import { useQueryClient } from "@tanstack/react-query";
import { ChartNoAxesColumn, ContactRound, Gauge, House, Languages, LogOut, MessageSquareText, Send, Settings as Cog } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { api, post } from "../lib/api";
import { can, useMe } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { brandName } from "../../shared/brand";
import { Logo } from "../ui/logo";
import { Button, Note, useFail, useToast } from "../ui/kit";

export function useLogout() { const qc = useQueryClient(), go = useNavigate(); return async () => { await post("/auth/logout").catch(() => {}); qc.clear(); go("/login"); }; }

export function Shell() {
  const i = useI18n(), me = useMe().data!, at = useLocation(), fail = useFail(), toast = useToast();
  const main = useRef<HTMLElement>(null), first = useRef(true), [over, setOver] = useState("");
  const nav = [
    { to: "/", t: i.L("الرئيسية", "Home"), I: House, g: "hop" }, { to: "/campaigns", t: i.L("الحملات", "Campaigns"), I: Send, g: "fly" }, { to: "/contacts", t: i.L("جهات الاتصال", "Contacts"), I: ContactRound, g: "nod" },
    { to: "/messages", t: i.L("القوالب", "Templates"), I: MessageSquareText, g: "pop" }, { to: "/reports", t: i.L("التقارير", "Reports"), I: ChartNoAxesColumn, g: "rise" }, { to: "/settings", t: i.L("الإعدادات", "Settings"), I: Cog, g: "turn" },
  ];
  // رقم واتساب والاشتراك صفحتان داخل الإعدادات
  const part = "/" + at.pathname.split("/")[1], inSettings = ["/settings", "/whatsapp", "/billing"].includes(part), section = inSettings ? "/settings" : part;
  const tabs = [{ to: "/settings", t: i.L("الحساب والفريق", "Account and team") }, { to: "/whatsapp", t: i.L("رقم واتساب", "WhatsApp number") }, ...(can(me, "admin") ? [{ to: "/billing", t: i.L("الاشتراك والفواتير", "Plan and billing") }] : [])];
  useEffect(() => { document.title = `${nav.find((n) => n.to === section)?.t ?? ""} · ${brandName(i.locale)}`; }, [section, i.locale]);
  useEffect(() => { if (first.current) { first.current = false; return; } window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }, [at.pathname]);
  // الصفحة تدخل من جهة القسم الذي انتقلت إليه
  const k = nav.findIndex((n) => n.to === section), was = useRef({ path: at.pathname, k, way: 0 });
  if (was.current.path !== at.pathname) was.current = { path: at.pathname, k, way: Math.sign(k - was.current.k) };
  const way = was.current.way * (i.dir === "rtl" ? -1 : 1), tab = k < 5 ? k : -1;
  const logout = useLogout();
  const lang = async () => { const l = i.locale === "ar" ? "en" : "ar"; i.setLocale(l); api("/me", { method: "PATCH", json: { locale: l } }).catch(() => {}); };
  return <div className="shell">
    <aside className="rail">
      <NavLink to="/" className="brand"><Logo size={26} /></NavLink>
      <nav aria-label={i.L("الأقسام", "Sections")} onPointerLeave={() => setOver("")}>{nav.map(({ to, t, I, g }) => <Link key={to} to={to} onPointerEnter={(e) => e.pointerType !== "touch" && setOver(to)} className={section === to ? "active" : ""} aria-current={section === to ? "page" : undefined}>{over === to && section !== to && <motion.span className="pill ghost" layoutId="ghost" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 36 }} />}{section === to && <motion.span className="pill" layoutId="pill" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}<I size={20} className={`g-${g}`} aria-hidden /><span>{t}</span></Link>)}</nav>
      <div className="rail-foot">{me.platformAdmin && <NavLink to="/admin"><Gauge size={20} aria-hidden />{i.L("لوحة المالك", "Owner panel")}</NavLink>}<div className="trunc small" style={{ padding: "0 .75rem .25rem", opacity: 0.85 }} dir="auto" title={me.tenant.name}>{me.tenant.name}</div>
        <button type="button" onClick={lang} lang={i.locale === "ar" ? "en" : "ar"}><Languages size={20} aria-hidden />{i.locale === "ar" ? "English" : "العربية"}</button>
        <button type="button" onClick={logout}><LogOut size={20} className="flip" aria-hidden />{i.L("تسجيل الخروج", "Sign out")}</button></div>
    </aside>
    <header className="topbar"><Link to="/" className="brand"><Logo size={24} /></Link><Link to="/settings" className="icon-btn" aria-label={i.L("الإعدادات", "Settings")} aria-current={section === "/settings" ? "page" : undefined}><Cog size={22} /></Link></header>
    <main className="main" ref={main} tabIndex={-1} style={{ outline: "none" }}>
      <motion.div key={at.pathname} className="page" initial={{ opacity: 0, x: way * 28, y: way ? 0 : 8 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}>
        {me.tenant.status !== "active" && <Note tone="bad">{i.L("هذا الحساب موقوف. يمكنك الاطلاع على بياناتك، ولا يمكنك الإرسال أو التعديل. تواصل مع الدعم.", "This account is suspended. You can view your data but not send or edit. Contact support.")}</Note>}
        {!me.user.emailVerified && <Note tone="warn"><div className="row between"><span>{i.L("أكّد بريدك من الرابط الذي أرسلناه إلى ", "Confirm your email using the link sent to ")}<bdi>{me.user.email}</bdi>{i.L(". يلزم ذلك قبل إطلاق الحملات.", ". It's required before launching campaigns.")}</span>
          <Button small onClick={() => post("/auth/resend-verification").then(() => toast("good", i.L("أرسلنا رابطاً جديداً", "New link sent")), fail)}>{i.L("إعادة إرسال الرابط", "Resend link")}</Button></div></Note>}
        <PlanNotice />
        {inSettings && !at.pathname.startsWith("/billing/invoices") && <nav className="subnav no-print" aria-label={i.L("أقسام الإعدادات", "Settings sections")}>{tabs.map((x) => <Link key={x.to} to={x.to} aria-current={part === x.to ? "page" : undefined}>{x.t}</Link>)}</nav>}
        <Outlet />
      </motion.div>
    </main>
    <nav className="tabs-bottom" aria-label={i.L("الأقسام", "Sections")}><i className="orb" data-off={tab < 0 || undefined} style={{ "--k": Math.max(tab, 0) } as CSSProperties} aria-hidden><b /></i>{nav.slice(0, 5).map(({ to, t, I, g }) => <NavLink key={to} to={to} end={to === "/"}><I size={22} className={`g-${g}`} aria-hidden /><span>{t}</span></NavLink>)}</nav>
  </div>;
}

/** تنبيه الاشتراك: قرب الانتهاء وفي المهلة على كل الصفحات، وبعد الانتهاء في الرئيسية فقط. */
function PlanNotice() {
  const i = useI18n(), me = useMe().data!, at = useLocation().pathname, { state, endsAt } = me.plan, now = Date.now(), DAY = 86_400_000;
  if (at.startsWith("/billing") || !endsAt || state === "free") return null;
  const soon = state === "active" && endsAt - now < 7 * DAY, d = i.date(state === "grace" ? endsAt + 7 * DAY : endsAt, { day: "numeric", month: "long" });
  if (!soon && state !== "grace" && !(state === "expired" && at === "/" && now - endsAt < 60 * DAY)) return null;
  return <Note tone={soon ? "info" : "warn"}><div className="row between"><span className="grow">{soon ? i.L(`ينتهي اشتراكك في ${d}.`, `Your subscription ends on ${d}.`) : state === "grace" ? i.L(`انتهى اشتراكك. يستمر حسابك كما هو حتى ${d}.`, `Your subscription ended. Everything keeps working until ${d}.`) : i.L("انتهى اشتراكك وتُطبَّق حدود الباقة المجانية. بياناتك محفوظة.", "Your subscription ended and Free limits apply. Your data is safe.")}</span>{can(me, "admin") && <Link className="btn btn-plain btn-sm" to="/billing">{i.L("تجديد الاشتراك", "Renew")}</Link>}</div></Note>;
}
