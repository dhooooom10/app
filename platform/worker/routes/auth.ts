import { Hono, type Context, type MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import type { Me, Role } from "../../shared/api";
import type { HonoEnv } from "../env";
import { encrypt, hashPassKey, newToken, PASS_KEY, sha256, verifyPassKey } from "../lib/crypto";
import { bump, spendRequest } from "../lib/capacity";
import { notice, sendMail } from "../lib/mail";
import { planOf } from "../lib/plan";
import { newRecovery, newSecret, recoveryHash, totpContext, useCode } from "../lib/totp";
import { AppError, audit, auditRaw, body, DAY, id, ipKey, MINUTE, need } from "../lib/util";
import { purgeTenant } from "../purge";

const SESSION_TTL = 14 * DAY;
const email = z.string().trim().toLowerCase().pipe(z.email().max(200));
/** مفتاح مشتق من كلمة المرور في المتصفح. كلمة مرور خام تُرفض هنا، فلا تُحفظ بحماية أضعف. */
const password = z.string().regex(PASS_KEY);
const secure = (c: Context<HonoEnv>) => c.env.APP_URL.startsWith("https");
/** البادئة __Host- تجعل المتصفح يرفض كوكي يزرعه موقع آخر تحت النطاق نفسه. لا تعمل إلا مع https. */
const cookie = (c: Context<HonoEnv>) => (secure(c) ? "__Host-rasel_session" : "rasel_session");

const ipOf = (c: Context<HonoEnv>) => ipKey(c.req.header("cf-connecting-ip") ?? "local");
/** حد العنوان أولاً. المفتاح الثاني يخص عنواناً أو مستخدماً بعينه، فلا يستطيع زائر أن يستهلك حد غيره. */
async function limit(c: Context<HonoEnv>, key?: string) {
  if (!(await c.env.AUTH_LIMITER.limit({ key: `ip:${ipOf(c)}` })).success || (key && !(await c.env.AUTH_LIMITER.limit({ key })).success)) throw new AppError("rate_limited", 429);
}

async function startSession(c: Context<HonoEnv>, userId: string, tenantId: string) {
  const token = newToken();
  const now = Date.now();
  await c.env.DB.prepare("INSERT INTO sessions VALUES (?,?,?,?,?)").bind(sha256(token), userId, tenantId, now, now + SESSION_TTL).run();
  setCookie(c, cookie(c), token, { httpOnly: true, secure: secure(c), sameSite: "Lax", path: "/", maxAge: SESSION_TTL / 1000 });
}

/** خمس رسائل يومياً من كل نوع للحساب الواحد: لا يُغرق بريد أحد ولا تُستنزف حصة البريد المشتركة. */
const mailLeft = (c: Context<HonoEnv>, userId: string, purpose: string) => bump(c.env, `m:${purpose}:${userId}`, 1, 5);
async function issueToken(c: Context<HonoEnv>, userId: string, purpose: "verify_email" | "reset_password", ttl: number) {
  const token = newToken();
  await c.env.DB.batch([
    // روابط سابقة لم تنتهِ تبقى صالحة: طلب جديد من غير صاحب الحساب لا يُبطل الرابط الذي في بريده
    c.env.DB.prepare("DELETE FROM auth_tokens WHERE user_id=? AND purpose=? AND expires_at<?").bind(userId, purpose, Date.now()),
    c.env.DB.prepare("INSERT INTO auth_tokens VALUES (?,?,?,?)").bind(sha256(token), userId, purpose, Date.now() + ttl),
  ]);
  return `${c.env.APP_URL}/${purpose === "verify_email" ? "verify" : "reset"}?token=${token}`;
}

async function consume(c: Context<HonoEnv>, token: string, purpose: string, userId: string | null = null) {
  const row = await c.env.DB.prepare("DELETE FROM auth_tokens WHERE token_hash=?1 AND purpose=?2 AND expires_at>?3 AND (?4 IS NULL OR user_id=?4) RETURNING user_id")
    .bind(sha256(token), purpose, Date.now(), userId).first<{ user_id: string }>();
  if (!row) throw new AppError("token_invalid", 400);
  return row.user_id;
}

/** رسالة من النوع نفسه أُرسلت قبل أقل من دقيقتين: لا نكررها، فلا يُغرق بريد أحد. */
const fresh = (c: Context<HonoEnv>, userId: string, purpose: string, ttl: number) =>
  c.env.DB.prepare("SELECT 1 FROM auth_tokens WHERE user_id=? AND purpose=? AND expires_at>?").bind(userId, purpose, Date.now() + ttl - 2 * MINUTE).first();

async function inviteOf(c: Context<HonoEnv>, token: string) {
  const r = await c.env.DB.prepare("SELECT i.email, i.role, i.tenant_id tenantId, t.name org FROM invites i JOIN tenants t ON t.id=i.tenant_id WHERE i.token_hash=? AND i.expires_at>?").bind(sha256(token), Date.now()).first<{ email: string; role: Role; tenantId: string; org: string }>();
  if (!r) throw new AppError("token_invalid", 400);
  return r;
}

const listed = (list: string | undefined, email: string) => (list ?? "").toLowerCase().split(",").map((s) => s.trim()).includes(email);
/** مالك المنصة: بريده في إعدادات الخادم ومؤكد. */
export const isPlatformAdmin = (env: HonoEnv["Bindings"], u: { email: string; email_verified_at: number | null }) => !!u.email_verified_at && listed(env.PLATFORM_ADMINS, u.email);
/** التسجيل مغلق ما لم يُفتح صراحة: عنوان النشر التجريبي عام، ومن يجده لا يصير عميلاً قبل أن تكتمل الجاهزية. */
export const signupsOpen = (env: HonoEnv["Bindings"]) => env.SIGNUPS === "open";

/** خطوة التحقق الثانية، بحد محاولات مستقل لا يصل إليه إلا من عرف كلمة المرور. */
async function secondStep(c: Context<HonoEnv>, u: { id: string; totp_secret: string | null }, code: string | undefined) {
  if (!code?.trim()) throw new AppError("code_required", 401);
  await limit(c, `2fa:${u.id}`);
  // المحاولة تُحسب قبل فحصها فلا تفلت طلبات متزامنة. بعد العاشرة ننتظر دقيقة ثم الضعف حتى ساعة، والنجاح يصفّر العداد.
  const now = Date.now(), r = await c.env.DB.prepare(
    `UPDATE users SET code_fails=code_fails+1, code_wait=CASE WHEN code_fails>=9 THEN ?2+MIN(${60 * MINUTE},${MINUTE}*(1<<MIN(code_fails-9,6))) ELSE 0 END
     WHERE id=?1 AND code_wait<=?2 RETURNING code_fails fails, email, locale`).bind(u.id, now).first<{ fails: number; email: string; locale: string }>();
  if (!r) throw new AppError("code_wait", 429);
  if (await useCode(c.env, u, code)) { await c.env.DB.prepare("UPDATE users SET code_fails=0, code_wait=0 WHERE id=?").bind(u.id).run(); return; }
  if (r.fails === 10) c.executionCtx.waitUntil((async () => {
    const t = await c.env.DB.prepare("SELECT tenant_id t FROM memberships WHERE user_id=? LIMIT 1").bind(u.id).first<{ t: string }>();
    if (t) await auditRaw(c.env, t.t, u.id, "auth.2fa_guessing", null, null, c.req.header("cf-connecting-ip"));
    await notice(c.env, r.email, r.locale, "guessing", r.locale === "en"
      ? ["Someone may know your password", "Ten wrong verification codes in a row were entered for your account, after the correct password. If this wasn't you, set a new password now.", "Set a new password"]
      : ["قد يعرف أحد كلمة مرورك", "أُدخل رمز تحقق خاطئ عشر مرات متتالية على حسابك بعد كلمة المرور الصحيحة. إن لم تكن أنت فعيّن كلمة مرور جديدة الآن.", "تعيين كلمة مرور جديدة"], `${c.env.APP_URL}/forgot`);
  })());
  throw new AppError("code_wrong", 400);
}
async function checkPassword(c: Context<HonoEnv>, pw: string) {
  const u = await c.env.DB.prepare("SELECT id, email, email_verified_at, password_hash, totp_secret, totp_on FROM users WHERE id=?").bind(c.get("auth").userId).first<{ id: string; email: string; email_verified_at: number | null; password_hash: string; totp_secret: string | null; totp_on: number }>();
  if (!verifyPassKey(c.env.TOKEN_KEY, pw, u!.password_hash)) throw new AppError("wrong_password", 400);
  return u!;
}

export const requireAuth: MiddlewareHandler<HonoEnv> = async (c, next) => {
  const token = getCookie(c, cookie(c));
  if (!token) throw new AppError("unauthenticated", 401);
  const hash = sha256(token);
  const s = await c.env.DB.prepare(
    `SELECT s.user_id, s.tenant_id, s.expires_at, m.role, t.status, t.country, t.timezone FROM sessions s
     JOIN memberships m ON m.user_id=s.user_id AND m.tenant_id=s.tenant_id
     JOIN tenants t ON t.id=s.tenant_id WHERE s.token_hash=? AND s.expires_at>?`,
  ).bind(hash, Date.now()).first<{ user_id: string; tenant_id: string; expires_at: number; role: Role; status: string; country: string; timezone: string }>();
  if (!s) throw new AppError("unauthenticated", 401);
  if (s.status !== "active" && c.req.method !== "GET" && c.req.path !== "/api/auth/logout") throw new AppError("tenant_suspended", 403);
  if (!(await c.env.API_LIMITER.limit({ key: s.user_id })).success) throw new AppError("rate_limited", 429);
  if (s.expires_at - Date.now() < SESSION_TTL / 2) {
    await c.env.DB.prepare("UPDATE sessions SET expires_at=? WHERE token_hash=?").bind(Date.now() + SESSION_TTL, hash).run();
    setCookie(c, cookie(c), token, { httpOnly: true, secure: secure(c), sameSite: "Lax", path: "/", maxAge: SESSION_TTL / 1000 });
  }
  // كل تعديل يكتب في القاعدة. إيقاف الإرسال وأمور الحساب لا يمنعها الحد أبداً.
  if (c.req.method !== "GET" && !/^\/api\/auth\/|\/(pause|cancel)$/.test(c.req.path)) await spendRequest(c.env, s.tenant_id);
  c.set("auth", { userId: s.user_id, tenantId: s.tenant_id, role: s.role, sessionHash: hash, country: s.country, timezone: s.timezone });
  await next();
};

export const publicAuth = new Hono<HonoEnv>()
  .get("/signups", (c) => c.json({ open: signupsOpen(c.env) }))
  .post("/register", async (c) => {
    const b = await body(c, z.object({
      name: z.string().trim().min(2).max(100), org: z.string().trim().min(2).max(120), email, password,
      kind: z.enum(["company", "nonprofit", "individual", "education", "government"]), locale: z.enum(["ar", "en"]).default("ar"),
    }));
    await limit(c, `reg:${b.email}`);
    if (!signupsOpen(c.env) && !listed(c.env.SIGNUP_EMAILS, b.email) && !listed(c.env.PLATFORM_ADMINS, b.email)) throw new AppError("signup_closed", 403);
    if (await c.env.DB.prepare("SELECT 1 FROM users WHERE email=?").bind(b.email).first()) throw new AppError("email_taken", 409);
    const hash = hashPassKey(c.env.TOKEN_KEY, b.password);
    const [uid, tid, now] = [id(), id(), Date.now()];
    await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO tenants (id,name,kind,created_at) VALUES (?,?,?,?)").bind(tid, b.org, b.kind, now),
      c.env.DB.prepare("INSERT INTO users (id,email,password_hash,name,locale,created_at) VALUES (?,?,?,?,?,?)").bind(uid, b.email, hash, b.name, b.locale, now),
      c.env.DB.prepare("INSERT INTO memberships VALUES (?,?,'owner')").bind(tid, uid),
    ]);
    await startSession(c, uid, tid);
    c.executionCtx.waitUntil((async () => sendMail(c.env, b.email, b.locale, "verify_email", await issueToken(c, uid, "verify_email", 2 * DAY)))());
    await auditRaw(c.env, tid, uid, "tenant.created", tid);
    return c.json({ ok: true }, 201);
  })
  .post("/login", async (c) => {
    const b = await body(c, z.object({ email, password: z.string().max(200), code: z.string().max(40).optional() }));
    await limit(c, `login:${b.email}:${ipOf(c)}`);
    // حد أوسع للبريد نفسه من كل العناوين: يبطئ التخمين الموزع دون أن يقفل الحساب على صاحبه بسهولة
    if (!(await c.env.API_LIMITER.limit({ key: `login:${b.email}` })).success) throw new AppError("rate_limited", 429);
    const u = await c.env.DB.prepare(
      "SELECT u.id, u.password_hash, u.totp_on, u.totp_secret, m.tenant_id FROM users u JOIN memberships m ON m.user_id=u.id WHERE u.email=? LIMIT 1",
    ).bind(b.email).first<{ id: string; password_hash: string; totp_on: number; totp_secret: string | null; tenant_id: string }>();
    const ok = verifyPassKey(c.env.TOKEN_KEY, b.password, u?.password_hash);
    if (!u || !ok) throw new AppError("bad_credentials", 401);
    if (u.totp_on) await secondStep(c, u, b.code);
    await startSession(c, u.id, u.tenant_id);
    await auditRaw(c.env, u.tenant_id, u.id, "auth.login", null, null, c.req.header("cf-connecting-ip"));
    return c.json({ ok: true });
  })
  .post("/forgot", async (c) => {
    const b = await body(c, z.object({ email }));
    await limit(c);
    // الرد واحد سواء وُجد الحساب أم لا
    c.executionCtx.waitUntil((async () => {
      const u = await c.env.DB.prepare("SELECT id, locale FROM users WHERE email=?").bind(b.email).first<{ id: string; locale: string }>();
      if (u && !(await fresh(c, u.id, "reset_password", 60 * MINUTE)) && (await mailLeft(c, u.id, "reset"))) await sendMail(c.env, b.email, u.locale, "reset_password", await issueToken(c, u.id, "reset_password", 60 * MINUTE));
    })());
    return c.json({ ok: true });
  })
  // المفتاح يُشتق من البريد وكلمة المرور معاً، فصفحة التعيين تسأل عن بريد صاحب الرابط. لا يُستهلك الرابط هنا.
  .post("/reset/check", async (c) => {
    const b = await body(c, z.object({ token: z.string().max(100) }));
    await limit(c);
    const u = await c.env.DB.prepare("SELECT u.email FROM auth_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? AND t.purpose='reset_password' AND t.expires_at>?").bind(sha256(b.token), Date.now()).first<{ email: string }>();
    if (!u) throw new AppError("token_invalid", 400);
    return c.json(u);
  })
  .post("/reset", async (c) => {
    const b = await body(c, z.object({ token: z.string().max(100), password }));
    await limit(c);
    const uid = await consume(c, b.token, "reset_password");
    await c.env.DB.batch([
      c.env.DB.prepare(// بريد لم يؤكَّد قبل الآن: ربما سجّل به غير صاحبه وفعّل تحققه هو، فلا يبقى ما يقفل الحساب على صاحب البريد
        `UPDATE users SET password_hash=?, totp_secret=CASE WHEN email_verified_at IS NULL THEN NULL ELSE totp_secret END, recovery=CASE WHEN email_verified_at IS NULL THEN '[]' ELSE recovery END,
         totp_on=CASE WHEN email_verified_at IS NULL THEN 0 ELSE totp_on END, email_verified_at=COALESCE(email_verified_at,?) WHERE id=?`).bind(hashPassKey(c.env.TOKEN_KEY, b.password), Date.now(), uid),
      c.env.DB.prepare("DELETE FROM auth_tokens WHERE user_id=?").bind(uid),
      c.env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(uid),
      c.env.DB.prepare("DELETE FROM extensions WHERE user_id=?").bind(uid),
    ]);
    return c.json({ ok: true });
  })
  .post("/invite", async (c) => {
    const b = await body(c, z.object({ token: z.string().max(100) }));
    await limit(c);
    return c.json(await inviteOf(c, b.token));
  })
  .post("/join", async (c) => {
    const b = await body(c, z.object({ token: z.string().max(100), name: z.string().trim().min(2).max(100), password, locale: z.enum(["ar", "en"]).default("ar") }));
    await limit(c);
    const i = await inviteOf(c, b.token);
    if (await c.env.DB.prepare("SELECT 1 FROM users WHERE email=?").bind(i.email).first()) throw new AppError("email_taken", 409);
    const uid = id(), now = Date.now(), hash = hashPassKey(c.env.TOKEN_KEY, b.password), th = sha256(b.token);
    // وصول الرابط إلى البريد يثبت ملكيته. الشرط على الدعوة داخل المعاملة يمنع استخدامها مرتين.
    const r = await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO users (id,email,password_hash,name,locale,email_verified_at,created_at) SELECT ?,email,?,?,?,?,? FROM invites WHERE token_hash=? AND expires_at>?").bind(uid, hash, b.name, b.locale, now, now, th, now),
      c.env.DB.prepare("INSERT INTO memberships SELECT tenant_id,?,role FROM invites WHERE token_hash=? AND expires_at>?").bind(uid, th, now),
      c.env.DB.prepare("DELETE FROM invites WHERE token_hash=?").bind(th),
    ]);
    if (!r[1]!.meta.changes) throw new AppError("token_invalid", 400);
    await startSession(c, uid, i.tenantId);
    await auditRaw(c.env, i.tenantId, uid, "team.joined", uid);
    return c.json({ ok: true }, 201);
  });

export const account = new Hono<HonoEnv>()
  .get("/me", async (c) => {
    const a = c.get("auth");
    const r = await c.env.DB.prepare(
      `SELECT u.name, u.email, u.locale, u.email_verified_at, u.totp_on, t.name tname, t.kind, t.country, t.timezone, t.status
       FROM users u, tenants t WHERE u.id=? AND t.id=?`).bind(a.userId, a.tenantId).first<any>();
    const plan = await planOf(c.env, a.tenantId);
    return c.json<Me>({
      user: { id: a.userId, name: r.name, email: r.email, locale: r.locale, emailVerified: !!r.email_verified_at, twoFactor: !!r.totp_on },
      tenant: { id: a.tenantId, name: r.tname, kind: r.kind, country: r.country, timezone: r.timezone, status: r.status },
      role: a.role, platformAdmin: isPlatformAdmin(c.env, r),
      plan: { nameAr: plan.nameAr, nameEn: plan.nameEn, state: plan.state, endsAt: plan.endsAt, scheduling: plan.limits.scheduling },
    });
  })
  // يلزم الدخول بالحساب نفسه: من سجّل ببريد غيره لا يستفيد من ضغط صاحب البريد على الرابط
  .post("/auth/verify", async (c) => {
    const a = c.get("auth"), b = await body(c, z.object({ token: z.string().max(100) }));
    await consume(c, b.token, "verify_email", a.userId);
    await c.env.DB.prepare("UPDATE users SET email_verified_at=? WHERE id=?").bind(Date.now(), a.userId).run();
    return c.json({ ok: true });
  })
  .post("/auth/logout", async (c) => {
    await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(c.get("auth").sessionHash).run();
    deleteCookie(c, cookie(c), { path: "/", secure: secure(c) });
    return c.json({ ok: true });
  })
  .post("/auth/resend-verification", async (c) => {
    const a = c.get("auth");
    await limit(c, `verify:${a.userId}`);
    const u = await c.env.DB.prepare("SELECT email, locale, email_verified_at FROM users WHERE id=?").bind(a.userId).first<any>();
    if (!u.email_verified_at && !(await fresh(c, a.userId, "verify_email", 2 * DAY)) && (await mailLeft(c, a.userId, "verify"))) await sendMail(c.env, u.email, u.locale, "verify_email", await issueToken(c, a.userId, "verify_email", 2 * DAY));
    return c.json({ ok: true });
  })
  .patch("/me", async (c) => {
    const b = await body(c, z.object({ name: z.string().trim().min(2).max(100).optional(), locale: z.enum(["ar", "en"]).optional() }));
    await c.env.DB.prepare("UPDATE users SET name=COALESCE(?,name), locale=COALESCE(?,locale) WHERE id=?")
      .bind(b.name ?? null, b.locale ?? null, c.get("auth").userId).run();
    return c.json({ ok: true });
  })
  .post("/me/password", async (c) => {
    const a = c.get("auth");
    await limit(c, `pw:${a.userId}`);
    const b = await body(c, z.object({ current: z.string().max(200), password }));
    const u = await c.env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(a.userId).first<any>();
    if (!verifyPassKey(c.env.TOKEN_KEY, b.current, u.password_hash)) throw new AppError("wrong_password", 400);
    await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM auth_tokens WHERE user_id=? AND purpose='reset_password'").bind(a.userId),
      c.env.DB.prepare("UPDATE users SET password_hash=? WHERE id=?").bind(hashPassKey(c.env.TOKEN_KEY, b.password), a.userId),
      c.env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").bind(a.userId, a.sessionHash),
      c.env.DB.prepare("DELETE FROM extensions WHERE user_id=?").bind(a.userId),
    ]);
    await audit(c, "auth.password_changed");
    return c.json({ ok: true });
  })
  // ————— التحقق بخطوتين —————
  .post("/auth/2fa/setup", async (c) => {
    const a = c.get("auth");
    await limit(c, `pw:${a.userId}`);
    const u = await checkPassword(c, (await body(c, z.object({ password: z.string().max(200) }))).password);
    if (!u.email_verified_at) throw new AppError("email_unverified", 403);
    const secret = newSecret();
    const r = await c.env.DB.prepare("UPDATE users SET totp_secret=? WHERE id=? AND totp_on=0").bind(await encrypt(c.env.TOKEN_KEY, secret, totpContext(u.id)), u.id).run();
    if (!r.meta.changes) throw new AppError("two_factor_on", 409);
    return c.json({ secret, uri: `otpauth://totp/${encodeURIComponent(`RASEL:${u.email}`)}?secret=${secret}&issuer=RASEL` });
  })
  .post("/auth/2fa/enable", async (c) => {
    const a = c.get("auth"), b = await body(c, z.object({ code: z.string().max(40) }));
    const u = await c.env.DB.prepare("SELECT id, totp_secret, totp_on FROM users WHERE id=?").bind(a.userId).first<{ id: string; totp_secret: string | null; totp_on: number }>();
    if (u!.totp_on) throw new AppError("two_factor_on", 409);
    await secondStep(c, u!, b.code);
    const codes = newRecovery();
    const r = await c.env.DB.batch([
      c.env.DB.prepare("UPDATE users SET totp_on=1, recovery=? WHERE id=? AND totp_on=0 AND totp_secret=? AND email_verified_at IS NOT NULL").bind(JSON.stringify(codes.map(recoveryHash)), a.userId, u!.totp_secret),
      c.env.DB.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").bind(a.userId, a.sessionHash),
      c.env.DB.prepare("DELETE FROM extensions WHERE user_id=?").bind(a.userId),
    ]);
    if (!r[0]!.meta.changes) throw new AppError("two_factor_on", 409);
    await audit(c, "auth.2fa_on");
    return c.json({ codes });
  })
  .post("/auth/2fa/disable", async (c) => {
    const a = c.get("auth");
    await limit(c, `pw:${a.userId}`);
    const b = await body(c, z.object({ password: z.string().max(200), code: z.string().max(40) }));
    const u = await checkPassword(c, b.password);
    if (u.totp_on) await secondStep(c, u, b.code);
    await c.env.DB.prepare("UPDATE users SET totp_on=0, totp_secret=NULL, recovery='[]' WHERE id=?").bind(a.userId).run();
    await audit(c, "auth.2fa_off");
    return c.json({ ok: true });
  })
  .patch("/tenant", async (c) => {
    const a = need(c, "admin");
    const b = await body(c, z.object({
      name: z.string().trim().min(2).max(120), country: z.string().regex(/^[A-Z]{2}$/),
      timezone: z.string().max(60).refine((z) => { try { new Intl.DateTimeFormat("en", { timeZone: z }); return true; } catch { return false; } }),
    }));
    await c.env.DB.prepare("UPDATE tenants SET name=?, country=?, timezone=? WHERE id=?").bind(b.name, b.country, b.timezone, a.tenantId).run();
    await audit(c, "tenant.updated");
    return c.json({ ok: true });
  })
  .get("/audit", async (c) => {
    const a = need(c, "admin");
    const { results } = await c.env.DB.prepare(
      `SELECT l.id, l.action, l.created_at createdAt, u.name userName FROM audit_logs l LEFT JOIN users u ON u.id=l.user_id
       WHERE l.tenant_id=? ORDER BY l.created_at DESC LIMIT 100`).bind(a.tenantId).all();
    return c.json(results);
  })
  .post("/tenant/delete", async (c) => {
    const a = need(c, "owner");
    await limit(c, `del:${a.tenantId}`);
    const b = await body(c, z.object({ password: z.string().max(200) }));
    const u = await c.env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(a.userId).first<any>();
    if (!verifyPassKey(c.env.TOKEN_KEY, b.password, u.password_hash)) throw new AppError("wrong_password", 400);
    await purgeTenant(c.env, a.tenantId);
    deleteCookie(c, cookie(c), { path: "/", secure: secure(c) });
    return c.json({ ok: true });
  });
