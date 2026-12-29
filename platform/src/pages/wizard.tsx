import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, Rocket, TriangleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { MAX_RATE, TEST_MAX, type Audience, type Campaign, type Contact, type Preflight, type Template, type VarMap, type VarSource } from "../../shared/api";
import { templateVars } from "../../shared/template";
import { localToUtc, utcToLocal } from "../../shared/time";
import { api, ApiError, post, put } from "../lib/api";
import { useAccounts, useFields, useGroups, useMe, useTemplates } from "../lib/data";
import { contactsN, recipients, useI18n } from "../lib/i18n";
import { campaignReason, checkText, formatPhone } from "../lib/messages";
import { Button, Confirm, Empty, Field, LoadError, Note, PageHead, SelectField, Skeleton, TextField, useFail, useToast } from "../ui/kit";
import { PhonePreview } from "../ui/preview";
import { UploadButton } from "./editor";
import { NumberState } from "./whatsapp";

type Draft = Pick<Campaign, "name" | "description" | "numberId" | "templateId" | "headerMediaId" | "audience" | "varMap" | "isTest" | "rate" | "timezone" | "scheduledAt">;
export function Wizard() {
  const { id } = useParams(), me = useMe().data!, [sp] = useSearchParams(), g = sp.get("group");
  const q = useQuery<Campaign>({ queryKey: ["draft", id], queryFn: () => api(`/campaigns/${id}`), enabled: !!id, staleTime: Infinity, gcTime: 0 });
  if (id && q.error) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (id && !q.data) return <Skeleton h={420} />;
  const start: Draft = q.data ?? { name: "", description: "", numberId: null, templateId: null, headerMediaId: null, audience: g ? { type: "groups", ids: [g] } : { type: "none" }, varMap: {}, isTest: false, rate: 15, timezone: me.tenant.timezone, scheduledAt: null };
  return <Steps key={id ?? "new"} id={id} start={start} reason={q.data?.reason ?? null} locked={!!q.data && q.data.status !== "draft"} />;
}

const ZONES = ["Asia/Riyadh", "Asia/Dubai", "Asia/Kuwait", "Asia/Qatar", "Asia/Bahrain", "Asia/Muscat", "Asia/Amman", "Africa/Cairo", "Africa/Casablanca", "Europe/London", "Europe/Istanbul", "UTC"];
function Steps({ id: first, start, reason, locked }: { id?: string; start: Draft; reason: string | null; locked: boolean }) {
  const i = useI18n(), { L } = i, go = useNavigate(), qc = useQueryClient(), fail = useFail(), toast = useToast();
  const [d, setD] = useState<Draft>(start), [step, setStep] = useState(0), [max, setMax] = useState(first ? 3 : 0), [busy, setBusy] = useState(false), [confirm, setConfirm] = useState(false), [pf, setPf] = useState<Preflight | null>(null), [err, setErr] = useState<string | null>(null);
  const id = useRef(first), top = useRef<HTMLHeadingElement>(null);
  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setErr(null); setPf(null); };
  const acc = useAccounts(), tpls = useTemplates();
  const numbers = acc.data?.flatMap((a) => a.numbers.map((n) => ({ a, n }))) ?? [], number = numbers.find((x) => x.n.id === d.numberId), tpl = tpls.data?.find((t) => t.id === d.templateId);
  useEffect(() => { const ok = numbers.filter((x) => x.a.status === "connected"); if (!d.numberId && ok.length === 1) setD((x) => ({ ...x, numberId: ok[0]!.n.id })); }, [acc.data]);
  const count = useQuery<{ audience: number; eligible: number; noConsent: number; suppressed: number }>({ queryKey: ["count", d.audience], queryFn: () => post("/campaigns/count", { audience: d.audience }), enabled: d.audience.type !== "none", staleTime: 10_000 });
  const names = [L("البيانات", "Details"), L("المستلمون", "Recipients"), L("الرسالة", "Message"), L("الإعدادات", "Settings"), L("المراجعة", "Review")];
  if (locked) return <Empty icon={<Rocket size={40} />} title={L("انطلقت هذه الحملة ولا يمكن تعديلها", "This campaign has launched and can't be edited")} action={<Link className="btn btn-primary" to={`/campaigns/${first}`}>{L("عرض النتائج", "View results")}</Link>} />;

  const problem = (s: number): string | null => {
    if (s === 0) return !d.name.trim() ? L("اكتب اسماً للحملة.", "Name the campaign.") : !d.numberId ? L("اختر رقم واتساب الذي ستُرسل منه.", "Choose the sending number.") : null;
    if (s === 1) return d.audience.type === "none" || ("ids" in d.audience && !d.audience.ids.length) ? L("اختر مستلماً واحداً على الأقل.", "Choose at least one recipient.") : count.data?.audience === 0 ? L("المجموعات المختارة فارغة.", "The selected groups are empty.") : null;
    if (s === 2) { if (!tpl) return L("اختر رسالة معتمدة.", "Choose an approved message."); const v = templateVars(tpl).find((v) => { const m = d.varMap[v]; return !m || (m.type === "text" && !m.value.trim()); }); return v ? L(`حدد مصدر بيانات المتغير ${v}.`, `Choose the data for ${v}.`) : !["NONE", "TEXT"].includes(tpl.headerType) && !(d.headerMediaId ?? tpl.headerMediaId) ? L("ارفع ملف الرسالة.", "Upload the media file.") : null; }
    if (s === 3) return d.scheduledAt !== null && d.scheduledAt < Date.now() + 120_000 ? L("اختر موعداً بعد دقيقتين على الأقل من الآن.", "Pick a time at least two minutes from now.") : null;
    return null;
  };
  const save = async () => {
    const { name, description, numberId, templateId, headerMediaId, audience, varMap, isTest, rate, timezone, scheduledAt } = d;
    const r = await (id.current ? put(`/campaigns/${id.current}`, { name, description, numberId, templateId, headerMediaId, audience, varMap, isTest, rate, timezone, scheduledAt }) : post("/campaigns", { name, description, numberId, templateId, headerMediaId, audience, varMap, isTest, rate, timezone, scheduledAt }));
    if (!id.current) { id.current = r.id; history.replaceState(history.state, "", `/campaigns/${r.id}/edit`); }
    qc.invalidateQueries({ queryKey: ["campaigns"] });
  };
  const move = async (to: number) => {
    for (let s = Math.min(step, to); s < to; s++) { const p = problem(s); if (p) { setStep(s); setErr(p); return; } }
    setBusy(true);
    try {
      if (d.name.trim()) await save();
      setStep(to); setMax((m) => Math.max(m, to)); setErr(null);
      if (to === 4) { setPf(null); setPf(await post(`/campaigns/${id.current}/preflight`)); }
      requestAnimationFrame(() => top.current?.focus());
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const launch = async () => {
    setBusy(true);
    try { const r = await post(`/campaigns/${id.current}/launch`); for (const k of ["campaigns", "campaign", "dashboard"]) qc.invalidateQueries({ queryKey: [k] }); toast("good", r.status === "scheduled" ? L("جُدولت الحملة", "Campaign scheduled") : L("انطلقت الحملة", "Campaign launched")); go(`/campaigns/${id.current}`); }
    catch (e) { fail(e); if (e instanceof ApiError && e.code === "preflight_failed") setPf(e.detail); } finally { setBusy(false); setConfirm(false); }
  };
  const seconds = pf ? Math.ceil(pf.eligible / d.rate) : 0;
  return <><PageHead title={d.name.trim() ? <bdi>{d.name}</bdi> : L("حملة جديدة", "New campaign")} />
    {reason && <Note tone="warn">{campaignReason(i, reason)}</Note>}
    <ol className="steps">{names.map((t, k) => <li key={k}><button type="button" data-s={k === step ? "on" : k < step || k <= max ? "done" : ""} aria-current={k === step ? "step" : undefined} disabled={k > max || busy} onClick={() => move(k)}><span className="num">{i.n(k + 1)}</span><span className="lbl"> {t}</span><span className="sr">{t}</span></button></li>)}</ol>
    <AnimatePresence mode="wait" initial={false}><motion.div key={step} className="stack-lg" initial={{ opacity: 0, x: i.dir === "rtl" ? -14 : 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <h2 ref={top} tabIndex={-1} style={{ outline: "none", fontSize: "1.25rem" }}>{[L("ما اسم الحملة ومن أي رقم؟", "Name it and choose the number"), L("من سيستلم الرسالة؟", "Who should receive it?"), L("ما الرسالة؟", "What's the message?"), L("متى وكيف تُرسل؟", "When and how to send?"), L("مراجعة أخيرة", "Final review")][step]}</h2>
      {step === 0 && <><TextField label={L("اسم الحملة", "Campaign name")} hint={L("لك وحدك، ولا يظهر للمستلمين", "For you only; recipients don't see it")} value={d.name} maxLength={120} onChange={(e) => set({ name: e.target.value })} placeholder={L("دعوة افتتاح فرع الرياض", "Riyadh branch opening")} /><TextField label={L("وصف (اختياري)", "Description (optional)")} value={d.description} maxLength={500} onChange={(e) => set({ description: e.target.value })} />
        <fieldset className="stack tight"><legend className="label" style={{ marginBottom: ".375rem" }}>{L("رقم الإرسال", "Sending number")}</legend>{!acc.data ? <Skeleton h={70} /> : !numbers.length ? <Note tone="warn">{L("لا يوجد رقم مرتبط. ", "No number connected. ")}<Link to="/whatsapp">{L("اربط رقمك أولاً", "Connect your number first")}</Link></Note> : numbers.map(({ a, n }) => <label key={n.id} className="choice"><input type="radio" name="number" checked={d.numberId === n.id} disabled={a.status !== "connected"} onChange={() => set({ numberId: n.id, ...(tpl && tpl.accountId !== a.id && { templateId: null, varMap: {} }) })} /><span className="grow row between"><span><bdi dir="ltr" className="num" style={{ fontWeight: 600 }}>{n.displayPhone}</bdi><br /><span className="small muted">{n.verifiedName}</span></span><NumberState account={a} number={n} /></span></label>)}</fieldset></>}
      {step === 1 && <><AudienceStep a={d.audience} set={(audience) => set({ audience })} />{d.audience.type !== "none" && count.data && count.data.audience > 0 && <Note tone={count.data.eligible ? "good" : "bad"}><strong>{L(`ستصل إلى ${recipients(i, count.data.eligible)}`, `Will reach ${recipients(i, count.data.eligible)}`)}</strong>{count.data.noConsent + count.data.suppressed > 0 && <div>{L(`سنستبعد ${i.n(count.data.noConsent)} دون موافقة مسجلة، و${i.n(count.data.suppressed)} في قائمة المنع.`, `Excluding ${i.n(count.data.noConsent)} without consent and ${i.n(count.data.suppressed)} on the block list.`)}</div>}</Note>}</>}
      {step === 2 && <MessageStep d={d} set={set} tpl={tpl} accountId={number?.a.id} list={tpls.data} sender={number?.n.verifiedName ?? ""} />}
      {step === 3 && <SettingsStep d={d} set={set} />}
      {step === 4 && (!pf ? <div className="stack" role="status"><p>{L("نفحص الحملة ونتأكد من حالة الرقم والرسالة لدى Meta…", "Checking the campaign and confirming its status with Meta…")}</p><Skeleton h={280} /></div> : <div className="editor"><div className="stack">
        <div className="verdict" style={{ background: pf.canLaunch ? "var(--good-bg)" : "var(--bad-bg)" }}>{pf.canLaunch ? <CircleCheck size={34} color="var(--good)" aria-hidden /> : <CircleAlert size={34} color="var(--bad)" aria-hidden />}<div><strong>{pf.canLaunch ? L("الحملة جاهزة للإطلاق", "Ready to launch") : L("أصلح البنود المعلَّمة قبل الإطلاق", "Fix the marked items before launching")}</strong><span>{pf.canLaunch ? d.scheduledAt ? L(`تنطلق ${i.date(d.scheduledAt, { dateStyle: "full", timeStyle: "short", timeZone: d.timezone })}`, `Starts ${i.date(d.scheduledAt, { dateStyle: "full", timeStyle: "short", timeZone: d.timezone })}`) : L(`يستغرق الإرسال نحو ${seconds < 90 ? i.count(seconds, ["ثانية", "ثانية واحدة", "ثانيتين", "# ثوانٍ", "# ثانية", "# ثانية"], ["", ""]) : i.count(Math.ceil(seconds / 60), ["دقيقة", "دقيقة", "دقيقتين", "# دقائق", "# دقيقة", "# دقيقة"], ["", ""])}`, `Sending takes about ${seconds < 90 ? `${i.n(seconds)} seconds` : `${i.n(Math.ceil(seconds / 60))} minutes`}`) : L("لن يُرسل شيء حتى تكتمل.", "Nothing will be sent until then.")}</span></div></div>
        <ul className="checks">{[...pf.checks].sort((a, b) => "bwo".indexOf(a.level[0]!) - "bwo".indexOf(b.level[0]!)).map((c, k) => { const t = checkText(i, c), I = { ok: CircleCheck, warn: TriangleAlert, block: CircleAlert }[c.level]; return <motion.li key={c.code + (c.extra ?? "")} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.04, duration: 0.2 }}><I size={20} className={c.level} aria-label={{ ok: L("سليم", "OK"), warn: L("تنبيه", "Warning"), block: L("مانع", "Blocking") }[c.level]} /><div><div style={{ fontWeight: 500 }}>{t.title}</div>{t.help && <div className="small muted">{t.help}</div>}</div></motion.li>; })}</ul>
        <Note>{L("تكلفة الرسائل تحددها Meta بحسب بلد المستلم ونوع الرسالة، وتُخصم من وسيلة الدفع في حسابك لديها. لا تتيح Meta السعر النهائي قبل الإرسال.", "Meta sets message costs by recipient country and type, billed to your payment method there. The final cost isn't available before sending.")} <a href="https://business.whatsapp.com/products/platform-pricing" target="_blank" rel="noreferrer">{L("أسعار Meta", "Meta pricing")}</a></Note></div>
        <div className="sticky">{tpl && <SamplePreview d={d} tpl={tpl} sender={number?.n.verifiedName ?? ""} />}</div></div>)}
      {err && <Note tone="bad">{err}</Note>}
    </motion.div></AnimatePresence>
    <div className="wiz-foot">{step > 0 ? <Button disabled={busy} onClick={() => move(step - 1)}>{L("السابق", "Back")}</Button> : <span />}
      {step < 4 ? <Button kind="primary" busy={busy} onClick={() => move(step + 1)}>{step === 3 ? L("فحص الحملة", "Check campaign") : L("التالي", "Next")}</Button> : pf && !pf.canLaunch ? <Button busy={busy} onClick={() => move(4)}>{L("إعادة الفحص", "Check again")}</Button> : <Button kind="primary" disabled={!pf} busy={busy} onClick={() => setConfirm(true)}><Rocket size={18} aria-hidden />{d.scheduledAt ? L("جدولة الحملة", "Schedule campaign") : L("إطلاق الحملة", "Launch campaign")}</Button>}</div>
    {confirm && pf && <Confirm title={d.scheduledAt ? L("جدولة الحملة؟", "Schedule the campaign?") : L("إطلاق الحملة الآن؟", "Launch now?")} action={d.scheduledAt ? L("تأكيد الجدولة", "Confirm schedule") : L("إطلاق الآن", "Launch now")} busy={busy} onClose={() => setConfirm(false)} onConfirm={launch}>{L(`تُرسل رسالة واتساب حقيقية إلى ${recipients(i, pf.eligible)} من الرقم `, `A real WhatsApp message goes to ${recipients(i, pf.eligible)} from `)}<bdi dir="ltr">{number?.n.displayPhone}</bdi>. {L("يمكنك إيقاف ما لم يُرسل، ولا يمكن سحب ما وصل.", "You can stop unsent messages, but not recall delivered ones.")}</Confirm>}</>;
}

function AudienceStep({ a, set }: { a: Audience; set: (a: Audience) => void }) {
  const i = useI18n(), { L } = i, g = useGroups(), [q, setQ] = useState(""), [picked, setPicked] = useState<Map<string, Contact>>(new Map());
  const list = useQuery<{ items: Contact[]; total: number }>({ queryKey: ["pick", q], queryFn: () => api(`/contacts?size=20&q=${encodeURIComponent(q)}`), enabled: a.type === "contacts", placeholderData: (p) => p });
  const ids = "ids" in a ? a.ids : [], toggle = (x: string) => (ids.includes(x) ? ids.filter((y) => y !== x) : [...ids, x]);
  const opt = (type: Audience["type"], t: string, s: string) => <label className="choice"><input type="radio" name="aud" checked={a.type === type} onChange={() => set(type === "all" ? { type } : { type: type as "groups", ids: [] })} /><span><strong style={{ fontWeight: 600 }}>{t}</strong><br /><span className="small muted">{s}</span></span></label>;
  return <><div className="grid-2">{opt("groups", L("مجموعات أو ملف مستورد", "Groups or an imported file"), L("كل ملف استوردته محفوظ كمجموعة", "Each imported file is saved as a group"))}{opt("contacts", L("أشخاص محددون", "Specific people"), L("ابحث واختر بالاسم أو الرقم", "Search and pick by name or number"))}{opt("all", L("كل جهات الاتصال", "All contacts"), L("كل من في قائمتك", "Everyone in your list"))}</div>
    {a.type === "groups" && (!g.data ? <Skeleton /> : !g.data.length ? <Note>{L("لا توجد مجموعات بعد. ", "No groups yet. ")}<Link to="/contacts/import">{L("استورد ملفاً", "Import a file")}</Link></Note> : <div className="table-wrap"><table><tbody>{g.data.map((x) => <tr key={x.id}><td><label className="check"><input type="checkbox" checked={ids.includes(x.id)} onChange={() => set({ type: "groups", ids: toggle(x.id) })} /><span className="grow row between"><span><bdi>{x.name}</bdi></span><span className="muted small">{contactsN(i, x.count)}</span></span></label></td></tr>)}</tbody></table></div>)}
    {a.type === "contacts" && <div className="stack"><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("ابحث بالاسم أو الرقم", "Search by name or number")} aria-label={L("بحث عن مستلم", "Find a recipient")} />{ids.length > 0 && <p className="small">{L(`اخترت ${contactsN(i, ids.length)}`, `${contactsN(i, ids.length)} selected`)}{picked.size > 0 && ": "}{[...picked.values()].slice(0, 6).map((c) => c.name || formatPhone(c.phone)).join(L("، ", ", "))}</p>}<div className="table-wrap"><table><tbody>{list.data?.items.map((c) => <tr key={c.id}><td><label className="check"><input type="checkbox" checked={ids.includes(c.id)} onChange={() => { setPicked((m) => { const n = new Map(m); n.has(c.id) ? n.delete(c.id) : n.set(c.id, c); return n; }); set({ type: "contacts", ids: toggle(c.id) }); }} /><span className="grow row between"><bdi>{c.name || L("بلا اسم", "No name")}</bdi><bdi dir="ltr" className="num muted">{formatPhone(c.phone)}</bdi></span></label></td></tr>)}{list.data && !list.data.items.length && <tr><td className="muted">{L("لا نتائج.", "No results.")}</td></tr>}</tbody></table></div></div>}</>;
}

function useSample(a: Audience) {
  const g = a.type === "groups" ? a.ids[0] : undefined;
  return useQuery<{ items: Contact[] }>({ queryKey: ["sample", g], queryFn: () => api(`/contacts?size=1${g ? `&group=${g}` : ""}`), staleTime: 60_000 }).data?.items[0];
}
const valueOf = (s: VarSource | undefined, c?: Contact) => !s ? "" : s.type === "text" ? s.value : (c ? (["name", "org", "email", "phone"].includes(s.key) ? (c as any)[s.key] : c.fields[s.key]) : "") || s.fallback;
function SamplePreview({ d, tpl, sender }: { d: Draft; tpl: Template; sender: string }) {
  const { L } = useI18n(), c = useSample(d.audience);
  return <div className="stack tight"><PhonePreview sender={sender || "—"} d={{ ...tpl, mediaId: d.headerMediaId ?? tpl.headerMediaId, values: Object.fromEntries(templateVars(tpl).map((v) => [v, valueOf(d.varMap[v], c)])) }} />{c && <p className="small muted" style={{ textAlign: "center" }}>{L("كما تصل إلى ", "As received by ")}<bdi>{c.name || formatPhone(c.phone)}</bdi></p>}</div>;
}

function MessageStep({ d, set, tpl, list, accountId, sender }: { d: Draft; set: (p: Partial<Draft>) => void; tpl?: Template; list?: Template[]; accountId?: string; sender: string }) {
  const { L } = useI18n(), fields = useFields().data ?? [];
  const ok = list?.filter((t) => t.status === "APPROVED" && t.supported && t.accountId === accountId) ?? [], waiting = list?.filter((t) => t.status === "PENDING").length ?? 0;
  const base: [string, string][] = [["name", L("الاسم", "Name")], ["org", L("الجهة", "Organization")], ["email", L("البريد", "Email")], ["phone", L("الجوال", "Phone")]];
  const guess = (v: string): VarSource | undefined => base.some(([k]) => k === v) || fields.includes(v) ? { type: "field", key: v, fallback: "" } : undefined;
  const choose = (t: Template) => { const m: VarMap = {}; for (const v of templateVars(t)) { const s = d.varMap[v] ?? guess(v); if (s) m[v] = s; } set({ templateId: t.id, headerMediaId: null, varMap: m }); };
  const put1 = (v: string, s?: VarSource) => { const m = { ...d.varMap }; if (s) m[v] = s; else delete m[v]; set({ varMap: m }); };
  if (!list) return <Skeleton h={260} />;
  if (!ok.length) return <Empty icon={<TriangleAlert size={36} />} title={waiting ? L("رسالتك ما زالت قيد مراجعة Meta", "Your message is still in review") : L("لا توجد رسالة معتمدة لهذا الرقم", "No approved message for this number")} action={!waiting && <Link className="btn btn-primary" to="/messages/new">{L("كتابة رسالة", "Write a message")}</Link>}>{L("تشترط Meta اعتماد نص الرسالة قبل إرسالها في حملة. حملتك محفوظة كمسودة وتجدها في صفحة الحملات.", "Meta must approve the text before a campaign can send it. Your campaign is saved as a draft.")}</Empty>;
  return <div className="editor"><div className="stack-lg"><div className="msg-cards" role="group" aria-label={L("الرسائل المعتمدة", "Approved messages")}>{ok.map((t) => <button type="button" key={t.id} className="msg-card" aria-pressed={t.id === d.templateId} onClick={() => choose(t)}><strong className="trunc" style={{ maxWidth: "100%" }}><bdi>{t.title}</bdi></strong><p dir="auto">{t.body}</p></button>)}</div><p className="small"><Link to="/messages/new">{L("كتابة رسالة جديدة", "Write a new message")}</Link></p>
    {tpl && !["NONE", "TEXT"].includes(tpl.headerType) && <div className="stack tight"><span className="label">{L("ملف الرسالة", "Media file")}</span><div className="row"><UploadButton kind={tpl.headerType} has={!!(d.headerMediaId ?? tpl.headerMediaId)} onDone={(m) => set({ headerMediaId: m })} />{!d.headerMediaId && tpl.headerMediaId && <span className="small muted">{L("نستخدم ملف الرسالة الأصلي ما لم تستبدله", "Using the original file unless you replace it")}</span>}</div></div>}
    {tpl && templateVars(tpl).length > 0 && <section className="stack"><div><h3>{L("من أين تأتي البيانات؟", "Where does the data come from?")}</h3><p className="muted small">{L("اربط كل متغير بعمود من ملفك، أو اكتب نصاً واحداً للجميع.", "Link each variable to a column in your file, or type one value for everyone.")}</p></div>{templateVars(tpl).map((v) => { const s = d.varMap[v]; return <div key={v} className="grid-2"><SelectField label={<bdi dir="ltr">{`{{${v}}}`}</bdi>} value={!s ? "" : s.type === "text" ? "t:" : "f:" + s.key} onChange={(e) => put1(v, e.target.value === "t:" ? { type: "text", value: "" } : e.target.value ? { type: "field", key: e.target.value.slice(2), fallback: s?.type === "field" ? s.fallback : "" } : undefined)}><option value="">{L("اختر المصدر", "Choose a source")}</option><optgroup label={L("بيانات المستلم", "Recipient data")}>{base.map(([k, t]) => <option key={k} value={"f:" + k}>{t}</option>)}{fields.map((f) => <option key={f} value={"f:" + f}>{f}</option>)}</optgroup><option value="t:">{L("نص ثابت للجميع", "Same text for everyone")}</option></SelectField>
      {s && <TextField label={s.type === "text" ? L("النص", "Text") : L("بديل عند غياب البيانات", "Fallback if missing")} value={s.type === "text" ? s.value : s.fallback} placeholder={s.type === "field" && v === "name" ? L("ضيفنا الكريم", "there") : ""} onChange={(e) => put1(v, s.type === "text" ? { ...s, value: e.target.value } : { ...s, fallback: e.target.value })} />}</div>; })}</section>}
  </div><div className="sticky">{tpl ? <SamplePreview d={d} tpl={tpl} sender={sender} /> : <p className="muted">{L("اختر رسالة لتظهر معاينتها.", "Choose a message to preview it.")}</p>}</div></div>;
}

function SettingsStep({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const i = useI18n(), { L } = i, zones = [...new Set([d.timezone, ...ZONES])];
  const later = d.scheduledAt !== null, zone = (z: string) => new Intl.DateTimeFormat(i.locale, { timeZone: z, timeZoneName: "long" }).formatToParts(Date.now()).find((p) => p.type === "timeZoneName")!.value;
  return <><fieldset className="stack tight"><legend className="label" style={{ marginBottom: ".375rem" }}>{L("نوع الحملة", "Campaign type")}</legend><div className="grid-2"><label className="choice"><input type="radio" name="test" checked={!d.isTest} onChange={() => set({ isTest: false })} /><span><strong style={{ fontWeight: 600 }}>{L("فعلية", "Live")}</strong><br /><span className="small muted">{L("لكل المستلمين المختارين", "To all selected recipients")}</span></span></label><label className="choice"><input type="radio" name="test" checked={d.isTest} onChange={() => set({ isTest: true })} /><span><strong style={{ fontWeight: 600 }}>{L("تجريبية", "Test")}</strong><br /><span className="small muted">{L(`رسائل حقيقية لعدد لا يتجاوز ${i.n(TEST_MAX)} مستلمين`, `Real messages to at most ${i.n(TEST_MAX)} people`)}</span></span></label></div></fieldset>
    <fieldset className="stack"><legend className="label" style={{ marginBottom: ".375rem" }}>{L("موعد الإرسال", "Send time")}</legend><div className="grid-2"><label className="choice"><input type="radio" name="when" checked={!later} onChange={() => set({ scheduledAt: null })} /><strong style={{ fontWeight: 600 }}>{L("فور الإطلاق", "Right after launch")}</strong></label><label className="choice"><input type="radio" name="when" checked={later} onChange={() => set({ scheduledAt: Math.ceil((Date.now() + 3_600_000) / 900_000) * 900_000 })} /><strong style={{ fontWeight: 600 }}>{L("في موعد لاحق", "Later")}</strong></label></div>
      {later && <div className="grid-2"><TextField label={L("التاريخ والوقت", "Date and time")} type="datetime-local" dir="ltr" value={utcToLocal(d.scheduledAt!, d.timezone)} min={utcToLocal(Date.now(), d.timezone)} onChange={(e) => e.target.value && set({ scheduledAt: localToUtc(e.target.value, d.timezone) })} /><SelectField label={L("المنطقة الزمنية", "Time zone")} value={d.timezone} onChange={(e) => set({ timezone: e.target.value, scheduledAt: localToUtc(utcToLocal(d.scheduledAt!, d.timezone), e.target.value) })}>{zones.map((z) => <option key={z} value={z}>{zone(z)}</option>)}</SelectField></div>}</fieldset>
    <Field label={L("سرعة الإرسال", "Sending speed")} hint={L("السرعة الأبطأ تمنحك وقتاً لإيقاف الحملة إن لاحظت خطأ. ولا نتجاوز حدود Meta في كل الأحوال.", "A slower speed gives you time to stop if something looks wrong. We never exceed Meta's limits.")}>{(a) => <select {...a} className="select" style={{ maxWidth: 320 }} value={d.rate} onChange={(e) => set({ rate: Number(e.target.value) })}>{[...new Set([5, 15, MAX_RATE, d.rate])].sort((x, y) => x - y).map((r) => <option key={r} value={r}>{L(`${{ 5: "هادئة", 15: "متوسطة", [MAX_RATE]: "سريعة" }[r] ?? ""} (نحو ${i.n(r * 60)} رسالة في الدقيقة)`, `${{ 5: "Gentle", 15: "Medium", [MAX_RATE]: "Fast" }[r] ?? ""} (about ${i.n(r * 60)} per minute)`)}</option>)}</select>}</Field></>;
}
