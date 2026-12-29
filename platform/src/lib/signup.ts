import { ApiError } from "./api";

export interface WaConfig { ready: boolean; missing: string[]; appId: string; configId: string; graphVersion: string; simulator: string | null }
export interface SignupResult { code: string; wabaId?: string; phoneNumberId?: string; businessId?: string }
declare global { interface Window { FB?: any; fbAsyncInit?: () => void } }

export function loadSdk(c: WaConfig): Promise<void> {
  if (c.simulator || window.FB) return Promise.resolve();
  return new Promise((ok, no) => {
    window.fbAsyncInit = () => { window.FB.init({ appId: c.appId, autoLogAppEvents: false, xfbml: false, version: c.graphVersion }); ok(); };
    const s = document.createElement("script");
    s.src = "https://connect.facebook.net/en_US/sdk.js"; s.async = true; s.crossOrigin = "anonymous";
    s.onerror = () => { s.remove(); no(new ApiError("network", 0)); };
    document.head.append(s);
  });
}

/** يفتح Embedded Signup v5 ويعيد الرمز والمعرّفات، أو null إذا أغلق العميل النافذة. */
export function openSignup(c: WaConfig): Promise<SignupResult | null> {
  return c.simulator ? simulate(c.simulator) : new Promise((resolve) => {
    let info: Partial<SignupResult> = {}, code: string | null = null, got = false;
    const finish = (v: SignupResult | null) => { window.removeEventListener("message", onMsg); resolve(v); };
    const onMsg = (e: MessageEvent) => {
      let host = ""; try { host = new URL(e.origin).hostname; } catch { return; }
      if (host !== "facebook.com" && !host.endsWith(".facebook.com")) return;
      let m: any; try { m = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
      if (m?.type !== "WA_EMBEDDED_SIGNUP" || !String(m.event).startsWith("FINISH")) return;
      const d = m.data ?? {};
      // الإصدار 5 يعيد messaging_account_ids، والإصدار 4 يعيد waba_id
      info = { wabaId: d.messaging_account_ids?.[0] ?? d.waba_id, phoneNumberId: d.phone_number_id, businessId: d.business_id };
      got = true;
      if (code) finish({ code, ...info });
    };
    window.addEventListener("message", onMsg);
    window.FB.login((r: any) => {
      code = r?.authResponse?.code ?? null;
      if (!code) return finish(null);
      if (got) return finish({ code, ...info });
      // نادراً لا تصل رسالة المعرّفات؛ يستنتجها الخادم من صلاحيات الرمز إن كان الحساب واحداً
      setTimeout(() => finish({ code: code!, ...info }), 3000);
    }, { config_id: c.configId, response_type: "code", override_default_response_type: true, extras: { version: "v5" } });
  });
}
function simulate(base: string): Promise<SignupResult | null> {
  return new Promise((resolve) => {
    const w = window.open(`${base}/dialog?origin=${encodeURIComponent(location.origin)}`, "signup", "width=520,height=640");
    const done = (v: SignupResult | null) => { clearInterval(t); window.removeEventListener("message", on); resolve(v); };
    const on = (e: MessageEvent) => { if (e.origin === new URL(base).origin && e.data?.simulator) done(e.data.cancel ? null : e.data); };
    const t = setInterval(() => { if (!w || w.closed) setTimeout(() => done(null), 300); }, 500);
    window.addEventListener("message", on);
  });
}
