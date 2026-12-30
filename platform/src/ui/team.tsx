import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Role } from "../../shared/api";
import { api, del, post } from "../lib/api";
import { useMe } from "../lib/data";
import { useI18n, type I18n } from "../lib/i18n";
import { Button, Confirm, IconButton, LoadError, Note, SelectField, Skeleton, TextField, useFail, useToast } from "./kit";

export const roleText = (i: I18n, r: Role) => i.L(...({ owner: ["مالك الحساب", "Owner"], admin: ["مدير", "Admin"], operator: ["مشغّل حملات", "Campaign operator"], viewer: ["مشاهد", "Viewer"] } as Record<Role, [string, string]>)[r]);
interface Data { members: { id: string; name: string; email: string; role: Role }[]; invites: { id: string; email: string; role: Role; expiresAt: number }[]; max: number }
export function Team() {
  const i = useI18n(), { L } = i, me = useMe().data!, qc = useQueryClient(), fail = useFail(), toast = useToast(), [busy, setBusy] = useState(false), [rm, setRm] = useState<Data["members"][number] | null>(null);
  const q = useQuery<Data>({ queryKey: ["team"], queryFn: () => api("/team") }), d = q.data, owner = me.role === "owner";
  const act = async (f: () => Promise<unknown>, msg: string) => { setBusy(true); try { await f(); toast("good", msg); await qc.invalidateQueries({ queryKey: ["team"] }); return true; } catch (e) { fail(e); return false; } finally { setBusy(false); } };
  const roles = (["admin", "operator", "viewer"] as Role[]).filter((r) => owner || r !== "admin"), opts = roles.map((r) => <option key={r} value={r}>{roleText(i, r)}</option>);
  const can = (r: Role) => r !== "owner" && (owner || r !== "admin");
  if (q.error) return <LoadError error={q.error} retry={() => q.refetch()} />;
  if (!d) return <Skeleton />;
  const full = d.members.length + d.invites.length >= d.max;
  return <section className="stack"><div className="row between"><h2>{L("الفريق", "Team")}</h2><span className="muted small num">{L(`${i.n(d.members.length + d.invites.length)} من ${i.n(d.max)}`, `${i.n(d.members.length + d.invites.length)} of ${i.n(d.max)}`)}</span></div>
    <ul className="lines">{d.members.map((m) => <li key={m.id}><div className="grow"><span dir="auto">{m.name}</span><div className="small muted trunc"><bdi>{m.email}</bdi></div></div>
      {can(m.role) && m.id !== me.user.id ? <><select className="select slim" aria-label={L(`دور ${m.name}`, `${m.name}'s role`)} value={m.role} disabled={busy} onChange={(e) => act(() => api(`/team/${m.id}`, { method: "PATCH", json: { role: e.target.value } }), L("تم تغيير الدور", "Role changed"))}>{opts}</select><IconButton label={L(`إزالة ${m.name}`, `Remove ${m.name}`)} onClick={() => setRm(m)}><Trash2 size={18} /></IconButton></> : <span className="small muted">{roleText(i, m.role)}</span>}</li>)}
      {d.invites.map((v) => <li key={v.id}><div className="grow"><span className="trunc" style={{ display: "block" }}><bdi>{v.email}</bdi></span><div className="small muted">{L(`دعوة معلّقة، ${roleText(i, v.role)}`, `Invited, ${roleText(i, v.role)}`)}</div></div>{can(v.role) && <Button small kind="quiet" disabled={busy} onClick={() => act(() => del(`/team/invites/${v.id}`), L("أُلغيت الدعوة", "Invitation cancelled"))}>{L("إلغاء الدعوة", "Cancel")}</Button>}</li>)}</ul>
    {full ? <Note>{L("اكتمل عدد المستخدمين في باقتك. ", "Your plan's seats are full. ")}<Link to="/billing">{L("اختر باقة أكبر لإضافة زميل", "Choose a larger plan to add someone")}</Link></Note> : <form className="invite" onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget; if (await act(() => post("/team/invites", Object.fromEntries(new FormData(f))), L("أرسلنا الدعوة", "Invitation sent"))) f.reset(); }}><TextField name="email" type="email" required label={L("دعوة زميل بالبريد", "Invite by email")} /><SelectField name="role" label={L("الدور", "Role")} defaultValue="operator">{opts}</SelectField><Button type="submit" busy={busy}>{L("إرسال الدعوة", "Send invitation")}</Button></form>}
    <p className="small muted">{L("المدير يدير الاشتراك والفريق وواتساب، والمشغّل ينشئ الحملات ويرسلها، والمشاهد يطلع على النتائج فقط.", "Admins manage billing, team and WhatsApp. Operators create and send campaigns. Viewers only see results.")}</p>
    {rm && <Confirm bad busy={busy} title={L(`إزالة ${rm.name}؟`, `Remove ${rm.name}?`)} action={L("إزالة", "Remove")} onClose={() => setRm(null)} onConfirm={async () => { if (await act(() => del(`/team/${rm.id}`), L("تمت الإزالة", "Removed"))) setRm(null); }}><p>{L("يُنهى دخوله فوراً ويُحذف حسابه من المنصة. تبقى الحملات والرسائل التي أنشأها.", "Their access ends now and their account is deleted. Campaigns and messages they created remain.")}</p></Confirm>}
  </section>;
}
