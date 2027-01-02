import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Pause, Play, Send, X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { Campaign, ExtMe } from "../shared/api";
import { post } from "../src/lib/api";
import { useCampaigns } from "../src/lib/data";
import { recipients, useI18n } from "../src/lib/i18n";
import { campaignReason, STATUS } from "../src/lib/messages";
import { Badge, Button, Confirm, Empty, LoadError, Skeleton, useFail } from "../src/ui/kit";
import { Bar } from "../src/ui/track";
import { SITE } from "./main";

export function Campaigns({ me }: { me: ExtMe }) {
  const i = useI18n(), { L } = i, q = useCampaigns(), qc = useQueryClient(), fail = useFail(), [busy, setBusy] = useState(""), [stop, setStop] = useState<Campaign | null>(null);
  const act = async (c: Campaign, a: "pause" | "resume" | "cancel") => { setBusy(c.id + a); try { await post(`/campaigns/${c.id}/${a}`); await qc.invalidateQueries({ queryKey: ["campaigns"] }); setStop(null); } catch (e) { fail(e); } finally { setBusy(""); } };
  if (q.error) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (!q.data) return <Skeleton h={320} />;
  const list = q.data.filter((c) => c.status !== "draft").slice(0, 10), op = me.role !== "viewer";
  return <div className="stack"><h1>{L("آخر الحملات", "Recent campaigns")}</h1>
    {!list.length ? <Empty icon={<Send size={36} />} title={L("لم ترسل حملة بعد", "No campaigns yet")}>{L("ابدأ من «إرسال»، وتابع وصولها هنا.", "Start from Send and follow delivery here.")}</Empty> : <ul className="stack">{list.map((c, n) => { const s = STATUS[c.status]!, k = c.counts!; return <motion.li key={c.id} className="ext-card stack tight" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(n, 6) * 0.04 }}>
      <div className="row between nowrap"><a className="trunc cell-link" href={`${SITE}/campaigns/${c.id}`} target="_blank" rel="noreferrer"><bdi>{c.name}</bdi></a><Badge tone={`${s.tone}${c.status === "running" ? " live" : ""}`}>{L(...s.t)}</Badge></div>
      {c.total > 0 && <Bar thin d={k} />}
      <span className="small muted num">{c.status === "scheduled" ? L("موعدها ", "Scheduled for ") + i.date(c.scheduledAt!) : `${recipients(i, c.total)}${L("، سُلّم ", ", delivered ")}${i.n(k.delivered)}${L("، قُرئ ", ", read ")}${i.n(k.read)}`}</span>
      {c.reason && c.reason !== "user" && <span className="small" style={{ color: "var(--warn)" }}>{campaignReason(i, c.reason)}</span>}
      {op && ["running", "paused", "scheduled"].includes(c.status) && <div className="row">{c.status === "running" && <Button small busy={busy === c.id + "pause"} onClick={() => act(c, "pause")}><Pause size={16} aria-hidden />{L("إيقاف مؤقت", "Pause")}</Button>}{c.status === "paused" && <Button small busy={busy === c.id + "resume"} onClick={() => act(c, "resume")}><Play size={16} className="flip" aria-hidden />{L("استئناف", "Resume")}</Button>}<Button small kind="bad" onClick={() => setStop(c)}><X size={16} aria-hidden />{L("إلغاء", "Cancel")}</Button></div>}</motion.li>; })}</ul>}
    <a className="btn btn-plain" href={`${SITE}/campaigns`} target="_blank" rel="noreferrer">{L("كل الحملات في رَسِل", "All campaigns in RASEL")}<ExternalLink size={18} aria-hidden /></a>
    {stop && <Confirm title={L("إلغاء الحملة؟", "Cancel this campaign?")} action={L("إلغاء الحملة", "Cancel campaign")} bad busy={busy === stop.id + "cancel"} onConfirm={() => act(stop, "cancel")} onClose={() => setStop(null)}>{L("لن تُرسل الرسائل المتبقية، ولا يمكن استئنافها. ما أُرسل لا يُسترجع.", "Remaining messages won't be sent and it can't be resumed. Sent messages can't be recalled.")}</Confirm>}</div>;
}
