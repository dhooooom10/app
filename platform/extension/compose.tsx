import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, ExternalLink, MessageSquareText, Plus, Send, Smartphone, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useEffect, useState, type FormEvent } from "react";
import type { Contact, ExtMe, Preflight, Template } from "../shared/api";
import { templateVars } from "../shared/template";
import { api, ApiError, post, put } from "../src/lib/api";
import { useAccounts, useFields, useGroups, useTemplates } from "../src/lib/data";
import { contactsN, recipients, useI18n } from "../src/lib/i18n";
import { checkText, formatPhone } from "../src/lib/messages";
import { Button, Dialog, Empty, IconButton, LoadError, Note, Segmented, SelectField, Skeleton, TextField, useFail, useToast } from "../src/ui/kit";
import { Bubble } from "../src/ui/preview";
import { mapVars, Variables } from "../src/ui/variables";
import { SITE } from "./main";
import { audienceOf, draft, EMPTY, type Draft } from "./store";

const Out = ({ to, children }: { to: string; children: string }) => <a className="btn btn-primary" href={SITE + to} target="_blank" rel="noreferrer">{children}<ExternalLink size={18} aria-hidden /></a>;

export function Compose({ me, sent }: { me: ExtMe; sent: () => void }) {
  const i = useI18n(), { L } = i, qc = useQueryClient(), fail = useFail(), toast = useToast();
  const acc = useAccounts(), tpls = useTemplates(), groups = useGroups(), fields = useFields().data ?? [];
  const [d, setD] = useState<Draft | null>(null), [pf, setPf] = useState<Preflight | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { draft.get().then(setD); }, []);
  useEffect(() => { if (d) draft.set(d); }, [d]);
  const error = acc.error ?? tpls.error ?? groups.error;
  if (error) return <LoadError error={error} retry={() => { acc.refetch(); tpls.refetch(); groups.refetch(); }} />;
  if (!d || !acc.data || !tpls.data || !groups.data) return <Skeleton h={360} />;
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x!, ...p }));
  const numbers = acc.data.filter((a) => a.status === "connected").flatMap((a) => a.numbers), number = numbers.find((n) => n.id === d.numberId) ?? numbers[0];
  if (!number) return <Empty icon={<Smartphone size={36} />} title={L("اربط رقم واتساب أولاً", "Link a WhatsApp number first")} action={<Out to="/whatsapp">{L("ربط الرقم في رَسِل", "Link it in RASEL")}</Out>}>{L("ترسل الإضافة من رقمك الرسمي عبر Meta. يتم الربط مرة واحدة في المنصة.", "The extension sends from your official number through Meta. Link it once on the platform.")}</Empty>;
  const ok = tpls.data.filter((t) => t.status === "APPROVED" && t.supported && t.accountId === number.accountId), tpl = ok.find((t) => t.id === d.templateId);
  if (!ok.length) return <Empty icon={<MessageSquareText size={36} />} title={L("لا توجد رسالة معتمدة بعد", "No approved message yet")} action={<Out to="/messages">{L("كتابة رسالة في رَسِل", "Write one in RASEL")}</Out>}>{L("تشترط Meta اعتماد نص الرسالة قبل إرسالها. ستظهر هنا فور اعتمادها.", "Meta must approve the text first. It appears here once approved.")}</Empty>;
  const pick = (t: Template) => set({ templateId: t.id, varMap: mapVars(t, fields, t.id === d.templateId ? d.varMap : {}) });
  const aud = audienceOf(d), unset = tpl && templateVars(tpl).find((v) => { const s = d.varMap[v]; return !s || (s.type === "text" && !s.value.trim()); });
  const miss = !tpl ? L("اختر رسالة", "Choose a message") : aud.type === "none" ? L("اختر المستلمين", "Choose recipients") : unset ? L(`حدّد قيمة ${unset}`, `Set a value for ${unset}`) : "";
  // الحملة أُطلقت فعلاً من محاولة سابقة انقطع ردها: لا ننشئ أخرى كي لا تصل الرسالة مرتين
  const already = async () => { await draft.clear(); setD({ ...EMPTY, numberId: d.numberId }); setPf(null); qc.invalidateQueries({ queryKey: ["campaigns"] }); toast("good", L("هذه الحملة أُرسلت من قبل. تجدها في قائمة الحملات.", "This campaign was already sent. Find it in your campaigns.")); sent(); };
  const gone = (e: unknown) => e instanceof ApiError && e.code === "campaign_state";
  const review = async () => {
    setBusy(true);
    try {
      const json = { name: `${tpl!.title} · ${i.date(Date.now())}`.slice(0, 120), description: "", numberId: number.id, templateId: tpl!.id, headerMediaId: null, audience: aud, varMap: d.varMap, isTest: false, rate: 25, timezone: me.timezone, scheduledAt: null };
      let cid = d.cid;
      if (cid) await put(`/campaigns/${cid}`, json).catch((e) => { if (e instanceof ApiError && e.status === 404) cid = null; else throw e; });
      if (!cid) { cid = (await post<{ id: string }>("/campaigns", json)).id; const next = { ...d, cid }; await draft.set(next); setD(next); }
      setPf(await post<Preflight>(`/campaigns/${cid}/preflight`));
    } catch (e) { if (gone(e)) await already(); else fail(e); } finally { setBusy(false); }
  };
  const launch = async () => {
    setBusy(true);
    try { await post(`/campaigns/${d.cid}/launch`); await draft.clear(); setD({ ...EMPTY, numberId: d.numberId }); setPf(null); qc.invalidateQueries({ queryKey: ["campaigns"] }); toast("good", L("بدأ الإرسال", "Sending started")); sent(); }
    catch (e) { if (gone(e)) await already(); else { fail(e); if (e instanceof ApiError && e.code === "preflight_failed" && e.detail) setPf(e.detail); } } finally { setBusy(false); }
  };
  const can = me.role !== "viewer" && me.status === "active";
  return <div className="stack ext-compose"><h1>{L("إرسال رسالة", "Send a message")}</h1>
    {!can ? <Note tone="warn">{me.status !== "active" ? L("هذا الحساب موقوف، ولا يمكن الإرسال منه.", "This account is suspended and can't send.") : L("دورك «مشاهد» لا يسمح بالإرسال. اطلب تغييره من مدير الحساب.", "Your viewer role can't send. Ask the account admin to change it.")}</Note> : !me.emailVerified && <Note tone="warn">{L("أكّد بريدك في رَسِل قبل الإرسال.", "Confirm your email in RASEL before sending.")}</Note>}
    {numbers.length > 1 && <SelectField label={L("من رقم", "From")} value={number.id} onChange={(e) => set({ numberId: e.target.value })}>{numbers.map((n) => <option key={n.id} value={n.id}>{n.label || n.displayPhone}</option>)}</SelectField>}
    <section className="stack tight"><span className="label">{L("الرسالة", "Message")}</span><div className="picks" role="group" aria-label={L("الرسائل المعتمدة", "Approved messages")}>{ok.map((t) => <button type="button" key={t.id} className="msg-card" aria-pressed={t.id === d.templateId} onClick={() => pick(t)}><strong className="trunc"><bdi>{t.title}</bdi></strong><p dir="auto">{t.body}</p></button>)}</div></section>
    <section className="stack tight"><div className="row between"><span className="label">{L("إلى", "To")}</span><Segmented label={L("نوع المستلمين", "Recipient type")} value={d.to} onChange={(to) => set({ to })} options={[{ value: "group", label: L("مجموعة", "Group") }, { value: "people", label: L("أشخاص", "People") }]} /></div>
      {d.to === "people" ? <People d={d} set={set} /> : groups.data.length ? <select className="select" aria-label={L("المجموعة", "Group")} value={d.groupId} onChange={(e) => set({ groupId: e.target.value })}><option value="">{L("اختر المجموعة", "Choose a group")}</option>{groups.data.map((g) => <option key={g.id} value={g.id}>{`${g.name} (${contactsN(i, g.count)})`}</option>)}</select> : <p className="small muted">{L("لا توجد مجموعات. استورد ملفك من المنصة، أو اختر «أشخاص».", "No groups yet. Import a file on the platform, or choose People.")}</p>}</section>
    {tpl && <><Variables tpl={tpl} map={d.varMap} set={(varMap) => set({ varMap })} fields={fields} />
      <div className="ext-wall"><Bubble d={{ ...tpl, mediaId: null, values: Object.fromEntries(templateVars(tpl).map((v) => { const s = d.varMap[v]; return [v, s?.type === "text" ? s.value : s?.fallback ?? ""]; })) }} /></div></>}
    <div className="ext-go"><Button kind="primary" className="btn-lg" busy={busy && !pf} disabled={!can || !!miss} onClick={review}>{miss || L("فحص قبل الإرسال", "Check before sending")}</Button></div>
    {pf && <Dialog title={pf.canLaunch ? L("جاهزة للإرسال", "Ready to send") : L("لا يمكن الإرسال بعد", "Can't send yet")} onClose={() => !busy && setPf(null)}>
      <ul className="checks">{[...pf.checks].sort((a, b) => RANK[a.level] - RANK[b.level]).map((c, k) => { const t = checkText(i, c), I = ICON[c.level]; return <motion.li key={c.code + k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(k, 7) * 0.04 }}><I size={20} className={c.level} aria-hidden /><div>{t.title}{t.help && c.level !== "ok" && <div className="small muted">{t.help}</div>}</div></motion.li>; })}</ul>
      <div className="dlg-foot"><Button disabled={busy} onClick={() => setPf(null)}>{L("تعديل", "Edit")}</Button>{pf.canLaunch && <Button kind="primary" busy={busy} onClick={launch}><Send size={18} className="flip" aria-hidden />{L(`إرسال إلى ${recipients(i, pf.eligible)}`, `Send to ${recipients(i, pf.eligible)}`)}</Button>}</div></Dialog>}</div>;
}
const RANK = { block: 0, warn: 1, ok: 2 }, ICON = { ok: CircleCheck, warn: TriangleAlert, block: CircleAlert };

function People({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const i = useI18n(), { L } = i, qc = useQueryClient(), fail = useFail(), [q, setQ] = useState(""), [add, setAdd] = useState(false), [busy, setBusy] = useState(false), s = useDeferredValue(q.trim());
  const found = useQuery<{ items: Contact[] }>({ queryKey: ["find", s], queryFn: () => api(`/contacts?size=5&q=${encodeURIComponent(s)}`), enabled: s.length > 1 });
  const put1 = (c: Pick<Contact, "id" | "name" | "phone">) => { if (!d.people.some((p) => p.id === c.id)) set({ people: [...d.people, { id: c.id, name: c.name, phone: c.phone }].slice(-50) }); setQ(""); setAdd(false); };
  const why = (c: Contact) => c.suppressed ? L("في قائمة المنع", "Blocked") : c.consent !== "granted" ? L("بلا موافقة", "No consent") : "";
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; setBusy(true);
    try {
      await post("/contacts", { phone: v.phone, name: v.name, consent: { source: v.source, at: Date.now() } });
      // الخادم يوحّد صيغة الرقم، فنقرأ الجهة كما حُفظت
      const { items } = await api<{ items: Contact[] }>("/contacts?size=5&q=" + encodeURIComponent(v.phone!.replace(/\D/g, "").slice(-8)));
      const c = items[0]; qc.invalidateQueries({ queryKey: ["find"] });
      if (c && !why(c)) put1(c); else fail(new ApiError("not_reachable", 409));
    } catch (x) { fail(x); } finally { setBusy(false); }
  };
  return <div className="stack tight">
    <ul className="chips"><AnimatePresence initial={false}>{d.people.map((p) => <motion.li layout key={p.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}><bdi className="trunc">{p.name || formatPhone(p.phone)}</bdi><IconButton label={L(`إزالة ${p.name || p.phone}`, `Remove ${p.name || p.phone}`)} onClick={() => set({ people: d.people.filter((x) => x.id !== p.id) })}><X size={16} /></IconButton></motion.li>)}</AnimatePresence></ul>
    {add ? <form className="stack ext-card" onSubmit={save}><TextField name="phone" type="tel" required label={L("رقم الجوال", "Mobile number")} defaultValue={/\d{5}/.test(q) ? q : ""} placeholder="05xxxxxxxx" /><TextField name="name" label={L("الاسم", "Name")} defaultValue={/\d{5}/.test(q) ? "" : q} /><TextField name="source" required minLength={3} label={L("كيف وافق على استلام رسائلك؟", "How did they agree to hear from you?")} placeholder={L("مثل: طلب مني مباشرة", "e.g. asked me directly")} hint={L("نحفظها مع الرقم. لا ترسل لمن لم يوافق.", "Saved with the number. Don't message people who haven't agreed.")} /><div className="row"><Button type="submit" kind="primary" small busy={busy}>{L("حفظ وإضافة", "Save and add")}</Button><Button small onClick={() => setAdd(false)}>{L("إلغاء", "Cancel")}</Button></div></form>
      : <><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={L("بحث في جهات الاتصال", "Search contacts")} placeholder={L("ابحث باسم أو رقم", "Search by name or number")} />
        {s.length > 1 && found.data && <ul className="found">{found.data.items.map((c) => <li key={c.id}><button type="button" disabled={!!why(c)} onClick={() => put1(c)}><bdi className="trunc grow">{c.name || "—"}</bdi><span className="small muted num" dir="ltr">{why(c) || formatPhone(c.phone)}</span></button></li>)}{!found.data.items.length && <li className="small muted">{L("لا توجد جهة بهذا البحث.", "No contact matches.")}</li>}</ul>}
        <div><Button small kind="quiet" onClick={() => setAdd(true)}><Plus size={16} aria-hidden />{L("رقم جديد", "New number")}</Button></div></>}</div>;
}
