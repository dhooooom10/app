import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Smartphone } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Seller as S } from "../../shared/billing";
import { api, put } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { formatPhone } from "../lib/messages";
import { Badge, Button, Empty, LoadError, PageHead, Segmented, Skeleton, TextField, useFail, useToast } from "../ui/kit";

export function Numbers() {
  const { L } = useI18n(), q = useQuery<any[]>({ queryKey: ["admin", "whatsapp"], queryFn: () => api("/admin/whatsapp") });
  return <><PageHead title={L("أرقام واتساب المرتبطة", "Linked WhatsApp numbers")} sub={L("حالة الربط وجودة كل رقم كما تعيدها Meta. ما يحتاج انتباهك أولاً.", "Connection and quality for each number as Meta reports it. Those needing attention come first.")} />{q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !q.data ? <Skeleton h={260} /> : q.data.length ? <NumbersTable rows={q.data} /> : <Empty icon={<Smartphone size={32} />} title={L("لم يربط أي عميل رقماً بعد", "No customer has linked a number yet")} />}</>;
}
export function NumbersTable({ rows, hideName }: { rows: any[]; hideName?: boolean }) {
  const i = useI18n(), { L } = i, Q: Record<string, [string, [string, string]]> = { GREEN: ["good", ["جيدة", "Good"]], YELLOW: ["warn", ["متوسطة", "Medium"]], RED: ["bad", ["منخفضة", "Low"]] };
  const st: Record<string, [string, string]> = { needs_reauth: ["يحتاج إعادة ربط", "Needs reconnecting"], restricted: ["قيّدته Meta", "Restricted by Meta"], disconnected: ["مفصول", "Disconnected"] };
  return <div className="table-wrap"><table className="cards-sm"><thead><tr><th>{L("الرقم", "Number")}</th>{!hideName && <th>{L("العميل", "Customer")}</th>}<th>{L("حد 24 ساعة", "24 h limit")}</th><th>{L("رسائل 30 يوماً", "Messages, 30 days")}</th><th>{L("الفشل", "Failure rate")}</th><th>{L("الجودة", "Quality")}</th></tr></thead><tbody>{rows.map((r) => { const g = Q[r.quality], tier = String(r.tier ?? "").replace("TIER_", ""); return <tr key={r.id}>
    <td><bdi dir="ltr" className="num">{r.phone}</bdi><div className="small muted" dir="auto">{r.verifiedName}</div></td>{!hideName && <td><Link className="cell-link" to={`/admin/customers/${r.tenantId}`} dir="auto">{r.name}</Link></td>}<td className="num hide-sm">{tier ? <bdi>{tier === "UNLIMITED" ? L("بلا حد", "Unlimited") : tier}</bdi> : "—"}</td><td className="num hide-sm">{i.n(r.sent)}</td><td className="num hide-sm">{i.pct(r.failed, r.sent + r.failed)}</td>
    <td>{r.accountStatus !== "connected" ? <Badge tone="bad">{i.L(...(st[r.accountStatus] ?? [r.accountStatus, r.accountStatus]))}</Badge> : g ? <Badge tone={g[0]}>{i.L(...g[1])}</Badge> : <Badge>{L("غير محددة", "Unknown")}</Badge>}</td></tr>; })}</tbody></table></div>;
}

export function Logs() {
  const i = useI18n(), { L } = i, q = useQuery<any>({ queryKey: ["admin", "logs"], queryFn: () => api("/admin/logs") }), [tab, setTab] = useState("integration"), rows = q.data?.[tab] as any[] | undefined;
  const act: Record<string, string> = { "customer.suspended": L("إيقاف عميل", "Customer suspended"), "customer.active": L("إعادة تفعيل عميل", "Customer restored"), "subscription.granted": L("منح اشتراك", "Subscription granted"), "plan.created": L("إنشاء باقة", "Plan created"), "plan.updated": L("تعديل باقة", "Plan updated"), "coupon.created": L("إنشاء قسيمة", "Coupon created"), "coupon.updated": L("تعديل قسيمة", "Coupon updated"), "payment.refund_requested": L("طلب استرداد", "Refund requested"), "settings.updated": L("تعديل إعدادات البيع", "Selling settings updated") };
  const extra = (l: any) => [l.name, l.meta?.name, l.meta?.code, l.meta?.amount && i.money(l.meta.amount), l.meta?.reason, l.meta?.note].filter(Boolean).join("، ");
  return <><PageHead title={L("السجلات", "Logs")} sub={L("تُخفى أي أرقام هواتف ترد في رسائل الأخطاء.", "Phone numbers inside error messages are hidden.")} /><Segmented label={L("السجل", "Log")} value={tab} onChange={setTab} options={[{ value: "integration", label: L("أخطاء الربط والدفع", "Integration errors") }, { value: "admin", label: L("إجراءات الإدارة", "Admin actions") }]} />
    {q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !rows ? <Skeleton h={300} /> : !rows.length ? <p className="muted">{L("لا توجد سجلات.", "Nothing logged.")}</p> : <div className="table-wrap"><table><tbody>{rows.map((l) => <tr key={l.id}><td>{tab === "admin" ? <>{act[l.action] ?? l.action}<div className="small muted" dir="auto">{extra(l)}</div></> : <><span dir="auto" style={{ overflowWrap: "anywhere" }}>{l.message}</span><div className="small muted"><bdi>{l.source}</bdi>{l.name && <> · <Link to={`/admin/customers/${l.tenantId}`}>{l.name}</Link></>}</div></>}</td><td className="end small muted num">{i.date(l.createdAt)}{tab === "admin" && <div><bdi>{l.email}</bdi></div>}</td></tr>)}</tbody></table></div>}</>;
}

export function Seller() {
  const { L } = useI18n(), q = useQuery<S>({ queryKey: ["admin", "settings"], queryFn: () => api("/admin/settings") }), qc = useQueryClient(), fail = useFail(), toast = useToast(), [busy, setBusy] = useState(false), d = q.data;
  return <><PageHead title={L("إعدادات البيع", "Selling")} sub={L("تظهر هذه البيانات على الفواتير الجديدة. الفواتير الصادرة لا تتغير.", "These details appear on new invoices. Issued invoices don't change.")} />{q.error ? <LoadError error={q.error} retry={() => q.refetch()} /> : !d ? <Skeleton h={360} /> :
    <form className="stack" style={{ maxWidth: 640 }} onSubmit={async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); setBusy(true); try { await put("/admin/settings", { ...f, vatRate: Number(f.vatRate || 0) }); await qc.invalidateQueries({ queryKey: ["admin"] }); toast("good", L("تم الحفظ", "Saved")); } catch (x) { fail(x); } finally { setBusy(false); } }}>
      <div className="grid-2"><TextField name="nameAr" required minLength={2} maxLength={120} label={L("اسم المنشأة القانوني", "Legal name in Arabic")} hint={L("كما في السجل التجاري أو وثيقة العمل الحر", "As registered")} defaultValue={d.nameAr} /><TextField name="nameEn" dir="ltr" maxLength={120} label={L("الاسم بالإنجليزية", "English name")} hint={L("اختياري", "Optional")} defaultValue={d.nameEn} /><TextField name="crNumber" dir="ltr" maxLength={20} label={L("السجل التجاري", "Commercial registration")} hint={L("اختياري", "Optional")} defaultValue={d.crNumber} /><TextField name="supportEmail" type="email" label={L("بريد الدعم", "Support email")} hint={L("يظهر للعملاء في صفحة الباقات", "Shown to customers on the plans page")} defaultValue={d.supportEmail} /></div><TextField name="address" maxLength={300} label={L("العنوان الوطني", "Address")} defaultValue={d.address} />
      <div className="grid-2"><TextField name="vatNumber" dir="ltr" inputMode="numeric" pattern="3\d{13}3" title={L("15 رقماً يبدأ وينتهي بالرقم 3", "15 digits starting and ending with 3")} label={L("الرقم الضريبي", "VAT number")} hint={L("اتركه فارغاً إن لم تكن مسجلاً", "Leave empty if you aren't registered")} defaultValue={d.vatNumber} /><TextField name="vatRate" type="number" dir="ltr" min={0} max={30} step={1} label={L("نسبة الضريبة %", "VAT rate %")} hint={L("0 إن لم تكن مسجلاً. الأسعار تُعرض شاملة لها", "0 if not registered. Prices are shown inclusive")} defaultValue={d.vatRate} /></div>
      <div className="end"><Button type="submit" kind="primary" busy={busy}>{L("حفظ إعدادات البيع", "Save selling settings")}</Button></div></form>}</>;
}
