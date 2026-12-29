import { useEffect, useRef, useState } from "react";
import { useI18n } from "../lib/i18n";

interface Point { date: string; sent: number; delivered: number; read: number }
const H = 200, PAD = 24;
const nice = (m: number) => { if (m <= 4) return 4; const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 4, 5, 10].map((k) => k * p).find((x) => x >= m)!; };

/** أعمدة يومية. في العربية يبدأ الزمن من اليمين ومحور القيم على اليمين. */
export function ActivityChart({ data }: { data: Point[] }) {
  const i = useI18n(), rtl = i.dir === "rtl";
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(640), [hot, setHot] = useState<number | null>(null);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e!.contentRect.width)); o.observe(ref.current!); return () => o.disconnect(); }, []);
  const max = nice(Math.max(...data.map((d) => d.sent)));
  const axis = 44, inner = w - axis, step = inner / data.length, bw = Math.max(2, Math.min(24, step - 2));
  const cx = (k: number) => { const x = axis + step * (k + 0.5); return rtl ? w - x : x; };
  const y = (v: number) => H - (v / max) * (H - 8);
  const every = Math.ceil(data.length / Math.max(2, Math.floor(inner / 80)));
  const p = hot === null ? null : data[hot]!;
  return <figure>
    <div className="chart" ref={ref} onPointerLeave={() => setHot(null)} onPointerMove={(e) => { const r = ref.current!.getBoundingClientRect(); const x = rtl ? r.right - e.clientX : e.clientX - r.left; const k = Math.floor((x - axis) / step); setHot(k >= 0 && k < data.length ? k : null); }}>
      <svg height={H + PAD} viewBox={`0 0 ${w} ${H + PAD}`} role="img" aria-label={i.L("الرسائل المرسلة يومياً", "Messages sent per day")}>
        {(max % 2 ? [0, 1] : [0, 0.5, 1]).map((f) => <g key={f}><line x1={rtl ? 0 : axis} x2={rtl ? w - axis : w} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" /><text x={rtl ? w : 0} y={y(max * f) + 4} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>{i.n(max * f)}</text></g>)}
        {data.map((d, k) => { const top = y(d.sent), h = H - top, r = Math.min(4, h, bw / 2), x = cx(k) - bw / 2; return d.sent > 0 && <path key={d.date} fill="var(--brand)" opacity={hot === null || hot === k ? 1 : 0.4} d={`M${x} ${H}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${H}Z`} />; })}
        {data.map((d, k) => k % every === 0 && <text key={d.date} x={cx(k)} y={H + 18} textAnchor="middle">{i.day(d.date)}</text>)}
      </svg>
      {p && <div className="tip" style={{ left: Math.min(Math.max(cx(hot!), 80), w - 80), transform: "translateX(-50%)" }}><strong>{i.day(p.date, { weekday: "short", day: "numeric", month: "long" })}</strong><br />{i.L("أُرسلت", "Sent")} {i.n(p.sent)}، {i.L("وصلت", "delivered")} {i.n(p.delivered)}، {i.L("قُرئت", "read")} {i.n(p.read)}</div>}
    </div>
    <details className="small" style={{ marginTop: ".5rem" }}><summary className="muted">{i.L("عرض الأرقام في جدول", "Show as table")}</summary><div className="table-wrap" style={{ marginTop: ".5rem", maxHeight: 260 }}><table><thead><tr><th>{i.L("اليوم", "Day")}</th><th>{i.L("أُرسلت", "Sent")}</th><th>{i.L("وصلت", "Delivered")}</th><th>{i.L("قُرئت", "Read")}</th></tr></thead><tbody>{data.filter((d) => d.sent).map((d) => <tr key={d.date}><td>{i.day(d.date)}</td><td>{i.n(d.sent)}</td><td>{i.n(d.delivered)}</td><td>{i.n(d.read)}</td></tr>)}</tbody></table></div></details>
  </figure>;
}
