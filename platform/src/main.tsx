import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import "./styles.css";
import { ApiError } from "./lib/api";
import { useMe } from "./lib/data";
import { I18nProvider } from "./lib/i18n";
import { Auth } from "./pages/auth";
import { LoadError, Skeleton, ToastProvider } from "./ui/kit";
import { usePointerLight } from "./ui/pointer";

// الصفحة التسويقية لا يحمّلها من سجّل دخوله
const Landing = lazy(() => import("./pages/landing"));
const Legal = lazy(() => import("./pages/legal"));
const Product = lazy(() => import("./product"));
const qc: QueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } },
  // انتهاء الجلسة في أي طلب يعيد المستخدم إلى الدخول
  queryCache: new QueryCache({ onError: (e, q) => { if (e instanceof ApiError && e.status === 401 && q.queryKey[0] !== "me") qc.resetQueries({ queryKey: ["me"] }); } }),
});

function App() {
  const me = useMe(), at = useLocation();
  usePointerLight();
  if (["/reset", "/verify", "/join"].includes(at.pathname)) return <Auth />;
  if (["/privacy", "/terms", "/data-deletion"].includes(at.pathname)) return <Suspense fallback={null}><Legal /></Suspense>;
  if (me.isPending) return <main className="main"><Skeleton h={400} /></main>;
  if (me.error && !(me.error instanceof ApiError && me.error.status === 401)) return <main className="main"><LoadError error={me.error} retry={() => me.refetch()} /></main>;
  if (!me.data) return <Routes><Route index element={<Suspense fallback={null}><Landing /></Suspense>} />{["/login", "/register", "/forgot"].map((p) => <Route key={p} path={p} element={<Auth />} />)}<Route path="*" element={<Navigate to="/login" replace />} /></Routes>;
  return <Suspense fallback={<main className="main"><Skeleton h={400} /></main>}><Product me={me.data} /></Suspense>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><QueryClientProvider client={qc}><I18nProvider><MotionConfig reducedMotion="user"><ToastProvider><BrowserRouter><App /></BrowserRouter></ToastProvider></MotionConfig></I18nProvider></QueryClientProvider></StrictMode>);
