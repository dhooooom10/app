import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import type { NumberUsage, WaAccount, WaNumber } from "../../shared/api";
import { api, del, post } from "../lib/api";
import { can, useAccounts, useMe, useNumberUsage } from "../lib/data";
import { useI18n } from "../lib/i18n";
import { loadSdk, openSignup, type WaConfig } from "../lib/signup";
import { Badge, Button, Confirm, Dialog, Empty, IconButton, LoadError, Note, PageHead, Skeleton, TextField, useFail, useToast } from "../ui/kit";

export function NumberState({ account, number }: { account: WaAccount; number: WaNumber }) {
  const { L } = useI18n();
  if (account.status === "needs_reauth") return <Badge tone="bad">{L("يحتاج إعادة ربط", "Reconnect needed")}</Badge>;
  if (account.status === "restricted") return <Badge tone="bad">{L("مقيّد من Meta", "Restricted by Meta")}</Badge>;
  if (account.status !== "connected") return <Badge>{L("مفصول", "Disconnected")}</Badge>;
  if (number.status && number.status !== "CONNECTED") return <Badge tone="warn">{L("غير مفعّل", "Not active")}</Badge>;
  if (number.quality === "RED") return <Badge tone="bad">{L("جودة منخفضة", "Low quality")}</Badge>;
  return <Badge tone="good">{L("جاهز للإرسال", "Ready to send")}</Badge>;
}

function Capacity({ u, tier }: { u?: NumberUsage; tier: string }) {
  const i = useI18n(), { L } = i;
  if (!u) return null;
  return <div className="stack tight"><div className="row between small"><span>{L("المستلمون خلال 24 ساعة", "Recipients in 24 hours")}</span><span className="num muted">{u.limit === null ? L(`${i.n(u.used)}، والحد: ${tier}`, `${i.n(u.used)}, limit: ${tier}`) : L(`${i.n(u.used)} من ${i.n(u.limit)}`, `${i.n(u.used)} of ${i.n(u.limit)}`)}</span></div>{u.limit !== null && <div className="meter" role="img" aria-label={i.pct(u.used, u.limit)}><span style={{ width: `${Math.min(100, (u.used / u.limit) * 100)}%` }} /></div>}
    {(u.sharedWith > 0 || u.busy) && <span className="small muted">{u.busy && L(`يرسل الآن: ${u.busy}. `, `Sending now: ${u.busy}. `)}{u.sharedWith > 0 && L("تحسب Meta هذا الحد لكل أرقام نشاطك معاً.", "Meta counts this limit across all your business's numbers.")}</span>}</div>;
}

export function WhatsApp() {
  const i = useI18n(), { L } = i, qc = useQueryClient(), fail = useFail(), toast = useToast(), admin = can(useMe().data, "admin");
  const acc = useAccounts(), usage = useNumberUsage().data, [edit, setEdit] = useState<WaNumber | null>(null), cfg = useQuery<WaConfig>({ queryKey: ["wa-config"], queryFn: () => api("/whatsapp/config"), staleTime: Infinity });
  const [busy, setBusy] = useState(""), [drop, setDrop] = useState<WaAccount | null>(null), [pin, setPin] = useState<WaNumber | null>(null), [sdk, setSdk] = useState(false);
  // نحمّل مكتبة Meta مسبقاً: فتح النافذة يجب أن يتبع الضغطة مباشرة وإلا حجبها المتصفح
  useEffect(() => { if (cfg.data?.ready && admin) loadSdk(cfg.data).then(() => setSdk(true), () => setSdk(false)); }, [cfg.data, admin]);
  const refresh = () => Promise.all(["accounts", "templates", "dashboard"].map((k) => qc.invalidateQueries({ queryKey: [k] })));
  const run = async (key: string, f: () => Promise<unknown>, ok?: string) => { setBusy(key); try { await f(); if (ok) toast("good", ok); } catch (e) { fail(e); } finally { await refresh(); setBusy(""); } };
  const connect = () => run("connect", async () => {
    if (!sdk) await loadSdk(cfg.data!).then(() => setSdk(true));
    const r = await openSignup(cfg.data!);
    if (!r) return;
    await post("/whatsapp/connect", { code: r.code, wabaId: r.wabaId, phoneNumberId: r.phoneNumberId, businessId: r.businessId });
    toast("good", L("تم ربط حساب واتساب", "WhatsApp connected"));
  });
  const btn = (label: string) => admin && <Button kind="primary" busy={busy === "connect"} disabled={!cfg.data?.ready} onClick={connect}>{label}</Button>;
  const tier = (t: string | null) => t === "TIER_UNLIMITED" ? L("بلا حد", "Unlimited") : t ? i.n({ TIER_250: 250, TIER_1K: 1000, TIER_2K: 2000, TIER_10K: 10000, TIER_100K: 100000 }[t] ?? 250) : "—";
  const quality: Record<string, [string, string]> = { GREEN: ["عالية", "High"], YELLOW: ["متوسطة", "Medium"], RED: ["منخفضة", "Low"] };
  const use = (n: WaNumber) => usage?.find((u) => u.id === n.id);
  return <>
    <PageHead title={L("رقم واتساب", "WhatsApp number")} sub={L("اربط رقمك التجاري عبر Meta لترسل منه باسم جهتك.", "Connect your business number through Meta to send in your organization's name.")}>{acc.data?.length ? btn(L("ربط رقم آخر", "Connect another number")) : null}</PageHead>
    {cfg.data && !cfg.data.ready && <Note tone="warn"><strong>{L("لم يكتمل إعداد التكامل مع Meta على الخادم.", "The Meta integration isn't configured on the server yet.")}</strong><div>{L("القيم الناقصة: ", "Missing: ")}<bdi dir="ltr">{cfg.data.missing.join(", ")}</bdi></div></Note>}
    {cfg.data?.simulator && <Note>{L("وضع التطوير: الربط يتم مع محاكي محلي ولا تُرسل أي رسالة حقيقية.", "Development mode: connected to a local simulator. No real messages are sent.")}</Note>}
    {acc.error ? <LoadError error={acc.error} retry={() => acc.refetch()} /> : !acc.data ? <Skeleton /> : !acc.data.length ?
      <Empty icon={<Smartphone size={40} />} title={L("لم تربط رقماً بعد", "No number connected yet")} action={btn(L("ربط حساب واتساب", "Connect WhatsApp"))}>{L("تفتح نافذة Meta الرسمية، تسجّل فيها الدخول وتختار حسابك التجاري ورقمك. لا تطّلع المنصة على كلمة مرورك.", "Meta's official window opens. Sign in there and choose your business account and number. We never see your password.")}</Empty> :
      acc.data.map((a) => <section key={a.id} className="panel stack"><div className="row between"><div><h2>{a.name || L("حساب واتساب للأعمال", "WhatsApp Business account")}</h2><span className="small muted">{L("معرّف الحساب ", "Account ID ")}<bdi dir="ltr">{a.wabaId}</bdi></span></div>
        <div className="row">{admin && a.status !== "connected" && <Button kind="primary" small busy={busy === "connect"} onClick={connect}>{L("إعادة الربط", "Reconnect")}</Button>}{admin && a.status !== "disconnected" && <Button kind="bad" small onClick={() => setDrop(a)}>{L("فصل", "Disconnect")}</Button>}</div></div>
        {a.expiresAt !== null && a.expiresAt < Date.now() + 14 * 86_400_000 && <Note tone="warn"><div className="row between"><span className="grow">{L(`تنتهي صلاحية الربط لدى Meta في ${i.date(a.expiresAt, { dateStyle: "long" })}. جدّده الآن لتستمر حملاتك.`, `Meta ends this connection on ${i.date(a.expiresAt, { dateStyle: "long" })}. Renew it so your campaigns keep sending.`)}</span>{admin && <Button kind="plain" small busy={busy === "connect"} onClick={connect}>{L("تجديد الربط", "Renew")}</Button>}</div></Note>}
        {a.status === "needs_reauth" && <Note tone="bad">{L("انتهت صلاحية الربط أو سُحبت الصلاحيات من Meta. أعد الربط لتستأنف الإرسال.", "Access expired or was withdrawn in Meta. Reconnect to resume sending.")}</Note>}
        {a.status === "restricted" && <Note tone="bad">{L("قيّدت Meta هذا الحساب. افتح مدير واتساب لمعرفة السبب وتقديم اعتراض.", "Meta restricted this account. Open WhatsApp Manager to see why and appeal.")}</Note>}
        {a.numbers.map((n) => <div key={n.id} className="stack" style={{ borderTop: "1px solid var(--line)", paddingTop: "1rem" }}><div className="row between"><div className="row"><div>{n.label && <strong style={{ font: "600 1.125rem var(--display)", display: "block" }}><bdi>{n.label}</bdi></strong>}<bdi dir="ltr" className="num" style={n.label ? undefined : { font: "600 1.25rem var(--display)" }}>{n.displayPhone}</bdi></div>{admin && <IconButton label={L("تسمية الرقم", "Name this number")} onClick={() => setEdit(n)}><Pencil size={16} /></IconButton>}<NumberState account={a} number={n} /></div>
          {a.status !== "disconnected" && <div className="row">{admin && n.status !== "CONNECTED" && <Button small kind="primary" onClick={() => setPin(n)}>{L("تفعيل الرقم", "Activate number")}</Button>}<IconButton label={L("تحديث الحالة من Meta", "Refresh from Meta")} disabled={!!busy} onClick={() => run(n.id, () => post(`/whatsapp/numbers/${n.id}/refresh`), L("تم تحديث الحالة", "Status updated"))}><RefreshCw size={18} className={busy === n.id ? "spin" : ""} /></IconButton></div>}</div>
          <dl className="figs small"><div><dt>{L("الاسم الظاهر", "Display name")}</dt><dd style={{ font: "500 1rem var(--text)" }}>{n.verifiedName || "—"}{n.nameStatus && !["APPROVED", "AVAILABLE_WITHOUT_REVIEW"].includes(n.nameStatus) && L(" (قيد المراجعة)", " (in review)")}</dd></div><div><dt>{L("جودة الرقم", "Quality")}</dt><dd style={{ font: "500 1rem var(--text)" }}>{quality[n.quality ?? ""] ? L(...quality[n.quality!]!) : L("لم تُقيَّم بعد", "Not rated yet")}</dd></div><div><dt>{L("رسائل 30 يوماً", "30-day messages")}</dt><dd className="num" style={{ font: "500 1rem var(--text)" }}>{L(`${i.n(use(n)?.accepted ?? 0)} مرسلة، سُلّم ${i.pct(use(n)?.delivered ?? 0, use(n)?.accepted ?? 0)}`, `${i.n(use(n)?.accepted ?? 0)} sent, ${i.pct(use(n)?.delivered ?? 0, use(n)?.accepted ?? 0)} delivered`)}</dd></div></dl>
          <Capacity u={use(n)} tier={tier(a.limitTier)} /></div>)}
        {a.status === "connected" && <Note>{L("تأكد من إضافة وسيلة دفع في مدير واتساب لدى Meta. رسوم الرسائل تدفعها إلى Meta مباشرة، وبدونها لن تُسلَّم الحملات.", "Make sure a payment method is set in Meta's WhatsApp Manager. Message fees go directly to Meta, and campaigns won't be delivered without it.")} <a href="https://business.facebook.com/wa/manage/home/" target="_blank" rel="noreferrer">{L("فتح مدير واتساب", "Open WhatsApp Manager")}</a></Note>}</section>)}
    <p className="row muted small"><ShieldCheck size={18} aria-hidden />{L("نحفظ رمز الوصول مشفّراً على الخادم ولا يظهر لأي مستخدم.", "The access token is stored encrypted on the server and never shown to anyone.")}</p>
    {drop && <Confirm bad title={L("فصل حساب واتساب؟", "Disconnect WhatsApp?")} action={L("فصل الحساب", "Disconnect")} busy={busy === "drop"} onClose={() => setDrop(null)} onConfirm={() => run("drop", () => del(`/whatsapp/accounts/${drop.id}`), L("تم فصل الحساب", "Disconnected")).then(() => setDrop(null))}>{L("تتوقف الحملات الجارية على هذا الحساب ونحذف رمز الوصول. تبقى تقاريرك ورسائلك، ويمكنك إعادة الربط لاحقاً.", "Running campaigns on this account will pause and the access token is deleted. Reports and messages stay, and you can reconnect later.")}</Confirm>}
    {edit && <Dialog title={L("تسمية الرقم", "Name this number")} onClose={() => setEdit(null)}><form className="stack" onSubmit={(e) => { e.preventDefault(); const label = String(new FormData(e.currentTarget).get("label") ?? ""); run("label", () => api(`/whatsapp/numbers/${edit.id}`, { method: "PATCH", json: { label } }), L("حُفظ الاسم", "Name saved")).then(() => setEdit(null)); }}><TextField name="label" maxLength={40} defaultValue={edit.label} label={L("الاسم", "Name")} placeholder={L("فرع الرياض", "Riyadh branch")} hint={L("لفريقك فقط، ليسهل التمييز بين الأرقام. لا يظهر للمستلمين.", "For your team only; recipients never see it.")} /><div className="dlg-foot"><Button type="submit" kind="primary" busy={busy === "label"}>{L("حفظ", "Save")}</Button></div></form></Dialog>}
    {pin && <Dialog title={L("تفعيل الرقم", "Activate number")} onClose={() => setPin(null)}><form className="stack" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get("pin") ?? ""); run("pin", () => post(`/whatsapp/numbers/${pin.id}/register`, v ? { pin: v } : {}), L("تم تفعيل الرقم", "Number activated")).then(() => setPin(null)); }}><TextField name="pin" dir="ltr" inputMode="numeric" pattern="\d{6}" maxLength={6} label={L("رمز التحقق بخطوتين", "Two-step verification PIN")} hint={L("6 أرقام. اتركه فارغاً إن لم يسبق تفعيله على هذا الرقم.", "6 digits. Leave empty if it was never set on this number.")} /><div className="dlg-foot"><Button type="submit" kind="primary" busy={busy === "pin"}>{L("تفعيل", "Activate")}</Button></div></form></Dialog>}
  </>;
}
