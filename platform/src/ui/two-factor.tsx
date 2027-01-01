import { useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { renderSVG } from "uqr";
import { post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { passKey } from "../lib/password";
import { Badge, Button, Dialog, Note, TextField, useFail, useToast } from "./kit";

type Step = { at: "password" } | { at: "scan"; secret: string; uri: string } | { at: "codes"; codes: string[] } | { at: "off" };
export function TwoFactor({ on, email }: { on: boolean; email: string }) {
  const { L } = useI18n(), qc = useQueryClient(), fail = useFail(), toast = useToast(), [s, setS] = useState<Step | null>(null), [busy, setBusy] = useState(false);
  const close = () => { setS(null); qc.invalidateQueries({ queryKey: ["me"] }); };
  const submit = (f: (v: Record<string, string>) => Promise<unknown>) => async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setBusy(true); try { await f(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>); } catch (x) { fail(x); } finally { setBusy(false); } };
  const pw = <TextField name="password" type="password" required autoFocus autoComplete="current-password" label={L("كلمة المرور", "Password")} />;
  const code = <TextField name="code" required dir="ltr" autoComplete="one-time-code" maxLength={20} label={L("رمز التحقق", "Verification code")} />;
  const foot = (label: string, kind: "primary" | "bad" = "primary") => <div className="dlg-foot"><Button onClick={close}>{L("إلغاء", "Cancel")}</Button><Button type="submit" kind={kind} busy={busy}>{label}</Button></div>;
  return <section className="stack"><div className="row between"><h2>{L("التحقق بخطوتين", "Two-step sign-in")}</h2>{on && <Badge tone="good">{L("مفعّل", "On")}</Badge>}</div>
    <div className="row between"><p className="small muted grow">{L("رمز من تطبيق المصادقة في جوالك مع كلمة المرور، فلا يدخل من عرف كلمة المرور وحدها.", "A code from an authenticator app on top of your password, so a stolen password isn't enough.")}</p>
      <Button onClick={() => setS({ at: on ? "off" : "password" })}>{on ? L("إيقاف", "Turn off") : L("تفعيل", "Turn on")}</Button></div>
    {s && <Dialog title={s.at === "codes" ? L("احفظ رموز الاسترداد", "Save your recovery codes") : s.at === "off" ? L("إيقاف التحقق بخطوتين", "Turn off two-step sign-in") : L("تفعيل التحقق بخطوتين", "Turn on two-step sign-in")} onClose={close}>
      {s.at === "password" && <form key="p" className="stack" onSubmit={submit(async (v) => setS({ at: "scan", ...(await post<{ secret: string; uri: string }>("/auth/2fa/setup", { password: await passKey(email, v.password!) })) }))}><p>{L("أكّد كلمة المرور أولاً.", "Confirm your password first.")}</p>{pw}{foot(L("متابعة", "Continue"))}</form>}
      {s.at === "scan" && <form key="s" className="stack" onSubmit={submit(async (v) => setS({ at: "codes", ...(await post<{ codes: string[] }>("/auth/2fa/enable", v)) }))}>
        <p>{L("امسح الرمز بتطبيق مثل Google Authenticator، ثم اكتب الأرقام الستة التي يعرضها.", "Scan this with an app such as Google Authenticator, then type the six digits it shows.")}</p>
        <div className="qr2" role="img" aria-label={L("رمز QR للإضافة إلى تطبيق المصادقة", "QR code for your authenticator app")} dangerouslySetInnerHTML={{ __html: renderSVG(s.uri, { border: 2 }) }} />
        <p className="small muted">{L("أو أدخل المفتاح يدوياً: ", "Or enter this key by hand: ")}<bdi className="key2">{s.secret.replace(/(.{4})/g, "$1 ").trim()}</bdi></p>{code}{foot(L("تفعيل", "Turn on"))}</form>}
      {s.at === "codes" && <div className="stack"><Note tone="warn">{L("تظهر هذه الرموز مرة واحدة. إن ضاع جوالك فكل رمز يدخلك مرة واحدة.", "These codes are shown once. If you lose your phone, each one signs you in a single time.")}</Note>
        <ul className="codes2" dir="ltr">{s.codes.map((x) => <li key={x}>{x}</li>)}</ul>
        <div className="dlg-foot"><Button onClick={() => navigator.clipboard.writeText(s.codes.join("\n")).then(() => toast("good", L("نُسخت الرموز", "Codes copied")), fail)}>{L("نسخ الرموز", "Copy codes")}</Button><Button kind="primary" onClick={close}>{L("حفظتها", "I've saved them")}</Button></div></div>}
      {s.at === "off" && <form key="o" className="stack" onSubmit={submit(async (v) => { await post("/auth/2fa/disable", { ...v, password: await passKey(email, v.password!) }); toast("good", L("أُوقف التحقق بخطوتين", "Two-step sign-in is off")); close(); })}>{pw}{code}{foot(L("إيقاف", "Turn off"), "bad")}</form>}
    </Dialog>}</section>;
}
