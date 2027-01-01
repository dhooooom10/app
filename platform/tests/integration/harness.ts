import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHmac, scryptSync } from "node:crypto";
// @ts-expect-error ملف JS للتطوير
import { startSimulator } from "../../mock/meta.mjs";
// @ts-expect-error ملف JS للتطوير
import { startAnthropic } from "../../mock/anthropic.mjs";
// @ts-expect-error ملف JS للتطوير
import { startMoyasar } from "../../mock/moyasar.mjs";

export const SECRET = "test-secret";
export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export async function until<T>(f: () => Promise<T | false | null | undefined>, ms = 30_000, every = 250): Promise<T> {
  const end = Date.now() + ms;
  for (;;) { const v = await f(); if (v) return v; if (Date.now() > end) throw new Error("timeout waiting for condition"); await wait(every); }
}

/** نظير src/lib/password.ts بتنفيذ Node الأصلي. */
export const passKey = (email: string, pw: string) => scryptSync(pw.normalize("NFKC"), `rasel:v1:${email.trim().toLowerCase()}`, 32, { N: 16384, r: 8, p: 5 }).toString("base64url");

/** إعداد النشر نفسه ومعه R2 دائماً: قد تكون موقوفة في الحساب، لكن الملفات تبقى مختبرة. */
function testConfig() {
  const file = "wrangler.test.jsonc", text = readFileSync("wrangler.jsonc", "utf8").replace(/\/\/ ("r2_buckets":)/, "$1");
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
  return file;
}

/** خادم wrangler حقيقي (workerd + D1 + R2 + Queues + DO) بقاعدة بيانات مؤقتة، ومحاكي Meta بجانبه. */
/** limits: حدود الباقة المجانية في هذا الاختبار؛ واسعة ما لم يكن الاختبار عن الحدود نفسها. */
export async function boot(port: number, opts: { realLimits?: boolean; invited?: string; paid?: boolean; dailyWrites?: string } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "rasel-"));
  const base = `http://localhost:${port}`, graph = `http://localhost:${port + 1000}`;
  const sql = (q: string) => {
    const r = spawnSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--persist-to", dir, "--json", "--command", q], { encoding: "utf8" });
    if (r.status) throw new Error(r.stderr + r.stdout);
    return JSON.parse(r.stdout)[0].results as any[];
  };
  const m = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "DB", "--local", "--persist-to", dir], { encoding: "utf8" });
  if (m.status) throw new Error(m.stderr + m.stdout);
  if (!opts.realLimits) sql(`UPDATE plans SET limits='{"users":5,"numbers":2,"contacts":25000,"messages_per_month":20000,"campaigns_per_month":null,"storage_mb":200,"scheduling":true}' WHERE id='early'`);
  const sim = await startSimulator({ port: port + 1000, webhookUrl: `${base}/webhooks/meta`, appId: "1", secret: SECRET, approveAfter: 200, statusDelay: 150 });
  const pay = await startMoyasar({ port: port + 3000, webhookUrl: `${base}/webhooks/moyasar`, key: "sk_test_x", secret: SECRET });
  const ai = await startAnthropic({ port: port + 4000 });
  const admin = `owner-${port}@example.test`;
  const vars = { ...(opts.invited ? { SIGNUPS: "invited", SIGNUP_EMAILS: opts.invited } : { SIGNUPS: "open" }), CLOUDFLARE_PLAN: opts.paid ? "paid" : "free", DAILY_WRITES: opts.dailyWrites ?? "85000", ANTHROPIC_BASE_URL: `http://localhost:${port + 4000}`, ANTHROPIC_API_KEY: "sim", MOYASAR_BASE_URL: `http://localhost:${port + 3000}/v1`, MOYASAR_SECRET_KEY: "sk_test_x", MOYASAR_WEBHOOK_SECRET: SECRET, PLATFORM_ADMINS: admin, APP_URL: base, META_APP_ID: "1", META_CONFIG_ID: "2", META_APP_SECRET: SECRET, META_WEBHOOK_VERIFY_TOKEN: "vt", GRAPH_BASE_URL: graph, TOKEN_KEY: Buffer.alloc(32, 9).toString("base64") };
  let log = "";
  const p: ChildProcess = spawn("npx", ["wrangler", "dev", "--config", testConfig(), "--port", String(port), "--inspector-port", String(port + 2000), "--persist-to", dir, "--show-interactive-dev-session=false", "--infer-origin-from-routes=false",
    ...Object.entries(vars).flatMap(([k, v]) => ["--var", `${k}:${v}`])], { detached: true });
  p.stdout!.on("data", (d) => (log += d)); p.stderr!.on("data", (d) => (log += d));
  await until(async () => (await fetch(`${base}/api/me`).catch(() => null))?.status === 401, 50_000).catch(() => { throw new Error(log); });

  let ips = 0;
  const client = () => {
    const ip = `10.0.0.${++ips}`; // محدّد المعدل يعمل لكل عنوان
    let cookie = "", mail = "";
    const send = async (method: string, path: string, data?: unknown, headers: Record<string, string> = {}) => {
      const raw = data instanceof Uint8Array;
      const r = await fetch(base + path, {
        method, headers: { origin: base, cookie, ...(data !== undefined && !raw && { "content-type": "application/json" }), "cf-connecting-ip": ip, ...headers },
        body: data === undefined ? undefined : raw ? (data as any) : JSON.stringify(data),
      });
      const set = r.headers.get("set-cookie"); if (set) cookie = set.split(";")[0]!;
      const text = await r.text(); let json: any = null; try { json = JSON.parse(text); } catch { /* نص */ }
      return { status: r.status, json, text, headers: r.headers };
    };
    // كما يفعل المتصفح: كلمة المرور تُشتق قبل الإرسال، وصاحب الرابط يُعرف من الرابط
    const call = async (method: string, path: string, data?: any, headers?: Record<string, string>) => {
      if (typeof data?.password !== "string") return send(method, path, data, headers);
      if (data.email) mail = data.email;
      if (data.token) mail = (await send("POST", path.endsWith("/join") ? "/api/auth/invite" : "/api/auth/reset/check", { token: data.token })).json?.email ?? "";
      return send(method, path, { ...data, password: passKey(mail, data.password), ...(data.current && { current: passKey(mail, data.current) }) }, headers);
    };
    return { cookie: () => cookie, get: (p: string) => call("GET", p), post: (p: string, d: unknown = {}, h?: Record<string, string>) => call("POST", p, d, h), put: (p: string, d: unknown) => call("PUT", p, d), del: (p: string) => call("DELETE", p), call };
  };
  let n = 0;
  const signup = async (org: string, as?: string) => {
    const c = client(); const email = as ?? `u${n + 1}-${port}@example.test`; n++;
    const r = await c.post("/api/auth/register", { name: "مستخدم اختبار", org, email, password: "correct horse battery", kind: "company", locale: "ar" });
    if (r.status !== 201) throw new Error(r.text);
    const token = await until(async () => [...log.matchAll(/\[mail:verify_email\] \S*token=(\S+)/g)][n - 1]?.[1]);
    const v = await c.post("/api/auth/verify", { token });
    if (v.status !== 200) throw new Error(v.text);
    return Object.assign(c, { email });
  };
  const hook = (payload: unknown, secret = SECRET) => {
    const body = JSON.stringify(payload);
    return fetch(`${base}/webhooks/meta`, { method: "POST", body, headers: { "x-hub-signature-256": "sha256=" + createHmac("sha256", secret).update(body).digest("hex") } });
  };
  return {
    base, graph, sim, pay, ai, admin, sql, client, signup, hook, log: () => log,
    cron: () => fetch(`${base}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*`),
    simctl: (b: unknown) => fetch(`${graph}/_sim`, { method: "POST", body: JSON.stringify(b) }),
    stop: () => { try { process.kill(-p.pid!); } catch { /* انتهى */ } sim.server.closeAllConnections(); sim.close(); pay.server.closeAllConnections(); pay.close(); ai.server.closeAllConnections(); ai.close(); rmSync(dir, { recursive: true, force: true }); },
  };
}
export type Rig = Awaited<ReturnType<typeof boot>>;
export type Client = Awaited<ReturnType<Rig["signup"]>>;

export const BODY = { title: "دعوة", language: "ar", category: "MARKETING", headerType: "NONE", headerText: "", headerMediaId: null, body: "مرحباً {{name}}، ندعوك لحضور الافتتاح يوم {{date}} في الرياض.", footer: "", buttons: [{ type: "QUICK_REPLY", text: "إيقاف الرسائل" }], examples: { name: "سارة", date: "الأحد" } };

export async function connect(c: Client, waba = "900100") {
  const r = await c.post("/api/whatsapp/connect", { code: `code_${waba}`, wabaId: waba, phoneNumberId: "7" + waba.slice(1), businessId: "8" + waba.slice(1) });
  if (r.status !== 200) throw new Error(r.text);
  return (await c.get("/api/whatsapp/accounts")).json[0];
}
export async function approvedTemplate(c: Client, accountId: string, over: object = {}) {
  const { json } = await c.post("/api/templates", { ...BODY, ...over });
  const s = await c.post(`/api/templates/${json.id}/submit`, { accountId });
  if (s.status !== 200) throw new Error(s.text);
  await until(async () => (await c.get(`/api/templates/${json.id}`)).json.status === "APPROVED");
  return json.id as string;
}
export async function importRows(c: Client, phones: string[], opts: { consent?: boolean; group?: string; fields?: Record<string, string> } = {}) {
  const imp = await c.post("/api/imports", { fileName: "ملف.xlsx", newGroup: opts.group ?? "المدعوون", consent: opts.consent === false ? null : { source: "نموذج التسجيل", at: Date.now() - 1000 } });
  const sum = { created: 0, updated: 0, invalid: 0 };
  for (let i = 0; i < phones.length; i += imp.json.batch) {
    const r = await c.post(`/api/imports/${imp.json.id}/rows`, { rows: phones.slice(i, i + imp.json.batch).map((phone, j) => ({ phone, name: `مستلم ${i + j}`, fields: opts.fields ?? { "الموعد": "الأحد" } })) });
    if (r.status !== 200) throw new Error(r.text);
    for (const k of ["created", "updated", "invalid"] as const) sum[k] += r.json[k];
  }
  return { ...sum, groupId: imp.json.groupId as string };
}
export const campaign = (over: object) => ({
  name: "حملة", description: "", numberId: null, templateId: null, headerMediaId: null, audience: { type: "none" },
  varMap: { name: { type: "field", key: "name", fallback: "ضيفنا" }, date: { type: "field", key: "الموعد", fallback: "الأحد" } }, isTest: false, rate: 25, timezone: "Asia/Riyadh", scheduledAt: null, ...over,
});
export const phones = (n: number, start = 0) => Array.from({ length: n }, (_, i) => "05" + String(50_000_006 + (start + i) * 10));
