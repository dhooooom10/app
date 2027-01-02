import { QueryCache, QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Languages, Link2Off, Send, UserRound, Zap } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { StrictMode, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import "./popup.css";
import type { ExtMe } from "../shared/api";
import { api, ApiError, link, post } from "../src/lib/api";
import { I18nProvider, useI18n } from "../src/lib/i18n";
import { errorText } from "../src/lib/messages";
import { Button, Confirm, LoadError, Note, Skeleton, TextField, ToastProvider, useFail } from "../src/ui/kit";
import { Logo } from "../src/ui/logo";
import { usePointerLight } from "../src/ui/pointer";
import { Campaigns } from "./campaigns";
import { Compose } from "./compose";
import { draft, key } from "./store";

export const SITE = import.meta.env.VITE_RASEL_URL as string;
link.base = `${SITE}/api/ext`;
const unlinked = (e: unknown) => e instanceof ApiError && e.status === 401;
const qc: QueryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } },
  queryCache: new QueryCache({ onError: (e, q) => { if (unlinked(e) && q.queryKey[0] !== "me") qc.resetQueries({ queryKey: ["me"] }); } }),
});
const forget = async () => { link.key = ""; qc.clear(); await key.clear(); await draft.clear(); };

function App() {
  const [on, setOn] = useState<boolean | null>(null);
  usePointerLight();
  useEffect(() => { key.get().then((k) => { link.key = k; setOn(!!k); }); }, []);
  if (on === null) return null;
  return on ? <Linked out={() => forget().then(() => setOn(false))} /> : <Pair done={() => setOn(true)} />;
}

function Pair({ done }: { done: () => void }) {
  const i = useI18n(), { L } = i, [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { const r = await post<{ key: string }>("/link", { code, browser: navigator.userAgent.includes("Edg/") ? "Edge" : "Chrome" }); await key.set(r.key); link.key = r.key; done(); }
    catch (x) { setErr(errorText(i, x)); setBusy(false); }
  };
  // نضع الفاصل بأنفسنا: الرمز عشرة أحرف
  const type = (v: string) => { const c = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10); setCode(c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c); setErr(""); };
  return <motion.main className="pair" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
    <Logo size={34} /><h1>{L("اربط الإضافة بحسابك", "Link the extension to your account")}</h1>
    <ol className="steps">
      <li><b>{i.n(1)}</b><div>{L("افتح صفحة الحساب في رَسِل وأنشئ رمز ربط.", "Open your RASEL account page and create a link code.")}<a className="btn btn-plain btn-sm" href={`${SITE}/settings#extension`} target="_blank" rel="noreferrer">{L("فتح صفحة الحساب", "Open account page")}<ExternalLink size={16} aria-hidden /></a></div></li>
      <li><b>{i.n(2)}</b><form className="stack grow" onSubmit={submit}><TextField label={L("اكتب الرمز هنا", "Type the code here")} dir="ltr" className="input code-in" value={code} onChange={(e) => type(e.target.value)} autoComplete="off" spellCheck={false} placeholder="XXXXX-XXXXX" error={err || null} /><Button type="submit" kind="primary" busy={busy} disabled={code.length < 11}>{L("ربط الإضافة", "Link extension")}</Button></form></li>
    </ol>
    <p className="small muted">{L("لا نطلب كلمة مرورك هنا أبداً، ولا تتصل الإضافة بواتساب ويب.", "We never ask for your password here, and the extension never touches WhatsApp Web.")}</p>
  </motion.main>;
}

function Linked({ out }: { out: () => void }) {
  const i = useI18n(), { L } = i, me = useQuery<ExtMe>({ queryKey: ["me"], queryFn: () => api("/me"), staleTime: 60_000 });
  const [tab, setTab] = useState(0), was = useRef(0);
  useEffect(() => { if (unlinked(me.error)) out(); }, [me.error]);
  const go = (k: number) => { was.current = tab; setTab(k); };
  const way = Math.sign(tab - was.current) * (i.dir === "rtl" ? -1 : 1);
  const tabs = [{ t: L("إرسال", "Send"), I: Zap, g: "hop" }, { t: L("الحملات", "Campaigns"), I: Send, g: "fly" }, { t: L("الحساب", "Account"), I: UserRound, g: "nod" }];
  return <><header className="ext-top"><Logo size={22} />{me.data && <span className="small muted trunc" dir="auto">{me.data.org}</span>}</header>
    <AnimatePresence mode="wait" initial={false}><motion.main key={tab} className="ext-main" initial={{ opacity: 0, x: way * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}>
      {me.error ? <LoadError error={me.error} retry={() => me.refetch()} /> : !me.data ? <Skeleton h={320} /> : tab === 0 ? <Compose me={me.data} sent={() => go(1)} /> : tab === 1 ? <Campaigns me={me.data} /> : <Account me={me.data} out={out} />}
    </motion.main></AnimatePresence>
    <nav className="tabs-bottom" aria-label={L("الأقسام", "Sections")}><i className="orb" style={{ "--k": tab } as CSSProperties} aria-hidden><b /></i>{tabs.map(({ t, I, g }, k) => <a key={g} href="#" role="button" className={k === tab ? "active" : ""} aria-current={k === tab ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(k); }}><I size={22} className={`g-${g}`} aria-hidden /><span>{t}</span></a>)}</nav></>;
}

function Account({ me, out }: { me: ExtMe; out: () => void }) {
  const i = useI18n(), { L } = i, fail = useFail(), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false);
  const role = { owner: L("مالك", "Owner"), admin: L("مدير", "Admin"), operator: L("مشغّل", "Operator"), viewer: L("مشاهد", "Viewer") }[me.role];
  const off = async () => { setBusy(true); try { await post("/unlink"); out(); } catch (e) { if (unlinked(e)) out(); else { fail(e); setBusy(false); } } };
  return <div className="stack"><h1>{L("الحساب", "Account")}</h1>
    <dl className="facts">{[[L("الاسم", "Name"), me.name], [L("الجهة", "Organization"), me.org], [L("الدور", "Role"), role], [L("الباقة", "Plan"), L(me.planAr, me.planEn)], [L("ينتهي الربط", "Link expires"), i.date(me.expiresAt, { dateStyle: "medium" })]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd dir="auto">{v}</dd></div>)}</dl>
    <a className="btn btn-plain" href={SITE} target="_blank" rel="noreferrer">{L("فتح منصة رَسِل", "Open RASEL")}<ExternalLink size={18} aria-hidden /></a>
    <Button onClick={() => i.setLocale(i.locale === "ar" ? "en" : "ar")}><Languages size={18} aria-hidden />{i.locale === "ar" ? "English" : "العربية"}</Button>
    <Button kind="bad" onClick={() => setAsk(true)}><Link2Off size={18} aria-hidden />{L("إلغاء ربط الإضافة", "Unlink extension")}</Button>
    <Note>{L("ترسل الإضافة من رقمك الرسمي المرتبط برَسِل، وتُطبَّق موافقات المستلمين وحدود باقتك كما في المنصة.", "The extension sends from your official number in RASEL. Recipient consent and plan limits apply as they do on the platform.")}</Note>
    {ask && <Confirm title={L("إلغاء الربط؟", "Unlink?")} action={L("إلغاء الربط", "Unlink")} bad busy={busy} onConfirm={off} onClose={() => setAsk(false)}>{L("تستمر الحملات الجارية. تحتاج رمزاً جديداً لاستعمال الإضافة مرة أخرى.", "Running campaigns continue. You'll need a new code to use the extension again.")}</Confirm>}</div>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><QueryClientProvider client={qc}><I18nProvider><MotionConfig reducedMotion="user"><ToastProvider><App /></ToastProvider></MotionConfig></I18nProvider></QueryClientProvider></StrictMode>);
