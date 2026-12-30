import { ArrowRight, Building2, Gauge, Languages, Layers, LogOut, ReceiptText, ScrollText, Settings as Cog, Smartphone, Tag } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from "react-router";
import { useI18n } from "../lib/i18n";
import { useLogout } from "../pages/shell";
import { InvoicePage } from "../ui/invoice";
import { Coupons } from "./coupons";
import { Customer, Customers } from "./customers";
import { Overview } from "./overview";
import { Payments } from "./payments";
import { Plans } from "./plans";
import { Logs, Numbers, Seller } from "./system";

export default function Admin() {
  return <Routes><Route element={<AdminShell />}>
    <Route index element={<Overview />} /><Route path="customers" element={<Customers />} /><Route path="customers/:id" element={<Customer />} /><Route path="payments" element={<Payments />} />
    <Route path="invoices/:id" element={<InvoicePage from="/admin/invoices" back="/admin/payments?tab=invoices" />} /><Route path="plans" element={<Plans />} /><Route path="coupons" element={<Coupons />} />
    <Route path="whatsapp" element={<Numbers />} /><Route path="logs" element={<Logs />} /><Route path="settings" element={<Seller />} /><Route path="*" element={<Navigate to="/admin" replace />} />
  </Route></Routes>;
}
function AdminShell() {
  const i = useI18n(), at = useLocation().pathname, logout = useLogout();
  const tabs = useRef<HTMLElement>(null);
  const nav = [
    { to: "/admin", t: i.L("نظرة عامة", "Overview"), I: Gauge }, { to: "/admin/customers", t: i.L("العملاء", "Customers"), I: Building2 }, { to: "/admin/payments", t: i.L("المدفوعات", "Payments"), I: ReceiptText }, { to: "/admin/plans", t: i.L("الباقات", "Plans"), I: Layers },
    { to: "/admin/coupons", t: i.L("القسائم", "Coupons"), I: Tag }, { to: "/admin/whatsapp", t: i.L("أرقام واتساب", "WhatsApp numbers"), I: Smartphone }, { to: "/admin/logs", t: i.L("السجلات", "Logs"), I: ScrollText }, { to: "/admin/settings", t: i.L("إعدادات البيع", "Selling"), I: Cog },
  ];
  const on = (to: string) => at === to || (to !== "/admin" && at.startsWith(to)) || (to === "/admin/payments" && at.startsWith("/admin/invoices"));
  const title = nav.find((n) => on(n.to))?.t ?? "";
  useEffect(() => { document.title = `${title} · ${i.L("لوحة المالك", "Owner panel")}`; window.scrollTo(0, 0); tabs.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [at, i.locale]);
  const back = <><ArrowRight size={20} className={i.dir === "rtl" ? "" : "mirror"} aria-hidden />{i.L("العودة إلى حسابي", "Back to my account")}</>, lang = () => i.setLocale(i.locale === "ar" ? "en" : "ar");
  return <div className="shell">
    <aside className="rail"><Link to="/admin" className="brand"><img src="/favicon.svg" alt="" />{i.L("نداء", "Nidaa")}</Link><p className="where">{i.L("لوحة مالك المنصة", "Platform owner panel")}</p>
      <nav aria-label={i.L("أقسام لوحة المالك", "Owner sections")}>{nav.map(({ to, t, I }) => <Link key={to} to={to} className={on(to) ? "active" : ""} aria-current={on(to) ? "page" : undefined}>{on(to) && <motion.span className="pill" layoutId="apill" transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }} />}<I size={20} aria-hidden /><span>{t}</span></Link>)}</nav>
      <div className="rail-foot"><Link to="/">{back}</Link><button type="button" onClick={lang} lang={i.locale === "ar" ? "en" : "ar"}><Languages size={20} aria-hidden />{i.locale === "ar" ? "English" : "العربية"}</button><button type="button" onClick={logout}><LogOut size={20} className="flip" aria-hidden />{i.L("تسجيل الخروج", "Sign out")}</button></div></aside>
    <main className="main admin"><div className="only-sm between no-print" style={{ marginBottom: ".75rem" }}><strong>{i.L("لوحة المالك", "Owner panel")}</strong><NavLink to="/" className="btn btn-quiet btn-sm">{i.L("العودة إلى حسابي", "Back to my account")}</NavLink></div>
      <nav ref={tabs} className="seg admin-tabs" aria-label={i.L("أقسام لوحة المالك", "Owner sections")}>{nav.map(({ to, t }) => <Link key={to} to={to} aria-selected={on(to)} aria-current={on(to) ? "page" : undefined}>{t}</Link>)}</nav>
      <motion.div key={at} className="page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }}><Outlet /></motion.div></main>
  </div>;
}
