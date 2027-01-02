import { useState } from "react";
import { useI18n } from "../lib/i18n";
import { Num } from "./track";

/** من الإرسال إلى التفاعل: كل مرحلة ونسبتها مما أُرسل. الضغط على مرحلة يعيد ملء شريطها ويشرح ما ضاع قبلها. */
export function Journey({ d }: { d: { sent: number; delivered: number; read: number; replied: number } }) {
  const i = useI18n(), { L, pct } = i, [at, setAt] = useState<{ k: number; n: number } | null>(null);
  const many = (n: number) => i.count(n, ["لا رسائل", "رسالة واحدة", "رسالتان", "# رسائل", "# رسالة", "# رسالة"], ["# message", "# messages"]);
  const f = [
    [L("مرسلة", "Sent"), d.sent, "var(--s-sent)", L("كل ما قبلته Meta للإرسال في هذه الفترة.", "Everything Meta accepted in this period.")],
    [L("تم التسليم", "Delivered"), d.delivered, "var(--s-delivered)", L(`لم تصل بعد: ${many(Math.max(0, d.sent - d.delivered))}.`, `Not delivered yet: ${many(Math.max(0, d.sent - d.delivered))}.`)],
    [L("مقروءة", "Read"), d.read, "var(--s-read)", L(`قُرئ ${pct(d.read, d.delivered)} مما وصل.`, `${pct(d.read, d.delivered)} of delivered messages were read.`)],
    [L("تفاعلوا", "Replied"), d.replied, "var(--night-2)", L(`تفاعل ${pct(d.replied, d.read)} ممن قرؤوا.`, `${pct(d.replied, d.read)} of readers replied.`)],
  ] as const;
  return <><dl className="steps-bars" data-on={at ? "" : undefined}>{f.map(([t, v, c], k) => <div key={t} data-me={at?.k === k ? "" : undefined} onClick={() => setAt((a) => ({ k, n: (a?.n ?? 0) + 1 }))}><dt><button type="button" aria-pressed={at?.k === k}>{t}</button></dt><dd><Num value={v} /> <span className="small muted num">{pct(v, d.sent)}</span></dd><span className="meter" aria-hidden><span key={at?.k === k ? at.n : 0} style={{ width: `${d.sent ? Math.min(100, (v / d.sent) * 100) : 0}%`, background: c }} /></span></div>)}</dl>
    {d.sent > 0 && <p className="small muted hint-line" aria-live="polite">{at ? f[at.k]![3] : L("اضغط أي مرحلة لتفاصيلها.", "Tap a stage for details.")}</p>}</>;
}

const ENOUGH = 30;
/** متى تُقرأ الرسائل: سبعة أيام في ثماني فترات، والأغمق أكثر قراءة. */
export function ReadTimes({ reads }: { reads: number[][] }) {
  const i = useI18n(), { L } = i, [over, setOver] = useState<[number, number] | null>(null), [pin, setPin] = useState<[number, number] | null>(null), hot = over ?? pin;
  const all = reads.flat(), total = all.reduce((a, b) => a + b, 0), max = Math.max(...all, 1), best = all.indexOf(Math.max(...all));
  // 4 يناير 1970 أحد
  const day = (k: number, weekday: "short" | "long") => i.date((3 + k) * 86_400_000, { weekday, timeZone: "UTC" }), hour = (s: number) => i.date((s % 8) * 10_800_000, { hour: "numeric", hour12: true, timeZone: "UTC" });
  const when = (k: number, s: number) => L(`${day(k, "long")}، من ${hour(s)} إلى ${hour(s + 1)}`, `${day(k, "long")}, ${hour(s)} to ${hour(s + 1)}`);
  return <><p className="small hint-line" aria-live="off">{hot ? <><strong>{when(...hot)}</strong>: <span className="num">{i.count(reads[hot[0]]![hot[1]]!, ["لا قراءات", "قراءة واحدة", "قراءتان", "# قراءات", "# قراءة", "# قراءة"], ["# read", "# reads"])}</span></>
    : !total ? <span className="muted">{L("تمتلئ الخريطة حين تُقرأ رسائلك.", "This fills in as your messages are read.")}</span> : total < ENOUGH ? <span className="muted">{L("القراءات قليلة بعد للحكم على أفضل وقت.", "Too few reads yet to name a best time.")}</span> : <>{L("الأكثر قراءة: ", "Most reads: ")}<strong>{when(Math.floor(best / 8), best % 8)}</strong></>}</p>
    <table className="heat" onPointerLeave={() => setOver(null)}><caption className="sr">{L("عدد القراءات حسب اليوم والوقت", "Reads by day and time")}</caption>
      <thead><tr><td />{Array.from({ length: 8 }, (_, s) => <th key={s} scope="col"><span className={s % 2 ? "sr" : ""}>{hour(s)}</span></th>)}</tr></thead>
      <tbody>{reads.map((r, k) => <tr key={k}><th scope="row">{day(k, "short")}</th>{r.map((v, s) => <td key={s} onPointerEnter={() => setOver([k, s])} onClick={() => setPin(pin?.[0] === k && pin[1] === s ? null : [k, s])} data-pin={pin?.[0] === k && pin[1] === s ? "" : undefined} data-v={v ? Math.ceil((v / max) * 4) : 0}><span className="sr">{i.n(v)}</span></td>)}</tr>)}</tbody></table></>;
}
