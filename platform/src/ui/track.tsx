import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../lib/i18n";

export const TONE = { sent: "var(--s-sent)", delivered: "var(--s-delivered)", read: "var(--s-read)", failed: "var(--s-failed)" };

let introduced = false;
/** رقم ينتقل بسلاسة إلى قيمته الجديدة أثناء الإرسال. intro: يعدّ من الصفر مرة واحدة بعد فتح المنصة. */
export function Num({ value, intro, from: zero }: { value: number; intro?: boolean; from?: number }) {
  const { n } = useI18n();
  const [start] = useState(() => (zero !== undefined && !matchMedia("(prefers-reduced-motion: reduce)").matches ? zero : intro && !introduced && !matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : value)), [v, set] = useState(start), from = useRef(start);
  useEffect(() => { if (!intro) return; const t = setTimeout(() => { introduced = true; }, 1000); return () => clearTimeout(t); }, [intro]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { set(value); return; }
    const c = animate(from.current, value, { duration: 0.6, ease: "easeOut", onUpdate: (x) => { from.current = x; set(Math.round(x)); } });
    return () => c.stop();
  }, [value]);
  return <span className="num">{n(v)}</span>;
}

interface Data { total: number; accepted: number; delivered: number; read: number; failed: number; attempted: number }
/** أين وصلت الرسائل: شريط واحد مقسوم بين قُرئت، وصلت، قبلتها Meta، فشلت، والباقي. */
export function Bar({ d, thin }: { d: Data; thin?: boolean }) {
  const { L, n } = useI18n();
  const okTotal = Math.max(0, d.total - d.failed);
  const parts = [
    { k: L("مقروءة", "read"), v: d.read, c: TONE.read }, { k: L("تم التسليم", "delivered"), v: d.delivered - d.read, c: TONE.delivered },
    { k: L("بانتظار التسليم", "awaiting delivery"), v: Math.max(0, Math.min(d.accepted, okTotal) - d.delivered), c: TONE.sent }, { k: L("فشلت", "failed"), v: d.failed, c: TONE.failed },
  ].filter((p) => p.v > 0);
  return <div className={`bar ${thin ? "thin" : ""}`} role="img" aria-label={parts.map((p) => `${p.k}: ${n(p.v)}`).join(L("، ", ", ")) || L("لم يبدأ الإرسال", "Not started")}>
    {parts.map((p) => <span key={p.k} title={`${p.k}: ${n(p.v)}`} style={{ width: `${(p.v / Math.max(d.total, 1)) * 100}%`, background: p.c }} />)}</div>;
}
export function Track({ d, play }: { d: Data; play?: boolean }) {
  const { L, pct } = useI18n();
  const f = [
    { t: L("مرسلة", "Sent"), v: d.accepted, c: TONE.sent, s: L("قبلتها Meta", "Accepted by Meta") }, { t: L("تم التسليم", "Delivered"), v: d.delivered, c: TONE.delivered, s: pct(d.delivered, d.accepted) },
    { t: L("مقروءة", "Read"), v: d.read, c: TONE.read, s: pct(d.read, d.accepted) }, { t: L("فشلت", "Failed"), v: d.failed, c: TONE.failed, s: pct(d.failed, d.attempted) },
  ];
  return <div className="track"><dl className="track-figs">{f.map((x) => <div key={x.t}><dt><i style={{ background: x.c }} />{x.t}</dt><dd><Num value={x.v} from={play ? 0 : undefined} /><small>{x.s}</small></dd></div>)}</dl><Bar d={d} /></div>;
}
