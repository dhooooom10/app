import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import "./styles.css";
import { ApiError } from "./lib/api";
import { can, useMe } from "./lib/data";
import { I18nProvider } from "./lib/i18n";
import { Auth } from "./pages/auth";
import { CampaignPage } from "./pages/campaign";
import { Billing } from "./pages/billing";
import { Campaigns } from "./pages/campaigns";
import { Contacts } from "./pages/contacts";
import { Dashboard } from "./pages/dashboard";
import { Editor } from "./pages/editor";
import { Messages } from "./pages/messages";
import { Settings } from "./pages/settings";
import { Shell } from "./pages/shell";
import { WhatsApp } from "./pages/whatsapp";
import { Wizard } from "./pages/wizard";
import { LoadError, Skeleton, ToastProvider } from "./ui/kit";

const InvoicePage = lazy(() => import("./ui/invoice").then((m) => ({ default: m.InvoicePage })));
// لوحة المالك حزمة منفصلة لا يحمّلها العملاء
const Admin = lazy(() => import("./admin"));
const Import = lazy(() => import("./pages/import"));
const qc: QueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } },
  // انتهاء الجلسة في أي طلب يعيد المستخدم إلى الدخول
  queryCache: new QueryCache({ onError: (e, q) => { if (e instanceof ApiError && e.status === 401 && q.queryKey[0] !== "me") qc.resetQueries({ queryKey: ["me"] }); } }),
});

function App() {
  const me = useMe(), at = useLocation();
  if (["/reset", "/verify", "/join"].includes(at.pathname)) return <Auth />;
  if (me.isPending) return <main className="main"><Skeleton h={400} /></main>;
  if (me.error && !(me.error instanceof ApiError && me.error.status === 401)) return <main className="main"><LoadError error={me.error} retry={() => me.refetch()} /></main>;
  if (!me.data) return <Routes>{["/login", "/register", "/forgot"].map((p) => <Route key={p} path={p} element={<Auth />} />)}<Route path="*" element={<Navigate to="/login" replace />} /></Routes>;
  const wait = <Skeleton h={320} />, admin = can(me.data, "admin");
  return <Routes>{me.data.platformAdmin && <Route path="/admin/*" element={<Suspense fallback={wait}><Admin /></Suspense>} />}<Route element={<Shell />}>
    <Route index element={<Dashboard />} />
    <Route path="whatsapp" element={<WhatsApp />} />
    <Route path="contacts" element={<Contacts />} />
    <Route path="contacts/import" element={<Suspense fallback={<Skeleton h={320} />}><Import /></Suspense>} />
    <Route path="messages" element={<Messages />} />
    <Route path="messages/new" element={<Editor />} />
    <Route path="messages/:id" element={<Editor />} />
    <Route path="campaigns" element={<Campaigns />} />
    <Route path="campaigns/new" element={<Wizard />} />
    <Route path="campaigns/:id/edit" element={<Wizard />} />
    <Route path="campaigns/:id" element={<CampaignPage />} />
    {admin && <Route path="billing" element={<Billing />} />}
    {admin && <Route path="billing/invoices/:id" element={<Suspense fallback={wait}><InvoicePage from="/billing/invoices" back="/billing" /></Suspense>} />}
    <Route path="settings" element={<Settings />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><QueryClientProvider client={qc}><I18nProvider><MotionConfig reducedMotion="user"><ToastProvider><BrowserRouter><App /></BrowserRouter></ToastProvider></MotionConfig></I18nProvider></QueryClientProvider></StrictMode>);
