import { useQueryClient } from "@tanstack/react-query";
import { ContactRound, CreditCard, Gauge, Languages, LayoutDashboard, LogOut, MessageSquareText, Send, Settings as Cog, Smartphone } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { api, post } from "../lib/api";
import { can, useMe } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { Button, Note, useFail, useToast } from "../ui/kit";

export function useLogout() { const qc = useQueryClient(), go = useNavigate(); return async () => { await post("/auth/logout").catch(() => {}); qc.clear(); go("/login"); }; }

export function Shell() {
  const i = useI18n(), me = useMe().data!, at = useLocation(), fail = useFail(), toast = useToast();
  const main = useRef<HTMLElement>(null), first = useRef(true);
  const nav = [
    { to: "/", t: i.L("الرئيسية", "Home"), I: LayoutDashboard }, { to: "/campaigns", t: i.L("الحملات", "Campaigns"), I: Send }, { to: "/messages", t: i.L("الرسائل", "Messages"), I: MessageSquareText },
    { to: "/contacts", t: i.L("جهات الاتصال", "Contacts"), I: ContactRound }, { to: "/whatsapp", t: i.L("واتساب", "WhatsApp"), I: Smartphone },
  ];
  const bill = { to: "/billing", t: i.L("الاشتراك", "Billing"), I: CreditCard }, boss = can(me, "admin");
  const settings = { to: "/settings", t: i.L("الإعدادات", "Settings"), I: Cog };
  const section = "/" + at.pathname.split("/")[1];
  useEffect(() => { document.title = `${[...nav, bill, settings].find((n) => n.to === section)?.t ?? ""} · ${i.L("نداء", "Nidaa")}`; }, [section, i.locale]);
  useEffect(() => { if (first.current) { first.current = false; return; } window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }, [at.pathname]);
  const logout = useLogout();
  const lang = async () => { const l = i.locale === "ar" ? "en" : "ar"; i.setLocale(l); api("/me", { method: "PATCH", json: { locale: l } }).catch(() => {}); };
  return <div className="shell">
    <aside className="rail">
      <NavLink to="/" className="brand"><img src="/favicon.svg" alt="" />{i.L("نداء", "Nidaa")}</NavLink>
      <nav aria-label={i.L("الأقسام", "Sections")}>{[...nav, ...(boss ? [bill] : []), settings].map(({ to, t, I }) => <NavLink key={to} to={to} end={to === "/"}>{section === to && <motion.span className="pill" layoutId="pill" transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }} />}<I size={20} aria-hidden /><span>{t}</span></NavLink>)}</nav>
      <div className="rail-foot">{me.platformAdmin && <NavLink to="/admin"><Gauge size={20} aria-hidden />{i.L("لوحة المالك", "Owner panel")}</NavLink>}<div className="trunc small" style={{ padding: "0 .75rem .25rem", opacity: 0.85 }} dir="auto" title={me.tenant.name}>{me.tenant.name}</div>
        <button type="button" onClick={lang} lang={i.locale === "ar" ? "en" : "ar"}><Languages size={20} aria-hidden />{i.locale === "ar" ? "English" : "العربية"}</button>
        <button type="button" onClick={logout}><LogOut size={20} className="flip" aria-hidden />{i.L("تسجيل الخروج", "Sign out")}</button></div>
    </aside>
    <main className="main" ref={main} tabIndex={-1} style={{ outline: "none" }}>
      <motion.div key={at.pathname} className="page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}>
        {me.tenant.status !== "active" && <Note tone="bad">{i.L("هذا الحساب موقوف. يمكنك الاطلاع على بياناتك، ولا يمكنك الإرسال أو التعديل. تواصل مع الدعم.", "This account is suspended. You can view your data but not send or edit. Contact support.")}</Note>}
        {!me.user.emailVerified && <Note tone="warn"><div className="row between"><span>{i.L("أكّد بريدك من الرابط الذي أرسلناه إلى ", "Confirm your email using the link sent to ")}<bdi>{me.user.email}</bdi>{i.L(". يلزم ذلك قبل إطلاق الحملات.", ". It's required before launching campaigns.")}</span>
          <Button small onClick={() => post("/auth/resend-verification").then(() => toast("good", i.L("أرسلنا رابطاً جديداً", "New link sent")), fail)}>{i.L("إعادة إرسال الرابط", "Resend link")}</Button></div></Note>}
        <PlanNotice />
        <Outlet />
      </motion.div>
    </main>
    <nav className="tabs-bottom" aria-label={i.L("الأقسام", "Sections")}>{[nav[0]!, nav[1]!, nav[2]!, nav[3]!, settings].map(({ to, t, I }) => <NavLink key={to} to={to} end={to === "/"}><I size={22} aria-hidden /><span>{t}</span></NavLink>)}</nav>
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
