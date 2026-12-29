import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../lib/i18n";

export const TONE = { sent: "var(--brand)", delivered: "var(--good)", read: "var(--info)", failed: "var(--bad)" };

/** رقم ينتقل بسلاسة إلى قيمته الجديدة أثناء الإرسال. */
export function Num({ value }: { value: number }) {
  const { n } = useI18n();
  const [v, set] = useState(value), from = useRef(value);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { set(value); return; }
    const c = animate(from.current, value, { duration: 0.6, ease: "easeOut", onUpdate: (x) => { from.current = x; set(Math.round(x)); } });
    return () => c.stop();
  }, [value]);
  return <span className="num">{n(v)}</span>;
}

interface Data { total: number; accepted: number; delivered: number; read: number; failed: number }
/** أين وصلت الرسائل: شريط واحد مقسوم بين قُرئت، وصلت، قبلتها Meta، فشلت، والباقي. */
export function Bar({ d, thin }: { d: Data; thin?: boolean }) {
  const { L, n } = useI18n();
  const okTotal = Math.max(0, d.total - d.failed);
  const parts = [
    { k: L("قُرئت", "read"), v: d.read, c: TONE.read }, { k: L("وصلت", "delivered"), v: d.delivered - d.read, c: TONE.delivered },
    { k: L("بانتظار التسليم", "awaiting delivery"), v: Math.max(0, Math.min(d.accepted, okTotal) - d.delivered), c: "#d9a9c7" }, { k: L("فشلت", "failed"), v: d.failed, c: TONE.failed },
  ].filter((p) => p.v > 0);
  return <div className={`bar ${thin ? "thin" : ""}`} role="img" aria-label={parts.map((p) => `${p.k}: ${n(p.v)}`).join(L("، ", ", ")) || L("لم يبدأ الإرسال", "Not started")}>
    {parts.map((p) => <span key={p.k} title={`${p.k}: ${n(p.v)}`} style={{ width: `${(p.v / Math.max(d.total, 1)) * 100}%`, background: p.c }} />)}</div>;
}
export function Track({ d }: { d: Data }) {
  const { L, pct } = useI18n();
  const f = [
    { t: L("أُرسلت", "Sent"), v: d.accepted, c: "#d9a9c7", s: L("قبلتها Meta", "Accepted by Meta") }, { t: L("وصلت", "Delivered"), v: d.delivered, c: TONE.delivered, s: pct(d.delivered, d.accepted) },
    { t: L("قُرئت", "Read"), v: d.read, c: TONE.read, s: pct(d.read, d.accepted) }, { t: L("فشلت", "Failed"), v: d.failed, c: TONE.failed, s: pct(d.failed, d.total) },
  ];
  return <div className="track"><dl className="track-figs">{f.map((x) => <div key={x.t}><dt><i style={{ background: x.c }} />{x.t}</dt><dd><Num value={x.v} /><small>{x.s}</small></dd></div>)}</dl><Bar d={d} /></div>;
}
