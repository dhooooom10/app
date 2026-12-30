import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Printer } from "lucide-react";
import { renderSVG } from "uqr";
import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { zatcaQr, type Invoice } from "../../shared/billing";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { methodText } from "../lib/messages";
import { Button, LoadError, Skeleton } from "./kit";

const Two = ({ ar, en }: { ar: string; en: string }) => <><span lang="ar">{ar}</span> <bdi lang="en" className="small muted">{en}</bdi></>;
/** المستند بالعربية والإنجليزية معاً مهما كانت لغة الواجهة، ويُطبع أو يُحفظ PDF من المتصفح. */
export function InvoicePage({ from, back }: { from: string; back: string }) {
  const i = useI18n(), { id } = useParams(), q = useQuery<Invoice>({ queryKey: ["invoice", id], queryFn: () => api(`${from}/${id}`), staleTime: Infinity });
  const v = q.data, vat = !!v && v.vatRate > 0 && !!v.seller.vatNumber;
  const qr = useMemo(() => vat && v ? renderSVG(zatcaQr({ seller: v.seller.nameAr, vatNumber: v.seller.vatNumber, issuedAt: v.issuedAt, total: v.total, vat: v.vat }), { border: 0 }) : null, [v, vat]);
  if (q.error) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (!v) return <Skeleton h={480} />;
  const title = v.type === "credit_note" ? { ar: "إشعار دائن", en: "Credit note" } : vat ? { ar: "فاتورة ضريبية مبسطة", en: "Simplified tax invoice" } : { ar: "إيصال دفع", en: "Payment receipt" };
  const row = (ar: string, en: string, value: string, strong?: boolean) => <tr className={strong ? "sum" : ""}><td><Two ar={ar} en={en} /></td><td className="end num"><bdi>{value}</bdi></td></tr>;
  return <>
    <div className="row between no-print"><Link to={back} className="btn btn-quiet"><ArrowRight size={18} className={i.dir === "rtl" ? "" : "mirror"} aria-hidden />{i.L("رجوع", "Back")}</Link><Button kind="primary" onClick={() => window.print()}><Printer size={18} aria-hidden />{i.L("طباعة أو حفظ PDF", "Print or save PDF")}</Button></div>
    <article className="invoice" dir="rtl">
      {!v.live && <p className="inv-test"><Two ar="مستند تجريبي، لا يمثل عملية بيع حقيقية" en="Test document, not a real sale" /></p>}
      <header><div><h1>{title.ar}</h1><p className="muted" lang="en">{title.en}</p></div><div className="end"><bdi className="num" dir="ltr">{v.number}</bdi><div className="small muted num">{i.date(v.issuedAt)}</div>{v.relatedNumber && <div className="small muted"><Two ar="عن الفاتورة" en="For invoice" /> <bdi dir="ltr">{v.relatedNumber}</bdi></div>}</div></header>
      <div className="inv-parties">
        <section><h2><Two ar="البائع" en="Seller" /></h2><p><strong>{v.seller.nameAr}</strong>{v.seller.nameEn && <><br /><bdi>{v.seller.nameEn}</bdi></>}{v.seller.address && <><br />{v.seller.address}</>}{v.seller.crNumber && <><br /><Two ar="السجل التجاري" en="CR" /> <bdi className="num">{v.seller.crNumber}</bdi></>}{v.seller.vatNumber && <><br /><Two ar="الرقم الضريبي" en="VAT no." /> <bdi className="num">{v.seller.vatNumber}</bdi></>}</p></section>
        <section><h2><Two ar="العميل" en="Customer" /></h2><p><strong>{v.buyer.name}</strong>{v.buyer.address && <><br />{v.buyer.address}</>}{v.buyer.vatNumber && <><br /><Two ar="الرقم الضريبي" en="VAT no." /> <bdi className="num">{v.buyer.vatNumber}</bdi></>}</p></section>
      </div>
      <table><thead><tr><th><Two ar="البيان" en="Description" /></th><th className="end"><Two ar="المبلغ" en="Amount" /></th></tr></thead>
        <tbody>{v.lines.map((l, k) => <tr key={k}><td>{l.ar}<div className="small muted" lang="en" dir="ltr" style={{ textAlign: "right" }}>{l.en}</div></td><td className="end num"><bdi>{i.money2(l.amount)}</bdi></td></tr>)}
          {vat && <>{row("الإجمالي قبل الضريبة", "Total before VAT", i.money2(v.total - v.vat))}{row(`ضريبة القيمة المضافة ${v.vatRate}%`, `VAT ${v.vatRate}%`, i.money2(v.vat))}</>}
          {row(v.type === "credit_note" ? "المبلغ المسترد" : "الإجمالي", v.type === "credit_note" ? "Refunded" : "Total", i.money2(v.total), true)}</tbody></table>
      <footer><div className="small muted">{v.method && <p><Two ar="طريقة الدفع" en="Paid with" /> {methodText(i, v.method)}</p>}<p lang="ar">لا يشمل رسوم رسائل واتساب، وتدفعها مباشرة إلى Meta.</p><p lang="en"><bdi>Excludes WhatsApp message fees, paid directly to Meta.</bdi></p></div>
        {qr && <div className="inv-qr" role="img" aria-label="QR" dangerouslySetInnerHTML={{ __html: qr }} />}</footer>
    </article></>;
}
