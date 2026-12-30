import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, ContactRound, Download, Pencil, Plus, Search, Trash2, Upload, UserPlus, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Contact } from "../../shared/api";
import { api, del, post, put } from "../lib/api";
import { can, useGroups, useMe, xlsx } from "../lib/data";
import { contactsN, useI18n } from "../lib/i18n";
import { formatPhone } from "../lib/messages";
import { Badge, Button, Confirm, Dialog, Empty, Field, IconButton, LoadError, PageHead, Pager, Segmented, SelectField, Skeleton, TextField, useFail, useToast } from "../ui/kit";

type Tab = "all" | "groups" | "blocked";
export function Contacts() {
  const { L } = useI18n(), [q, setQ] = useSearchParams(), tab = (q.get("tab") ?? "all") as Tab, op = can(useMe().data, "operator");
  const [add, setAdd] = useState(false);
  return <><PageHead title={L("جهات الاتصال", "Contacts")}>{op && <><Button onClick={() => setAdd(true)}><UserPlus size={18} aria-hidden />{L("إضافة جهة", "Add contact")}</Button><Link className="btn btn-primary" to="/contacts/import"><Upload size={18} aria-hidden />{L("استيراد ملف", "Import file")}</Link></>}</PageHead>
    <div><Segmented label={L("العرض", "View")} value={tab} onChange={(t) => setQ(t === "all" ? {} : { tab: t })} options={[{ value: "all", label: L("الكل", "All") }, { value: "groups", label: L("المجموعات", "Groups") }, { value: "blocked", label: L("قائمة المنع", "Block list") }]} /></div>
    {tab === "groups" ? <GroupsTab op={op} /> : tab === "blocked" ? <Blocked op={op} /> : <List op={op} />}{add && <ContactDialog onClose={() => setAdd(false)} />}</>;
}

export const Consent = ({ c }: { c: Pick<Contact, "consent" | "suppressed"> }) => { const { L } = useI18n(); return c.suppressed ? <Badge tone="bad">{L("ممنوع", "Blocked")}</Badge> : c.consent === "granted" ? <Badge tone="good">{L("موافق", "Consented")}</Badge> : c.consent === "revoked" ? <Badge tone="bad">{L("سحب موافقته", "Withdrawn")}</Badge> : <Badge tone="warn">{L("دون موافقة", "No consent")}</Badge>; };

function List({ op }: { op: boolean }) {
  const i = useI18n(), { L } = i, [sp, setSp] = useSearchParams(), qc = useQueryClient(), fail = useFail(), toast = useToast(), go = useNavigate();
  const [text, setText] = useState(sp.get("q") ?? ""), [page, setPage] = useState(1), [sel, setSel] = useState<Set<string>>(new Set()), [edit, setEdit] = useState<Contact | null>(null), [rm, setRm] = useState(false), [busy, setBusy] = useState(false);
  const groups = useGroups(), group = sp.get("group") ?? "", consent = sp.get("consent") ?? "", term = sp.get("q") ?? "";
  const patch = (k: string, v: string) => { setPage(1); setSel(new Set()); setSp((p) => { v ? p.set(k, v) : p.delete(k); return p; }, { replace: true }); };
  useEffect(() => { const t = setTimeout(() => text !== term && patch("q", text), 300); return () => clearTimeout(t); }, [text]);
  const qs = new URLSearchParams({ ...(term && { q: term }), ...(group && { group }), ...(consent && { consent }) });
  const list = useQuery<{ total: number; items: Contact[] }>({ queryKey: ["contacts", qs.toString(), page], queryFn: () => api(`/contacts?${qs}&page=${page}`), placeholderData: keepPreviousData });
  const items = list.data?.items ?? [], all = items.length > 0 && items.every((c) => sel.has(c.id));
  const act = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); try { await f(); toast("good", ok); setSel(new Set()); } catch (e) { fail(e); } finally { setBusy(false); setRm(false); for (const k of ["contacts", "groups"]) qc.invalidateQueries({ queryKey: [k] }); } };
  const exportAll = async () => { setBusy(true); try {
    const rows: Contact[] = []; for (let p = 1; ; p++) { const r = await api(`/contacts?${qs}&size=1000&page=${p}`); rows.push(...r.items); if (rows.length >= r.total || !r.items.length) break; }
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r.fields)))];
    await xlsx(L("جهات الاتصال", "Contacts"), [L("الجوال", "Phone"), L("الاسم", "Name"), L("الجهة", "Organization"), L("البريد", "Email"), L("الموافقة", "Consent"), L("مصدر الموافقة", "Consent source"), L("تاريخ الموافقة", "Consent date"), ...keys], rows.map((r) => ["+" + r.phone, r.name, r.org, r.email, r.consent, r.consentSource ?? "", r.consentAt ? new Date(r.consentAt).toISOString().slice(0, 10) : "", ...keys.map((k) => r.fields[k] ?? "")]));
  } catch (e) { fail(e); } finally { setBusy(false); } };
  const campaign = () => act(async () => { const { id } = await post("/campaigns", { name: L("حملة لجهات محددة", "Campaign for selected contacts"), description: "", numberId: null, templateId: null, headerMediaId: null, audience: { type: "contacts", ids: [...sel] }, varMap: {}, isTest: false, rate: 15, timezone: "Asia/Riyadh", scheduledAt: null }); go(`/campaigns/${id}/edit`); }, L("أنشأنا مسودة حملة", "Draft campaign created"));
  const filtered = !!(term || group || consent);
  return <div className="stack">
    <div className="row"><div className="grow" style={{ position: "relative", minWidth: 220 }}><Search size={18} aria-hidden style={{ position: "absolute", insetInlineStart: 12, top: 13, color: "var(--ink-3)" }} /><input className="input" style={{ paddingInlineStart: 40 }} type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={L("ابحث بالاسم أو الرقم أو الجهة", "Search by name, number or organization")} aria-label={L("بحث", "Search")} /></div>
      <select className="select" style={{ width: "auto" }} value={group} onChange={(e) => patch("group", e.target.value)} aria-label={L("المجموعة", "Group")}><option value="">{L("كل المجموعات", "All groups")}</option>{groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      <select className="select" style={{ width: "auto" }} value={consent} onChange={(e) => patch("consent", e.target.value)} aria-label={L("الموافقة", "Consent")}><option value="">{L("كل حالات الموافقة", "Any consent")}</option><option value="granted">{L("موافق", "Consented")}</option><option value="none">{L("دون موافقة", "No consent")}</option><option value="revoked">{L("سحب موافقته", "Withdrawn")}</option></select>
      {!!list.data?.total && <Button busy={busy} onClick={exportAll}><Download size={18} aria-hidden />{L("تصدير", "Export")}</Button>}</div>
    {sel.size > 0 && op && <div className="note" style={{ alignItems: "center" }}><strong className="grow">{L(`حددت ${contactsN(i, sel.size)}`, `${contactsN(i, sel.size)} selected`)}</strong><div className="row"><Button small kind="primary" onClick={campaign}>{L("حملة للمحددين", "Campaign for selected")}</Button>
      <select className="select" style={{ width: "auto", minHeight: 36, paddingBlock: 0 }} value="" aria-label={L("إضافة إلى مجموعة", "Add to group")} onChange={(e) => act(() => post("/contacts/group", { ids: [...sel], groupId: e.target.value, action: "add" }), L("أضيفوا إلى المجموعة", "Added to group"))}><option value="">{L("إضافة إلى مجموعة", "Add to group")}</option>{groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      {group && <Button small onClick={() => act(() => post("/contacts/group", { ids: [...sel], groupId: group, action: "remove" }), L("أزيلوا من المجموعة", "Removed from group"))}>{L("إزالة من المجموعة", "Remove from group")}</Button>}<Button small kind="bad" onClick={() => setRm(true)}>{L("حذف", "Delete")}</Button></div></div>}
    {list.error ? <LoadError error={list.error} retry={() => list.refetch()} /> : !list.data ? <Skeleton h={320} /> : !items.length ? <Empty icon={<ContactRound size={40} />} title={filtered ? L("لا نتائج مطابقة", "No matches") : L("لا توجد جهات اتصال بعد", "No contacts yet")} action={!filtered && op && <Link className="btn btn-primary" to="/contacts/import">{L("استيراد ملف Excel", "Import an Excel file")}</Link>}>{filtered ? L("جرّب كلمة أخرى أو أزل أحد المرشحات.", "Try another word or remove a filter.") : L("ارفع ملف Excel أو CSV، ونتولى فحص الأرقام وإزالة المكرر.", "Upload an Excel or CSV file. We check the numbers and remove duplicates.")}</Empty> :
      <div className="table-wrap"><table className="cards-sm"><thead><tr>{op && <th style={{ width: 48 }}><input type="checkbox" checked={all} aria-label={L("تحديد الصفحة", "Select page")} onChange={() => setSel((s) => { const n = new Set(s); items.forEach((c) => (all ? n.delete(c.id) : n.add(c.id))); return n; })} /></th>}<th>{L("الاسم", "Name")}</th><th>{L("الجوال", "Phone")}</th><th>{L("الجهة", "Organization")}</th><th>{L("الموافقة", "Consent")}</th><th /></tr></thead>
        <tbody>{items.map((c) => <tr key={c.id}>{op && <td className="hide-sm"><input type="checkbox" checked={sel.has(c.id)} aria-label={L(`تحديد ${c.name || c.phone}`, `Select ${c.name || c.phone}`)} onChange={() => setSel((s) => { const n = new Set(s); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n; })} /></td>}<td style={{ fontWeight: 500 }}><bdi>{c.name || L("بلا اسم", "No name")}</bdi></td><td><bdi dir="ltr" className="num">{formatPhone(c.phone)}</bdi></td><td className="hide-sm"><bdi>{c.org || "—"}</bdi></td><td title={c.consentSource ?? undefined}><Consent c={c} /></td><td className="end">{op && <IconButton label={L("تعديل", "Edit")} onClick={() => setEdit(c)}><Pencil size={18} /></IconButton>}</td></tr>)}</tbody></table></div>}
    <Pager page={page} size={50} total={list.data?.total ?? 0} onPage={setPage} />
    {edit && <ContactDialog contact={edit} onClose={() => setEdit(null)} />}
    {rm && <Confirm bad busy={busy} title={L("حذف جهات الاتصال؟", "Delete contacts?")} action={L("حذف نهائي", "Delete permanently")} onClose={() => setRm(false)} onConfirm={() => act(() => post("/contacts/delete", { ids: [...sel] }), L("تم الحذف", "Deleted"))}>{L(`ستُحذف بيانات ${contactsN(i, sel.size)} من القوائم ومن سجلات الحملات. لا يمكن التراجع عن الحذف. من طلب إيقاف الرسائل يبقى ممنوعاً.`, `Data for ${contactsN(i, sel.size)} will be removed from lists and campaign records. This can't be undone. Opt-outs stay blocked.`)}</Confirm>}
  </div>;
}

const today = () => new Date().toISOString().slice(0, 10);
export function ConsentFields({ on, setOn, source, date, label }: { on: boolean; setOn: (v: boolean) => void; source?: string; date?: string; label: string }) {
  const { L } = useI18n();
  return <div className="stack"><label className="check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /><span>{label}</span></label>
    {on && <div className="grid-2"><TextField name="consentSource" required minLength={3} defaultValue={source} label={L("مصدر الموافقة", "Consent source")} placeholder={L("مثل: نموذج التسجيل في الموقع", "e.g. website sign-up form")} /><TextField name="consentDate" type="date" required max={today()} defaultValue={date ?? today()} label={L("تاريخ الموافقة", "Consent date")} /></div>}</div>;
}
export const readConsent = (f: FormData) => f.get("consentSource") ? { source: String(f.get("consentSource")), at: Math.min(Date.now(), Date.parse(String(f.get("consentDate")) + "T09:00:00Z")) } : null;

function ContactDialog({ contact: c, onClose }: { contact?: Contact; onClose: () => void }) {
  const { L } = useI18n(), qc = useQueryClient(), fail = useFail(), toast = useToast(), groups = useGroups(), [busy, setBusy] = useState(false), [consent, setConsent] = useState(c?.consent === "granted");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? "");
    const base = { name: s("name"), org: s("org"), email: s("email"), fields: Object.fromEntries(Object.keys(c?.fields ?? {}).map((k) => [k, s("f:" + k)])), consent: readConsent(f) };
    setBusy(true);
    try { if (c) await put(`/contacts/${c.id}`, { ...base, groupIds: f.getAll("groups") }); else await post("/contacts", { ...base, phone: s("phone"), groupId: s("group") || null }); toast("good", L("تم الحفظ", "Saved")); for (const k of ["contacts", "groups", "dashboard"]) qc.invalidateQueries({ queryKey: [k] }); onClose(); }
    catch (x) { fail(x); } finally { setBusy(false); }
  };
  return <Dialog title={c ? L("تعديل جهة الاتصال", "Edit contact") : L("إضافة جهة اتصال", "Add contact")} onClose={onClose}><form className="stack" onSubmit={submit}>
    {c ? <p><bdi dir="ltr" className="num">{formatPhone(c.phone)}</bdi></p> : <TextField name="phone" type="tel" required label={L("رقم الجوال", "Phone number")} placeholder="05xxxxxxxx" />}
    <TextField name="name" label={L("الاسم", "Name")} defaultValue={c?.name} /><div className="grid-2"><TextField name="org" label={L("الجهة", "Organization")} defaultValue={c?.org} /><TextField name="email" type="email" label={L("البريد الإلكتروني", "Email")} defaultValue={c?.email} /></div>
    {c && Object.entries(c.fields).length > 0 && <div className="grid-2">{Object.entries(c.fields).map(([k, v]) => <TextField key={k} name={"f:" + k} label={<bdi>{k}</bdi>} defaultValue={v} />)}</div>}
    {c ? !!groups.data?.length && <fieldset className="stack tight"><legend className="label">{L("المجموعات", "Groups")}</legend><div className="row">{groups.data.map((g) => <label key={g.id} className="check"><input type="checkbox" name="groups" value={g.id} defaultChecked={c.groupIds.includes(g.id)} /><span>{g.name}</span></label>)}</div></fieldset> :
      <SelectField name="group" label={L("المجموعة", "Group")}><option value="">{L("دون مجموعة", "No group")}</option>{groups.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</SelectField>}
    <ConsentFields on={consent} setOn={setConsent} source={c?.consentSource ?? undefined} date={c?.consentAt ? new Date(c.consentAt).toISOString().slice(0, 10) : undefined} label={L("وافق على استلام رسائلنا عبر واتساب", "Agreed to receive our WhatsApp messages")} />
    <div className="dlg-foot"><Button onClick={onClose}>{L("إلغاء", "Cancel")}</Button><Button type="submit" kind="primary" busy={busy}>{L("حفظ", "Save")}</Button></div></form></Dialog>;
}

function GroupsTab({ op }: { op: boolean }) {
  const i = useI18n(), { L } = i, g = useGroups(), qc = useQueryClient(), fail = useFail(), [dlg, setDlg] = useState<{ id?: string; name: string } | null>(null), [rm, setRm] = useState<{ id: string; name: string } | null>(null);
  const done = (p: Promise<unknown>) => p.then(() => { setDlg(null); setRm(null); }, fail).finally(() => qc.invalidateQueries({ queryKey: ["groups"] }));
  const create = op && <Button onClick={() => setDlg({ name: "" })}><Plus size={18} aria-hidden />{L("مجموعة جديدة", "New group")}</Button>;
  return <div className="stack">{!g.data ? <Skeleton /> : !g.data.length ? <Empty icon={<Users size={40} />} title={L("لا توجد مجموعات", "No groups yet")} action={create}>{L("قسّم جهاتك إلى عملاء أو موظفين أو مستفيدين لتختارهم بسرعة. وكل ملف تستورده يصير مجموعة.", "Split contacts into customers, staff or members to pick them quickly. Each imported file becomes a group.")}</Empty> : <><div>{create}</div><div className="table-wrap"><table><tbody>{g.data.map((x) => <tr key={x.id}><td><Link className="cell-link" to={`/contacts?group=${x.id}`}>{x.name}</Link><div className="small muted">{contactsN(i, x.count)}</div></td><td className="end">{op && <div className="row nowrap" style={{ justifyContent: "flex-end" }}><IconButton label={L("إعادة تسمية", "Rename")} onClick={() => setDlg(x)}><Pencil size={18} /></IconButton><IconButton label={L("حذف المجموعة", "Delete group")} onClick={() => setRm(x)}><Trash2 size={18} /></IconButton></div>}</td></tr>)}</tbody></table></div></>}
    {dlg && <Dialog title={dlg.id ? L("إعادة تسمية المجموعة", "Rename group") : L("مجموعة جديدة", "New group")} onClose={() => setDlg(null)}><form className="stack" onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get("name")); done(dlg.id ? api(`/groups/${dlg.id}`, { method: "PATCH", json: { name } }) : post("/groups", { name })); }}><TextField name="name" required label={L("اسم المجموعة", "Group name")} defaultValue={dlg.name} placeholder={L("مثل: المستفيدون", "e.g. Members")} /><div className="dlg-foot"><Button type="submit" kind="primary">{L("حفظ", "Save")}</Button></div></form></Dialog>}
    {rm && <Confirm bad title={L(`حذف مجموعة «${rm.name}»؟`, `Delete “${rm.name}”?`)} action={L("حذف المجموعة", "Delete group")} onClose={() => setRm(null)} onConfirm={() => done(del(`/groups/${rm.id}`))}>{L("تُحذف المجموعة فقط، وتبقى جهات الاتصال.", "Only the group is deleted. Its contacts stay.")}</Confirm>}</div>;
}

function Blocked({ op }: { op: boolean }) {
  const i = useI18n(), { L } = i, qc = useQueryClient(), fail = useFail(), [add, setAdd] = useState(false);
  const q = useQuery<{ phone: string; reason: string; createdAt: number; name: string | null }[]>({ queryKey: ["suppressions"], queryFn: () => api("/suppressions") });
  const reason: Record<string, string> = { revoked: L("ألغيت موافقته", "Consent withdrawn"), opt_out: L("طلب الإيقاف برسالة", "Opted out by reply"), meta_opt_out: L("أوقف الرسائل من واتساب", "Stopped in WhatsApp"), blocked: L("حظر الرقم", "Blocked the number"), manual: L("أضفته أنت", "Added by you") };
  const done = (p: Promise<unknown>) => p.then(() => setAdd(false), fail).finally(() => { for (const k of ["suppressions", "contacts"]) qc.invalidateQueries({ queryKey: [k] }); });
  const btn = op && <Button onClick={() => setAdd(true)}><Plus size={18} aria-hidden />{L("إضافة رقم", "Add number")}</Button>;
  return <div className="stack">{!q.data ? <Skeleton /> : !q.data.length ? <Empty icon={<Ban size={40} />} title={L("القائمة فارغة", "The list is empty")} action={btn}>{L("من يرد بكلمة «إيقاف» أو يضغط زر إيقاف الرسائل يُضاف هنا تلقائياً ولا تصله أي حملة.", "Anyone who replies “stop” or taps the stop button is added automatically and gets no campaigns.")}</Empty> : <><div>{btn}</div><div className="table-wrap"><table className="cards-sm"><thead><tr><th>{L("الجوال", "Phone")}</th><th>{L("السبب", "Reason")}</th><th>{L("التاريخ", "Date")}</th><th /></tr></thead><tbody>{q.data.map((s) => <tr key={s.phone}><td><bdi dir="ltr" className="num">{formatPhone(s.phone)}</bdi>{s.name && <div className="small muted">{s.name}</div>}</td><td>{reason[s.reason] ?? s.reason}</td><td className="muted">{i.date(s.createdAt, { dateStyle: "medium" })}</td><td className="end">{op && ["manual", "revoked"].includes(s.reason) && <Button small kind="quiet" onClick={() => done(del(`/suppressions/${s.phone}`))}>{L("رفع المنع", "Unblock")}</Button>}</td></tr>)}</tbody></table></div></>}
    {add && <Dialog title={L("منع رقم من الإرسال", "Block a number")} onClose={() => setAdd(false)}><form className="stack" onSubmit={(e) => { e.preventDefault(); done(post("/suppressions", { phone: new FormData(e.currentTarget).get("phone") })); }}><Field label={L("رقم الجوال", "Phone number")}>{(a) => <input {...a} className="input" name="phone" type="tel" dir="ltr" required placeholder="05xxxxxxxx" />}</Field><div className="dlg-foot"><Button type="submit" kind="primary">{L("منع الرقم", "Block number")}</Button></div></form></Dialog>}</div>;
}
