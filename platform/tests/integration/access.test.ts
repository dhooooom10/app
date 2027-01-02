import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matchStep, totpAt } from "../../worker/lib/totp";
import { boot, until, type Client, type Rig } from "./harness";

const PW = "correct horse battery", INVITED = "pilot@example.test";
let rig: Rig, c: Client, seen = 0;
const verified = async (email: string) => {
  const x = rig.client();
  const r = await x.post("/api/auth/register", { name: "عميل", org: "جهة", email, password: PW, kind: "company", locale: "ar" });
  if (r.status === 201) { const token = await until(async () => [...rig.log().matchAll(/\[mail:verify_email\] \S*token=(\S+)/g)][seen]?.[1]); seen++; expect((await x.post("/api/auth/verify", { token })).status).toBe(200); }
  return { x: Object.assign(x, { email }), r };
};
beforeAll(async () => { rig = await boot(8812, { invited: `someone@example.test, ${INVITED}` }); }, 90_000);
afterAll(() => rig?.stop());

it("TOTP يطابق متجهات RFC 6238", () => {
  const s = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
  for (const [t, code] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]] as const) expect(totpAt(s, Math.floor(t / 30))).toBe(code);
  expect(matchStep(s, "287082", 59_000 + 30_000)).toBe(1);
  expect(matchStep(s, "287082", 59_000 + 90_000)).toBe(null);
});

describe("التسجيل قبل الافتتاح", () => {
  it("للمدعوين ومالك المنصة فقط", async () => {
    expect((await rig.client().get("/api/auth/signups")).json).toEqual({ open: false });
    const no = await verified("stranger@example.test");
    expect(no.r.status).toBe(403); expect(no.r.json.error.code).toBe("signup_closed");
    expect((await verified("")).r.status).toBe(422);
    expect((await verified(rig.admin)).r.status).toBe(201);
    const ok = await verified(INVITED);
    expect(ok.r.status).toBe(201); c = ok.x;
  });
});

describe("التحقق بخطوتين", () => {
  let secret = "", codes: string[] = [];
  const now = (d = 0) => totpAt(secret, Math.floor(Date.now() / 30_000) + d);
  const login = (code?: string) => rig.client().post("/api/auth/login", { email: INVITED, password: PW, code });
  it("لا يُفعّل إلا بكلمة المرور ورمز صحيح", async () => {
    expect((await c.post("/api/auth/2fa/enable", { code: "123456" })).json.error.code).toBe("code_wrong");
    expect((await c.post("/api/auth/2fa/setup", { password: "wrong" })).json.error.code).toBe("wrong_password");
    const s = await c.post("/api/auth/2fa/setup", { password: PW });
    secret = s.json.secret; expect(s.json.uri).toContain(`secret=${secret}`);
    expect(rig.sql("SELECT totp_secret s FROM users WHERE totp_secret IS NOT NULL")[0].s).not.toContain(secret);
    expect((await login()).status).toBe(200); // لم يُفعّل بعد
    const other = rig.client(); await other.post("/api/auth/login", { email: INVITED, password: PW });
    const on = await c.post("/api/auth/2fa/enable", { code: now(-1) });
    codes = on.json.codes; expect(codes).toHaveLength(8);
    expect((await other.get("/api/me")).status).toBe(401);
    expect((await c.get("/api/me")).json.user.twoFactor).toBe(true);
    expect((await c.post("/api/auth/2fa/setup", { password: PW })).json.error.code).toBe("two_factor_on");
  });
  it("الدخول يطلب الرمز، والرمز لا يُستخدم مرتين", async () => {
    expect((await login()).json.error.code).toBe("code_required");
    expect((await login("000000")).json.error.code).toBe("code_wrong");
    const code = now(1);
    const r = await Promise.all([login(code), login(code)]);
    expect(r.map((x) => x.status).sort()).toEqual([200, 400]);
    // كلمة مرور خاطئة لا تكشف أن التحقق مفعّل
    expect((await rig.client().post("/api/auth/login", { email: INVITED, password: "wrong" })).json.error.code).toBe("bad_credentials");
  });
  it("رمز الاسترداد يعمل مرة واحدة", async () => {
    expect((await login(codes[0]!.toLowerCase())).status).toBe(200);
    expect((await login(codes[0])).json.error.code).toBe("code_wrong");
    expect((await login(codes[1]!.replace("-", " "))).status).toBe(200);
  });
  it("استعادة كلمة المرور لا تتجاوزه، ومحاولات الرمز محدودة من كل العناوين", async () => {
    await rig.client().post("/api/auth/forgot", { email: INVITED });
    const token = await until(async () => rig.log().match(/\[mail:reset_password\] \S*token=(\S+)/)?.[1]);
    expect((await rig.client().post("/api/auth/reset", { token, password: PW })).status).toBe(200);
    expect((await login()).json.error.code).toBe("code_required");
    const tries = []; for (let i = 0; i < 12; i++) tries.push((await login("111111")).status);
    expect(tries).toContain(429);
  });
  it("الإيقاف يحتاج كلمة المرور ورمزاً", async () => {
    const { x } = await verified("someone@example.test"); // حساب مستقل: حد المحاولات لكل حساب
    const k = (await x.post("/api/auth/2fa/setup", { password: PW })).json.secret, mine = (await x.post("/api/auth/2fa/enable", { code: totpAt(k, Math.floor(Date.now() / 30_000)) })).json.codes;
    expect((await x.post("/api/auth/2fa/disable", { password: PW, code: "000000" })).status).toBe(400);
    expect((await x.post("/api/auth/2fa/disable", { password: "wrong", code: mine[0] })).json.error.code).toBe("wrong_password");
    expect((await x.post("/api/auth/2fa/disable", { password: PW, code: mine[0] })).status).toBe(200);
    expect((await rig.client().post("/api/auth/login", { email: "someone@example.test", password: PW })).status).toBe(200);
  });
});
