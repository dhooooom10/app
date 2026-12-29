import { ExternalLink, FileText, Image, Phone, Reply, Video } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, type ReactNode } from "react";
import type { Button } from "../../shared/template";
import { useI18n } from "../lib/i18n";

/** يعرض تنسيقات واتساب (*عريض* _مائل_ ~مشطوب~ ```ثابت```) والمتغيرات. لا يستخدم HTML خاماً. */
function rich(text: string, values: Record<string, string>): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\{\{\s*([^{}]*?)\s*\}\}|```([^`]+)```|(?<![\p{L}\p{N}])\*([^*\n]+)\*(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])_([^_\n]+)_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])~([^~\n]+)~(?![\p{L}\p{N}])/gu;
  let last = 0;
  for (const m of text.matchAll(re)) {
    out.push(text.slice(last, m.index));
    const k = m.index;
    if (m[1] !== undefined) out.push(values[m[1]] ? <bdi key={k}>{values[m[1]]}</bdi> : <span key={k} className="varx"><bdi>{`{{${m[1]}}}`}</bdi></span>);
    else if (m[2]) out.push(<code key={k}>{m[2]}</code>);
    else if (m[3]) out.push(<strong key={k}>{rich(m[3], values)}</strong>);
    else if (m[4]) out.push(<em key={k}>{rich(m[4], values)}</em>);
    else if (m[5]) out.push(<s key={k}>{rich(m[5], values)}</s>);
    last = k + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

export interface PreviewData { headerType: string; headerText: string; mediaId?: string | null; body: string; footer: string; buttons: Button[]; values: Record<string, string>; language?: string }
export function Bubble({ d }: { d: PreviewData }) {
  const { L } = useI18n();
  const src = d.mediaId ? `/api/media/${d.mediaId}` : null;
  const ico = { QUICK_REPLY: Reply, URL: ExternalLink, PHONE_NUMBER: Phone };
  return <motion.div layout="size" className="bubble" dir={d.language?.startsWith("en") ? "ltr" : "rtl"} transition={{ duration: 0.18 }}>
    {d.headerType === "IMAGE" && (src ? <img src={src} alt="" style={{ maxHeight: 180, width: "100%", objectFit: "cover" }} /> : <div className="ph"><Image size={32} aria-hidden /></div>)}
    {d.headerType === "VIDEO" && (src ? <video src={src} controls preload="metadata" /> : <div className="ph"><Video size={32} aria-hidden /></div>)}
    {d.headerType === "DOCUMENT" && <div className="row" style={{ padding: ".75rem", background: "var(--bg-3)" }}><FileText size={24} aria-hidden /><span>{L("مستند PDF", "PDF document")}</span></div>}
    <div className="bubble-in">
      {d.headerType === "TEXT" && d.headerText && <strong>{rich(d.headerText, d.values).map((x, k) => <Fragment key={k}>{x}</Fragment>)}</strong>}
      <div className="bubble-body">{d.body ? rich(d.body, d.values).map((x, k) => <Fragment key={k}>{x}</Fragment>) : <span className="muted">{L("تظهر رسالتك هنا أثناء الكتابة", "Your message appears here as you type")}</span>}</div>
      {d.footer && <div className="muted small">{d.footer}</div>}
      <div className="small end" style={{ color: "var(--ink-3)" }} aria-hidden>10:30</div>
    </div>
    <AnimatePresence initial={false}>{d.buttons.length > 0 && <motion.div className="btns" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{d.buttons.map((b, k) => { const I = ico[b.type]; return <div key={k}><I size={16} aria-hidden />{b.text || "…"}</div>; })}</motion.div>}</AnimatePresence>
  </motion.div>;
}
export function PhonePreview({ d, sender }: { d: PreviewData; sender: string }) {
  const { L } = useI18n();
  return <figure className="phone" aria-label={L("معاينة الرسالة على الجوال", "Phone preview")}><div className="phone-in">
    <div className="phone-top"><span className="avatar" aria-hidden>{sender.trim()[0] ?? "؟"}</span><div className="grow"><div className="trunc" dir="auto" style={{ fontWeight: 600 }}>{sender}</div><div className="small muted">{L("حساب أعمال", "Business account")}</div></div></div>
    <div style={{ padding: ".875rem .75rem" }}><Bubble d={d} /></div></div></figure>;
}
