import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bold, Braces, Italic, Plus, Smartphone, Smile, Sparkles, Strikethrough, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import type { Template } from "../../shared/api";
import { LIMITS, OPT_OUT_BUTTON, templateVars, validateTemplate, VAR_NAME, type Button as Btn, type HeaderType, type Issue, type TemplateContent } from "../../shared/template";
import { api, post, put } from "../lib/api";
import { can, useAccounts, useMe } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { issueText, TPL_REASON } from "../lib/messages";
import { Button, Dialog, Field, IconButton, LoadError, Note, PageHead, SelectField, Skeleton, TextField, useFail, useToast } from "../ui/kit";
import { Assistant, useAssistant } from "../ui/assistant";
import { PhonePreview } from "../ui/preview";
import { TplBadge, useDuplicate } from "./messages";

type Draft = TemplateContent & { title: string };
const EMOJI = "😊 👋 🎉 🎁 ✨ ⭐ 🌟 🔥 ❤️ 💜 🌹 🌙 🕌 🤝 🙏 👏 👍 ✅ ⏰ 📅 📍 📞 📣 🔔 📎 🎓 🏆 🛍️ 🚚 💳 🎟️ ☕".split(" ");
export const ACCEPT: Record<string, string> = { IMAGE: "image/jpeg,image/png", VIDEO: "video/mp4", DOCUMENT: "application/pdf" };
export async function uploadMedia(f: File): Promise<{ id: string; kind: string }> { return api(`/media?name=${encodeURIComponent(f.name)}`, { body: f }); }
export function UploadButton({ kind, onDone, has }: { kind: string; onDone: (id: string) => void; has: boolean }) {
  const { L } = useI18n(), fail = useFail(), [busy, setBusy] = useState(false), ref = useRef<HTMLInputElement>(null);
  return <><Button busy={busy} onClick={() => ref.current!.click()}>{!busy && <Upload size={18} aria-hidden />}{has ? L("استبدال الملف", "Replace file") : L("رفع الملف", "Upload file")}</Button><input ref={ref} className="sr" tabIndex={-1} aria-hidden type="file" accept={ACCEPT[kind]} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); try { onDone((await uploadMedia(f)).id); } catch (x) { fail(x); } finally { setBusy(false); } }} /></>;
}
function Menu({ label, icon, children }: { label: string; icon: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current!.contains(e.target as Node)) setOpen(false); }; addEventListener("pointerdown", f); addEventListener("keydown", f); return () => { removeEventListener("pointerdown", f); removeEventListener("keydown", f); }; }, [open]);
  return <div className="menu" ref={ref}><button type="button" className="btn btn-quiet btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{icon}{label}</button>{open && <div>{children(() => setOpen(false))}</div>}</div>;
}

export function Editor() {
  const { id } = useParams(), i = useI18n(), { L } = i;
  const q = useQuery<Template>({ queryKey: ["template", id], queryFn: () => api(`/templates/${id}`), enabled: !!id, refetchInterval: (x) => (x.state.data?.status === "PENDING" ? 4000 : false) });
  if (id && q.error) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (id && !q.data) return <Skeleton h={420} />;
  if (q.data && q.data.status !== "DRAFT") return <ReadOnly t={q.data} />;
  const lang = i.locale;
  const start: Draft = q.data ?? { title: "", language: lang, category: "MARKETING", headerType: "NONE", headerText: "", headerMediaId: null, body: L("مرحباً {{name}}،\n\n", "Hello {{name}},\n\n"), footer: "", buttons: [{ type: "QUICK_REPLY", text: OPT_OUT_BUTTON[lang]! }], examples: { name: L("نورة", "Noura") } };
  return <Form key={id ?? "new"} id={id} start={start} />;
}

/** من بدأ كتابة القالب من داخل حملة يعود إليها بضغطة. */
function BackToCampaign() {
  const { L } = useI18n(), [sp] = useSearchParams(), c = sp.get("campaign");
  return c && <Note tone="info"><div className="row between"><span className="grow">{L("تكتب هذا القالب لحملة محفوظة كمسودة. يمكنك اختياره فيها بعد اعتماده.", "This template is for a campaign saved as a draft. Pick it there once approved.")}</span><Link className="btn btn-plain btn-sm" to={`/campaigns/${c}/edit?step=2`}>{L("العودة إلى الحملة", "Back to campaign")}</Link></div></Note>;
}
function ReadOnly({ t }: { t: Template }) {
  const { L } = useI18n(), me = useMe().data!, dup = useDuplicate();
  return <><BackToCampaign /><PageHead title={<bdi>{t.title}</bdi>} sub={<TplBadge s={t.status} />}>{can(me, "operator") && <Button kind={t.status === "REJECTED" ? "primary" : "plain"} onClick={() => dup(t)}>{L("نسخ وتعديل", "Duplicate and edit")}</Button>}</PageHead>
    {t.status === "PENDING" && <Note>{L("أرسلناها إلى Meta للمراجعة. تكفي عادةً دقائق وقد تصل إلى 24 ساعة، وتتحدث الحالة هنا تلقائياً.", "Sent to Meta for review. It usually takes minutes, up to 24 hours. The status updates here by itself.")}</Note>}
    {t.reason && ["REJECTED", "PAUSED", "DISABLED"].includes(t.status) && <Note tone="bad">{L("السبب بحسب Meta: ", "Reason from Meta: ")}{TPL_REASON[t.reason] ? L(...TPL_REASON[t.reason]!) : t.reason}. {L("انسخها وعدّلها ثم أرسلها من جديد.", "Duplicate it, edit, and submit again.")}</Note>}
    {!t.supported && <Note tone="warn">{L("تحتوي على عناصر لا تدعمها المنصة بعد، فلا يمكن استخدامها في الحملات من هنا.", "It uses elements we don't support yet, so campaigns here can't use it.")}</Note>}
    <PhonePreview sender={me.tenant.name} d={{ ...t, mediaId: t.headerMediaId, values: t.examples }} /></>;
}

function Form({ id, start }: { id?: string; start: Draft }) {
  const i = useI18n(), { L } = i, me = useMe().data!, op = can(me, "operator"), acc = useAccounts(), go = useNavigate(), qc = useQueryClient(), fail = useFail(), toast = useToast();
  const [d, setD] = useState<Draft>(start), [dirty, setDirty] = useState(false), [show, setShow] = useState(false), [busy, setBusy] = useState(""), [newVar, setNewVar] = useState(""), [pick, setPick] = useState(false), [peek, setPeek] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null), [sp] = useSearchParams(), qs = sp.get("campaign") ? `?campaign=${sp.get("campaign")}` : "", [ai, setAi] = useState(false), helper = useAssistant(op).data?.ready;
  const set = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setDirty(true); };
  useEffect(() => { if (!dirty) return; const f = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener("beforeunload", f); return () => removeEventListener("beforeunload", f); }, [dirty]);
  const issues = validateTemplate(d), err = (f: Issue["field"]) => (show ? issues.filter((x) => x.field === f).map((x) => issueText(i, x)).join(" ") || null : null);
  const vars = templateVars(d);

  const splice = (before: string, after = "") => {
    const a = area.current!, [s, e] = [a.selectionStart, a.selectionEnd], sel = d.body.slice(s, e);
    set({ body: d.body.slice(0, s) + before + sel + after + d.body.slice(e) });
    requestAnimationFrame(() => { a.focus(); const p = s + before.length + sel.length + (sel ? after.length : 0); a.setSelectionRange(p, p); });
  };
  const addVar = (v: string, ex: string) => { splice(`{{${v}}}`); setD((x) => ({ ...x, examples: { ...x.examples, [v]: x.examples[v] || ex } })); };
  const save = async () => { const { title, language, category, headerType, headerText, headerMediaId, body, footer, buttons, examples } = d; const p = { title: title.trim() || L("رسالة بلا عنوان", "Untitled message"), language, category, headerType, headerText, headerMediaId, body, footer, buttons, examples: Object.fromEntries(Object.entries(examples).filter(([k]) => vars.includes(k))) }; const r = id ? await put(`/templates/${id}`, p) : await post("/templates", p); setDirty(false); qc.invalidateQueries({ queryKey: ["templates"] }); return r.id as string; };
  const run = async (k: string, f: () => Promise<void>) => { setBusy(k); try { await f(); } catch (e) { fail(e); } finally { setBusy(""); } };
  const saveDraft = () => run("save", async () => { const n = await save(); toast("good", L("حُفظت المسودة", "Draft saved")); if (!id) go(`/messages/${n}${qs}`, { replace: true }); else qc.invalidateQueries({ queryKey: ["template", id] }); });
  const accounts = acc.data?.filter((a) => a.status === "connected") ?? [];
  const submit = (accountId?: string) => {
    setShow(true);
    if (issues.length) return toast("bad", issueText(i, issues[0]!));
    if (!accounts.length) return toast("bad", L("اربط حساب واتساب أولاً، ثم أرسل الرسالة للاعتماد.", "Connect WhatsApp first, then submit."));
    if (!accountId && accounts.length > 1) return setPick(true);
    setPick(false);
    run("submit", async () => { const n = await save(); await post(`/templates/${n}/submit`, { accountId: accountId ?? accounts[0]!.id }).catch((e) => { go(`/messages/${n}${qs}`, { replace: true }); throw e; }); qc.invalidateQueries({ queryKey: ["templates"] }); await qc.invalidateQueries({ queryKey: ["template", n] }); toast("good", L("أُرسلت إلى Meta للمراجعة", "Submitted to Meta")); go(`/messages/${n}${qs}`, { replace: true }); });
  };
  const btn = (k: number, p: Partial<Btn>) => set({ buttons: d.buttons.map((b, j) => (j === k ? ({ ...b, ...p } as Btn) : b)) });
  const stop = OPT_OUT_BUTTON[d.language.slice(0, 2)]!, hasStop = d.buttons.some((b) => b.text === stop);
  const count = (v: string, max: number) => <span className="num" style={{ color: v.length > max ? "var(--bad-ink)" : undefined }}>{L(`${i.n(v.length)} من ${i.n(max)}`, `${i.n(v.length)} of ${i.n(max)}`)}</span>;
  const known: [string, string, string][] = [["name", L("اسم المستلم", "Recipient name"), L("نورة", "Noura")], ["org", L("الجهة", "Organization"), L("شركة الأفق", "Horizon Co.")], ["event_name", L("اسم المناسبة", "Event name"), L("ملتقى العملاء", "Customer meetup")], ["date", L("الموعد", "Date"), L("الأحد 7 مساءً", "Sunday 7 PM")]];

  return <><BackToCampaign /><PageHead title={id ? L("تعديل القالب", "Edit template") : L("قالب جديد", "New template")}>{op && <><Button busy={busy === "save"} disabled={!!busy} onClick={saveDraft}>{L("حفظ مسودة", "Save draft")}</Button><Button kind="primary" busy={busy === "submit"} disabled={!!busy} onClick={() => submit()}>{L("إرسال للاعتماد", "Submit for approval")}</Button></>}</PageHead>
    <div className="editor"><div className="stack-lg">
      <section className="stack"><TextField label={L("عنوان داخلي", "Internal title")} hint={L("لك وحدك، ولا يظهر للمستلم", "For you only; recipients don't see it")} value={d.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} placeholder={L("دعوة افتتاح الفرع", "Branch opening invitation")} />
        <div className="grid-2"><SelectField label={L("نوع الرسالة", "Message type")} value={d.category} onChange={(e) => set({ category: e.target.value as Draft["category"] })} hint={d.category === "MARKETING" ? L("دعوات وعروض وأخبار", "Invitations, offers, news") : L("تأكيد أو تذكير يخص طلباً قائماً", "Confirmations or reminders about an existing request")}><option value="MARKETING">{L("تسويقية", "Marketing")}</option><option value="UTILITY">{L("خدمية", "Utility")}</option></SelectField>
          <SelectField label={L("لغة الرسالة", "Message language")} value={d.language} onChange={(e) => set({ language: e.target.value, buttons: d.buttons.map((b) => (b.text === stop ? { ...b, text: OPT_OUT_BUTTON[e.target.value.slice(0, 2)]! } : b)) })}><option value="ar">العربية</option><option value="en">English</option></SelectField></div></section>
      <section className="stack"><SelectField label={L("أعلى الرسالة", "Header")} value={d.headerType} onChange={(e) => set({ headerType: e.target.value as HeaderType, headerMediaId: null })}><option value="NONE">{L("بلا إضافة", "None")}</option><option value="TEXT">{L("عنوان نصي", "Text title")}</option><option value="IMAGE">{L("صورة", "Image")}</option><option value="VIDEO">{L("فيديو", "Video")}</option><option value="DOCUMENT">{L("مستند PDF", "PDF document")}</option></SelectField>
        {d.headerType === "TEXT" && <TextField label={L("نص العنوان", "Title text")} value={d.headerText} error={err("header")} hint={count(d.headerText, LIMITS.header)} onChange={(e) => set({ headerText: e.target.value })} />}
        {ACCEPT[d.headerType] && <div className="stack tight"><div><UploadButton kind={d.headerType} has={!!d.headerMediaId} onDone={(m) => set({ headerMediaId: m })} /></div><span className={err("header") ? "small" : "small muted"} style={err("header") ? { color: "var(--bad-ink)" } : undefined}>{err("header") ?? { IMAGE: L("JPG أو PNG حتى 5 ميجابايت", "JPG or PNG up to 5 MB"), VIDEO: L("MP4 حتى 16 ميجابايت", "MP4 up to 16 MB"), DOCUMENT: L("PDF حتى 20 ميجابايت", "PDF up to 20 MB") }[d.headerType as "IMAGE"]}</span></div>}
        <Field label={L("نص الرسالة", "Message text")} error={err("body")} hint={count(d.body, LIMITS.body)}>{(a) => <div className="composer"><div className="tools"><IconButton label={L("عريض", "Bold")} onClick={() => splice("*", "*")}><Bold size={18} /></IconButton><IconButton label={L("مائل", "Italic")} onClick={() => splice("_", "_")}><Italic size={18} /></IconButton><IconButton label={L("مشطوب", "Strikethrough")} onClick={() => splice("~", "~")}><Strikethrough size={18} /></IconButton>
          <Menu label={L("رمز", "Emoji")} icon={<Smile size={18} aria-hidden />}>{(close) => <div className="emojis">{EMOJI.map((e) => <button key={e} type="button" onClick={() => { splice(e); close(); }}>{e}</button>)}</div>}</Menu>
          <Menu label={L("بيانات المستلم", "Recipient data")} icon={<Braces size={18} aria-hidden />}>{(close) => <div className="stack tight">{known.map(([v, t, ex]) => <button key={v} type="button" className="opt" onClick={() => { addVar(v, ex); close(); }}><span>{t}</span><bdi className="small muted" dir="ltr">{v}</bdi></button>)}<form className="row nowrap" style={{ padding: ".5rem .625rem 0" }} onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); if (VAR_NAME.test(newVar)) { addVar(newVar, ""); setNewVar(""); close(); } }}><input className="input" dir="ltr" value={newVar} onChange={(e) => setNewVar(e.target.value.toLowerCase().replace(/[\s-]+/g, "_"))} placeholder="branch_name" aria-label={L("متغير آخر بحروف إنجليزية", "Another variable in English letters")} /><Button type="submit" small disabled={!VAR_NAME.test(newVar)}>{L("إدراج", "Insert")}</Button></form></div>}</Menu>{helper && <button type="button" className="btn btn-quiet btn-sm ai" onClick={() => setAi(true)}><Sparkles size={18} aria-hidden />{L("ساعدني في الكتابة", "Help me write")}</button>}</div>
          <textarea {...a} ref={area} className="textarea" dir={d.language === "ar" ? "rtl" : "ltr"} value={d.body} onChange={(e) => set({ body: e.target.value })} /></div>}</Field>
        <div className="only-md"><Button onClick={() => setPeek(true)}><Smartphone size={18} aria-hidden />{L("معاينة على الجوال", "Preview on phone")}</Button></div>
        <TextField label={L("تذييل صغير (اختياري)", "Footer (optional)")} value={d.footer} error={err("footer")} hint={count(d.footer, LIMITS.footer)} onChange={(e) => set({ footer: e.target.value })} /></section>
      {vars.length > 0 && <section className="stack"><div><h2>{L("أمثلة للمتغيرات", "Variable examples")}</h2><p className="muted">{L("تراها Meta عند المراجعة، ولكل مستلم تظهر بياناته هو.", "Meta sees these during review. Each recipient sees their own data.")}</p></div><div className="grid-2">{vars.map((v) => <TextField key={v} label={<bdi dir="ltr">{`{{${v}}}`}</bdi>} value={d.examples[v] ?? ""} error={show && !d.examples[v]?.trim() ? L("أضف مثالاً", "Add an example") : null} onChange={(e) => set({ examples: { ...d.examples, [v]: e.target.value } })} />)}</div></section>}
      <section className="stack"><h2>{L("الأزرار", "Buttons")}</h2>
        {d.buttons.map((b, k) => <div key={k} className="row nowrap" style={{ alignItems: "flex-end" }}><div className="grow grid-2"><TextField label={{ QUICK_REPLY: L("رد سريع", "Quick reply"), URL: L("زر رابط", "Link button"), PHONE_NUMBER: L("زر اتصال", "Call button") }[b.type]} value={b.text} maxLength={LIMITS.buttonText} onChange={(e) => btn(k, { text: e.target.value })} />{b.type === "URL" && <TextField type="url" label={L("الرابط", "Link")} value={b.url} placeholder="https://" onChange={(e) => btn(k, { url: e.target.value })} />}{b.type === "PHONE_NUMBER" && <TextField type="tel" label={L("رقم الهاتف", "Phone")} value={b.phone} placeholder="+9665" onChange={(e) => btn(k, { phone: e.target.value.replace(/[^\d+]/g, "") })} />}</div><IconButton label={L("حذف الزر", "Remove button")} onClick={() => set({ buttons: d.buttons.filter((_, j) => j !== k) })}><Trash2 size={18} /></IconButton></div>)}
        {err("buttons") && <span className="small" style={{ color: "var(--bad-ink)" }} role="alert">{err("buttons")}</span>}
        <div className="row">{([["QUICK_REPLY", L("رد سريع", "Quick reply"), LIMITS.quickReplies, { type: "QUICK_REPLY", text: "" }], ["URL", L("رابط", "Link"), LIMITS.urls, { type: "URL", text: "", url: "" }], ["PHONE_NUMBER", L("اتصال", "Call"), LIMITS.phones, { type: "PHONE_NUMBER", text: "", phone: "" }]] as [string, string, number, Btn][]).map(([ty, t, max, b]) => <Button key={ty} small disabled={d.buttons.filter((x) => x.type === ty).length >= max} onClick={() => set({ buttons: [...d.buttons, b] })}><Plus size={16} aria-hidden />{t}</Button>)}</div>
        {d.category === "MARKETING" && !hasStop && <Note tone="warn"><div className="row between"><span>{L("ننصح بزر لإيقاف الرسائل: من لا يجده يلجأ إلى الحظر، والحظر يخفض جودة رقمك.", "We recommend a stop button: people who can't find one block you, which lowers your number's quality.")}</span><Button small disabled={d.buttons.filter((x) => x.type === "QUICK_REPLY").length >= LIMITS.quickReplies} onClick={() => set({ buttons: [...d.buttons, { type: "QUICK_REPLY", text: stop }] })}>{L("إضافته", "Add it")}</Button></div></Note>}</section>
    </div><div className="sticky not-md"><PhonePreview sender={me.tenant.name} d={{ ...d, mediaId: d.headerMediaId, values: d.examples }} /></div></div>
    {ai && <Assistant language={d.language} category={d.category} onClose={() => setAi(false)} onUse={(s, body) => {
      // نضيف أزرار الاقتراح ونُبقي زر الإيقاف آخرها
      const mine = d.buttons.filter((b) => b.type !== "QUICK_REPLY" || b.text === stop), room = LIMITS.quickReplies - mine.filter((b) => b.type === "QUICK_REPLY").length;
      const added: Btn[] = s.buttons.slice(0, room).map((text) => ({ type: "QUICK_REPLY", text }));
      set({ body, title: d.title.trim() || s.title, examples: { ...d.examples, ...s.examples }, buttons: [...added, ...mine] }); setAi(false); requestAnimationFrame(() => area.current?.focus());
    }} />}
    {peek && <Dialog title={L("معاينة", "Preview")} onClose={() => setPeek(false)}><PhonePreview sender={me.tenant.name} d={{ ...d, mediaId: d.headerMediaId, values: d.examples }} /></Dialog>}
    {pick && <Dialog title={L("لأي حساب واتساب؟", "Which WhatsApp account?")} onClose={() => setPick(false)}><div className="stack">{accounts.map((a) => <Button key={a.id} onClick={() => submit(a.id)}>{a.name} <bdi dir="ltr">{a.numbers[0]?.displayPhone}</bdi></Button>)}</div></Dialog>}</>;
}
