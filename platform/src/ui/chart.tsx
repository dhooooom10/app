import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "../lib/i18n";

const H = 200, PAD = 24;
const nice = (m: number) => { if (m <= 4) return 4; const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 4, 5, 10].map((k) => k * p).find((x) => x >= m)!; };

interface BarItem { key: string; value: number; tick: string; tip: ReactNode; row: ReactNode[] }
/** أعمدة عبر الزمن. في العربية يبدأ الزمن من اليمين ومحور القيم على اليمين. */
function Bars({ data, label, format, head, empty }: { empty?: string; data: BarItem[]; label: string; format: (v: number) => string; head: string[] }) {
  const i = useI18n(), rtl = i.dir === "rtl";
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(640), [over, setOver] = useState<number | null>(null), [pin, setPin] = useState<string | null>(null), pinned = data.findIndex((d) => d.key === pin), hot = over ?? (pinned < 0 ? null : pinned);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e!.contentRect.width)); o.observe(ref.current!); return () => o.disconnect(); }, []);
  const none = !!empty && data.every((d) => !d.value), max = nice(Math.max(...data.map((d) => d.value)));
  const axis = 52, inner = w - axis, step = inner / data.length, bw = Math.max(2, Math.min(24, step - 2));
  const cx = (k: number) => { const x = axis + step * (k + 0.5); return rtl ? w - x : x; };
  const y = (v: number) => H - (v / max) * (H - 8);
  const every = Math.ceil(data.length / Math.max(2, Math.floor(inner / 80)));
  /** العمود تحت المؤشر أو الإصبع. الضغط يثبّت قيمته، فتبقى ظاهرة بعد رفع الإصبع. */
  const under = (at: number) => { const r = ref.current!.getBoundingClientRect(), x = rtl ? r.right - at : at - r.left, k = Math.floor((x - axis) / step); return k >= 0 && k < data.length ? k : null; };
  const p = hot === null ? null : data[hot]!;
  return <figure>
    <div className="chart" ref={ref} onPointerLeave={() => setOver(null)} onPointerMove={(e) => setOver(under(e.clientX))} onClick={(e) => { const k = under(e.clientX); setPin((p) => (k === null || p === data[k]!.key ? null : data[k]!.key)); }}>
      <svg height={H + PAD} viewBox={`0 0 ${w} ${H + PAD}`} role="img" aria-label={label}>
        {(max % 2 ? [0, 1] : [0, 0.5, 1]).map((f) => <g key={f}><line x1={rtl ? 0 : axis} x2={rtl ? w - axis : w} y1={y(max * f)} y2={y(max * f)} stroke="var(--line)" /><text x={rtl ? w : 0} y={y(max * f) + 4} textAnchor="start" direction={rtl ? "rtl" : "ltr"}>{format(max * f)}</text></g>)}
        {p && <rect className="band-x" x={0} y={0} width={step} height={H} style={{ transform: `translateX(${cx(hot!) - step / 2}px)` }} />}
        {data.map((d, k) => { const top = y(d.value), h = H - top, r = Math.min(4, h, bw / 2), x = cx(k) - bw / 2; return d.value > 0 && <path key={d.key} className={pin === d.key ? "col hit" : "col"} style={pin === d.key ? undefined : { animationDelay: `${Math.round((k / data.length) * 260)}ms` }} fill="var(--brand)" opacity={hot === null || hot === k ? 1 : 0.4} d={`M${x} ${H}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${H}Z`} />; })}
        {data.map((d, k) => k % every === 0 && <text key={d.key} x={cx(k)} y={H + 18} textAnchor="middle">{d.tick}</text>)}
      </svg>
      {none && <p className="chart-empty">{empty}</p>}
      {p && !none && <div className="tip" style={{ transform: `translateX(calc(${Math.min(Math.max(cx(hot!), 110), w - 110)}px - 50%))` }}>{p.tip}</div>}
    </div>
    {!none && <details className="small" style={{ marginTop: ".5rem" }}><summary className="muted">{i.L("عرض الأرقام في جدول", "Show as table")}</summary><div className="table-wrap" style={{ marginTop: ".5rem", maxHeight: 260 }}><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{data.filter((d) => d.value).map((d) => <tr key={d.key}>{d.row.map((r, k) => <td key={k}>{r}</td>)}</tr>)}</tbody></table></div></details>}
  </figure>;
}

export function ActivityChart({ data, empty }: { empty?: string; data: { date: string; sent: number; delivered: number; read: number }[] }) {
  const i = useI18n();
  return <Bars empty={empty} label={i.L("الرسائل المرسلة يومياً", "Messages sent per day")} format={i.n} head={[i.L("اليوم", "Day"), i.L("مرسلة", "Sent"), i.L("تم التسليم", "Delivered"), i.L("مقروءة", "Read")]} data={data.map((d) => ({
    key: d.date, value: d.sent, tick: i.day(d.date), row: [i.day(d.date), i.n(d.sent), i.n(d.delivered), i.n(d.read)],
    tip: <><strong>{i.day(d.date, { weekday: "short", day: "numeric", month: "long" })}</strong><br />{i.L("مرسلة", "Sent")} {i.n(d.sent)}، {i.L("تم تسليم", "delivered")} {i.n(d.delivered)}، {i.L("مقروءة", "read")} {i.n(d.read)}</> }))} />;
}
export function RevenueChart({ data }: { data: { month: string; total: number }[] }) {
  const i = useI18n(), m = (x: string, month: "short" | "long") => i.day(`${x}-01`, { month, ...(month === "long" && { year: "numeric" }) });
  return <Bars label={i.L("الإيراد الشهري بالريال", "Monthly revenue in SAR")} format={i.n} head={[i.L("الشهر", "Month"), i.L("الإيراد", "Revenue")]} data={data.map((d) => ({
    key: d.month, value: Math.max(0, d.total / 100), tick: m(d.month, "short"), row: [m(d.month, "long"), i.money(d.total)], tip: <><strong>{m(d.month, "long")}</strong><br />{i.money(d.total)}</> }))} />;
}
