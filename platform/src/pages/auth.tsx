import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ApiError, api, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { errorText } from "../lib/messages";
import { passKey } from "../lib/password";
import { Button, Note, SelectField, TextField } from "../ui/kit";
import { brandName } from "../../shared/brand";
import { Logo } from "../ui/logo";
import { Ticks } from "../ui/pointer";
import { Bubble } from "../ui/preview";

export function Auth() {
  const i = useI18n(), mode = useLocation().pathname.slice(1) || "login", go = useNavigate(), qc = useQueryClient(), [q] = useSearchParams();
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [ok, setOk] = useState<string | null>(null);
  const [second, setSecond] = useState(false), once = useRef(false);
  const signups = useQuery<{ open: boolean }>({ queryKey: ["signups"], queryFn: () => api("/auth/signups"), enabled: mode === "register", staleTime: 60_000 });
  useEffect(() => { setErr(null); setOk(null); setSecond(false); document.title = brandName(i.locale); }, [mode, i.locale]);
  useEffect(() => {
    if (mode !== "verify" || once.current) return;
    once.current = true;
    post("/auth/verify", { token: q.get("token") ?? "" }).then(() => { qc.invalidateQueries({ queryKey: ["me"] }); setOk(i.L("تم تأكيد بريدك.", "Your email is confirmed.")); }, (e) => {
      // الرابط يُفتح غالباً من تطبيق البريد حيث لا توجد جلسة: يدخل ثم يكتمل التأكيد تلقائياً
      if (e instanceof ApiError && e.status === 401) go(`/login?verify=${encodeURIComponent(q.get("token") ?? "")}`, { replace: true }); else setErr(errorText(i, e));
    });
  }, [mode]);
  const pending = mode === "login" ? q.get("verify") : null;

  const token = q.get("token") ?? "", [inv, setInv] = useState<{ email: string; org: string } | null>(null);
  useEffect(() => { if (mode === "join") post("/auth/invite", { token }).then(setInv, (e) => setErr(errorText(i, e))); }, [mode]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true); setErr(null);
    try {
      if (mode === "reset") { const { email } = await post<{ email: string }>("/auth/reset/check", { token }); await post("/auth/reset", { token, password: await passKey(email, f.password!) }); setOk(i.L("حُفظت كلمة المرور الجديدة.", "Your new password is saved.")); }
      else if (mode === "join") { await post("/auth/join", { token, name: f.name, password: await passKey(inv!.email, f.password!), locale: i.locale }); await qc.resetQueries({ queryKey: ["me"] }); go("/"); }
      else if (mode === "forgot") { await post("/auth/forgot", { email: f.email }); setOk(i.L("إن كان البريد مسجلاً فستصلك رسالة خلال دقائق.", "If that email is registered, a message will arrive within minutes.")); }
      else { const v = { ...f, password: await passKey(f.email!, f.password!) }; await post(`/auth/${mode}`, mode === "register" ? { ...v, locale: i.locale } : v); if (pending) { once.current = false; return go(`/verify?token=${encodeURIComponent(pending)}`); } await qc.resetQueries({ queryKey: ["me"] }); go("/"); }
    } catch (x) { if (x instanceof ApiError && x.code === "code_required") setSecond(true); else setErr(errorText(i, x)); } finally { setBusy(false); }
  };
  const title: Record<string, string> = {
    login: i.L("تسجيل الدخول", "Sign in"), register: i.L("إنشاء حساب", "Create an account"), forgot: i.L("استعادة كلمة المرور", "Reset your password"),
    reset: i.L("كلمة مرور جديدة", "Choose a new password"), verify: i.L("تأكيد البريد", "Email confirmation"), join: inv ? i.L(`الانضمام إلى ${inv.org}`, `Join ${inv.org}`) : i.L("قبول الدعوة", "Accept invitation"),
  };
  const pw = <TextField label={i.L("كلمة المرور", "Password")} name="password" type="password" required minLength={mode === "login" ? 1 : 10} autoComplete={mode === "login" ? "current-password" : "new-password"} hint={mode === "login" ? undefined : i.L("10 أحرف على الأقل", "At least 10 characters")} />;
  return <div className="auth">
    <section className="auth-side"><Ticks dark /><div className="row between"><Link className="brand" to="/" style={{ padding: 0, color: "#fff" }}><Logo size={34} dark /></Link>
      <button type="button" className="btn btn-sm" style={{ color: "inherit", background: "#ffffff14", border: 0 }} lang={i.locale === "ar" ? "en" : "ar"} onClick={() => i.setLocale(i.locale === "ar" ? "en" : "ar")}>{i.locale === "ar" ? "English" : "العربية"}</button></div>
      <h2>{i.L("رسائلك… تصل بذكاء", "Your messages, delivered smartly")}</h2>
      <div className="demo"><Bubble d={{ headerType: "NONE", headerText: "", body: i.L("مرحباً {{name}}،\nيسعدنا دعوتك إلى *{{event}}* مساء {{date}}. ننتظر حضورك.", "Hello {{name}},\nYou're invited to *{{event}}* on {{date}}. We hope to see you."), footer: "", language: i.locale, buttons: [{ type: "QUICK_REPLY", text: i.L("سأحضر", "I'll be there") }, { type: "QUICK_REPLY", text: i.L("إيقاف الرسائل", "Stop messages") }], values: { name: i.L("نورة", "Noura"), event: i.L("افتتاح فرعنا الجديد", "our new branch opening"), date: i.L("الأحد", "Sunday") } }} /></div>
    </section>
    <main className="auth-form"><div className="stack-lg"><h1>{title[mode] ?? title.login}</h1>
      {err && <Note tone="bad">{err}</Note>}{ok && <Note tone="good">{ok}</Note>}{signups.data?.open === false && !err && <Note>{i.L("التسجيل متاح حالياً لمن دُعي فقط. استخدم البريد الذي وصلتك عليه الدعوة.", "Sign-up is by invitation for now. Use the email address that was invited.")}</Note>}{pending && <Note>{i.L("ادخل بحسابك لإكمال تأكيد البريد.", "Sign in to finish confirming your email.")}</Note>}
      {(mode === "verify" || ok || (mode === "join" && !inv)) ? <Link className="btn btn-primary" to="/">{i.L("المتابعة إلى المنصة", "Continue")}</Link> :
        <form className="stack" onSubmit={submit}>
          {mode === "register" && <><TextField label={i.L("اسمك", "Your name")} name="name" required minLength={2} autoComplete="name" /><TextField label={i.L("اسم الجهة", "Organization name")} name="org" required minLength={2} autoComplete="organization" />
            <SelectField label={i.L("نوع الجهة", "Organization type")} name="kind" defaultValue="company"><option value="company">{i.L("شركة أو مؤسسة تجارية", "Company")}</option><option value="nonprofit">{i.L("جمعية أو جهة غير ربحية", "Nonprofit")}</option><option value="education">{i.L("جهة تعليمية", "Education")}</option><option value="government">{i.L("جهة حكومية", "Government")}</option><option value="individual">{i.L("فرد", "Individual")}</option></SelectField></>}
          {mode === "join" && <><p className="muted">{i.L("ستدخل بالبريد ", "You'll sign in with ")}<bdi>{inv?.email}</bdi></p><TextField label={i.L("اسمك", "Your name")} name="name" required minLength={2} autoComplete="name" /></>}
          {!["reset", "join"].includes(mode) && <TextField label={i.L("البريد الإلكتروني", "Email")} name="email" type="email" required autoComplete="email" />}
          {mode !== "forgot" && pw}
          {second && <TextField label={i.L("رمز التحقق", "Verification code")} name="code" required autoFocus dir="ltr" autoComplete="one-time-code" maxLength={20} hint={i.L("من تطبيق المصادقة، أو أحد رموز الاسترداد", "From your authenticator app, or one of your recovery codes")} />}
          <Button type="submit" kind="primary" busy={busy}>{{ login: i.L("دخول", "Sign in"), register: i.L("إنشاء الحساب", "Create account"), join: i.L("إنشاء حسابي والانضمام", "Create my account and join"), forgot: i.L("إرسال رابط الاستعادة", "Send reset link"), reset: i.L("حفظ كلمة المرور", "Save password") }[mode]}</Button>
          {["register", "join"].includes(mode) && <p className="small muted">{i.L("بإنشاء الحساب توافق على ", "By creating an account you agree to the ")}<Link to="/terms">{i.L("الشروط", "terms")}</Link>{i.L(" و", " and ")}<Link to="/privacy">{i.L("سياسة الخصوصية", "privacy policy")}</Link>.</p>}
        </form>}
      <div className="stack tight">{mode === "login" ? <><Link to="/forgot">{i.L("نسيت كلمة المرور؟", "Forgot your password?")}</Link><span>{i.L("ليس لديك حساب؟ ", "New here? ")}<Link to="/register">{i.L("أنشئ حساباً", "Create an account")}</Link></span></> : !ok && mode !== "verify" && <Link to="/login">{i.L("لدي حساب، تسجيل الدخول", "I have an account, sign in")}</Link>}</div>
    </div></main></div>;
}
