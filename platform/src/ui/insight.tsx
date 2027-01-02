import { useState } from "react";
import { useI18n } from "../lib/i18n";
import { Num } from "./track";

/** من الإرسال إلى التفاعل: كل مرحلة ونسبتها مما أُرسل. */
export function Journey({ d }: { d: { sent: number; delivered: number; read: number; replied: number } }) {
  const { L, pct } = useI18n();
  const f = [[L("مرسلة", "Sent"), d.sent, "var(--s-sent)"], [L("تم التسليم", "Delivered"), d.delivered, "var(--s-delivered)"], [L("مقروءة", "Read"), d.read, "var(--s-read)"], [L("تفاعلوا", "Replied"), d.replied, "var(--night-2)"]] as const;
  return <dl className="steps-bars">{f.map(([t, v, c]) => <div key={t}><dt>{t}</dt><dd><Num value={v} /> <span className="small muted num">{pct(v, d.sent)}</span></dd><span className="meter" aria-hidden><span style={{ width: `${d.sent ? Math.min(100, (v / d.sent) * 100) : 0}%`, background: c }} /></span></div>)}</dl>;
}

const ENOUGH = 30;
/** متى تُقرأ الرسائل: سبعة أيام في ثماني فترات، والأغمق أكثر قراءة. */
export function ReadTimes({ reads }: { reads: number[][] }) {
  const i = useI18n(), { L } = i, [hot, setHot] = useState<[number, number] | null>(null);
  const all = reads.flat(), total = all.reduce((a, b) => a + b, 0), max = Math.max(...all, 1), best = all.indexOf(Math.max(...all));
  // 4 يناير 1970 أحد
  const day = (k: number, weekday: "short" | "long") => i.date((3 + k) * 86_400_000, { weekday, timeZone: "UTC" }), hour = (s: number) => i.date((s % 8) * 10_800_000, { hour: "numeric", hour12: true, timeZone: "UTC" });
  const when = (k: number, s: number) => L(`${day(k, "long")}، من ${hour(s)} إلى ${hour(s + 1)}`, `${day(k, "long")}, ${hour(s)} to ${hour(s + 1)}`);
  return <><p className="small hint-line" aria-live="off">{hot ? <><strong>{when(...hot)}</strong>: <span className="num">{i.count(reads[hot[0]]![hot[1]]!, ["لا قراءات", "قراءة واحدة", "قراءتان", "# قراءات", "# قراءة", "# قراءة"], ["# read", "# reads"])}</span></>
    : !total ? <span className="muted">{L("تمتلئ الخريطة حين تُقرأ رسائلك.", "This fills in as your messages are read.")}</span> : total < ENOUGH ? <span className="muted">{L("القراءات قليلة بعد للحكم على أفضل وقت.", "Too few reads yet to name a best time.")}</span> : <>{L("الأكثر قراءة: ", "Most reads: ")}<strong>{when(Math.floor(best / 8), best % 8)}</strong></>}</p>
    <table className="heat" onPointerLeave={() => setHot(null)}><caption className="sr">{L("عدد القراءات حسب اليوم والوقت", "Reads by day and time")}</caption>
      <thead><tr><td />{Array.from({ length: 8 }, (_, s) => <th key={s} scope="col"><span className={s % 2 ? "sr" : ""}>{hour(s)}</span></th>)}</tr></thead>
      <tbody>{reads.map((r, k) => <tr key={k}><th scope="row">{day(k, "short")}</th>{r.map((v, s) => <td key={s} onPointerEnter={() => setHot([k, s])} data-v={v ? Math.ceil((v / max) * 4) : 0}><span className="sr">{i.n(v)}</span></td>)}</tr>)}</tbody></table></>;
}
