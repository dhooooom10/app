import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import type { Me } from "../shared/api";
import { can } from "./lib/data";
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
import { Skeleton } from "./ui/kit";

const InvoicePage = lazy(() => import("./ui/invoice").then((m) => ({ default: m.InvoicePage })));
// لوحة المالك حزمة منفصلة لا يحمّلها العملاء
const Admin = lazy(() => import("./admin"));
const Reports = lazy(() => import("./pages/reports"));
const Import = lazy(() => import("./pages/import"));

/** ما بعد تسجيل الدخول. حزمة مستقلة لا يحمّلها زائر الصفحة التسويقية. */
export default function Product({ me }: { me: Me }) {
  const wait = <Skeleton h={320} />, admin = can(me, "admin");
  return <Routes>{me.platformAdmin && <Route path="/admin/*" element={<Suspense fallback={wait}><Admin /></Suspense>} />}<Route element={<Shell />}>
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
    <Route path="reports" element={<Suspense fallback={wait}><Reports /></Suspense>} />
    {admin && <Route path="billing" element={<Billing />} />}
    {admin && <Route path="billing/invoices/:id" element={<Suspense fallback={wait}><InvoicePage from="/billing/invoices" back="/billing" /></Suspense>} />}
    <Route path="settings" element={<Settings />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes>;
}
