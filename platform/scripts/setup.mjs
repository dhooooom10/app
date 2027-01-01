// تجهيز Cloudflare ونشر المنصة بأمر واحد. تكراره آمن: ما وُجد لا يُنشأ من جديد، ولا يُستبدل أي سر.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const FILE = "wrangler.jsonc", NAME = "rasel-platform";
const say = (s) => console.log(`\n▸ ${s}`);
const stop = (s) => { console.error(`\n✗ ${s}`); process.exit(1); };
function wrangler(args, { input, may } = {}) {
  const r = spawnSync("npx", ["wrangler", ...args], { encoding: "utf8", input, maxBuffer: 1 << 26 });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (r.status && !may?.test(out)) { console.error(out.trim()); stop(`توقف عند: wrangler ${args.join(" ")}`); }
  return { ok: !r.status, out, stdout: r.stdout ?? "" };
}
const json = (r) => { try { return JSON.parse(r.stdout.slice(r.stdout.search(/[[{]/))); } catch { return stop("رد غير متوقع من wrangler. لم يتغير شيء بعد هذه الخطوة."); } };
const config = () => readFileSync(FILE, "utf8");
const set = (key, value) => writeFileSync(FILE, config().replace(new RegExp(`("${key}":\\s*)"[^"]*"`), (_, k) => k + JSON.stringify(value)));
const valueOf = (key) => config().match(new RegExp(`"${key}":\\s*"([^"]*)"`))?.[1] ?? "";
const run = (cmd, args) => { if (spawnSync(cmd, args, { stdio: "inherit" }).status) stop(`فشل: ${cmd} ${args.join(" ")}`); };

say("التحقق من حساب Cloudflare");
if (/not authenticated/i.test(wrangler(["whoami"], { may: /./ }).out)) stop("سجّل الدخول أولاً بالأمر: npx wrangler login");

say("قاعدة البيانات");
const find = () => json(wrangler(["d1", "list", "--json"])).find((d) => d.name === "rasel")?.uuid;
let db = find();
if (!db) { wrangler(["d1", "create", "rasel"]); db = find(); }
if (!db) stop("لم تظهر قاعدة البيانات بعد إنشائها.");
set("database_id", db);

say("مساحة الملفات وقوائم الانتظار");
// R2 تحتاج تفعيلاً من اللوحة. دونها تُنشر المنصة بالرسائل النصية وحدها، وإعادة الأمر بعد التفعيل تضيفها.
const r2 = wrangler(["r2", "bucket", "create", "rasel-media"], { may: /already exists|already own|enable R2|10042|Authentication error/i });
const media = !/enable R2|10042|Authentication error/i.test(r2.out);
writeFileSync(FILE, config().replace(/^(\s*)(?:\/\/ )?("r2_buckets":)/m, (_, s, k) => `${s}${media ? "" : "// "}${k}`));
for (const q of ["rasel-webhooks", "rasel-webhooks-dlq"]) wrangler(["queues", "create", q], { may: /already (taken|exists)/i });

say("بناء الواجهة والنشر");
run("npm", ["run", "build"]);
if (!valueOf("MAIL_FROM")) set("MAIL_FROM", "RASEL <onboarding@resend.dev>"); // مرسل تجريبي: يصل إلى بريد صاحب حساب Resend فقط
wrangler(["d1", "migrations", "apply", "DB", "--remote"]);
const first = wrangler(["deploy"]);
if (valueOf("APP_URL") === "https://example.com") {
  const url = first.out.match(new RegExp(`https://${NAME}\\.[a-z0-9-]+\\.workers\\.dev`))?.[0];
  if (!url) stop(`نُشرت المنصة ولم يظهر عنوانها. اكتبه في APP_URL داخل ${FILE} ثم أعد هذا الأمر.`);
  set("APP_URL", url);
  wrangler(["deploy"]);
}

say("مفتاح تشفير رموز العملاء");
// استبداله يعطل كل ربط قائم، فلا نكتبه إلا إذا ثبت غيابه
const secrets = json(wrangler(["secret", "list", "--format", "json"])).map((s) => s.name);
if (!secrets.includes("TOKEN_KEY")) { wrangler(["secret", "put", "TOKEN_KEY"], { input: randomBytes(32).toString("base64") }); secrets.push("TOKEN_KEY"); }

const app = valueOf("APP_URL"), need = { PLATFORM_ADMINS: "بريدك", RESEND_API_KEY: "مفتاح Resend", META_APP_SECRET: "من تطبيق Meta", META_WEBHOOK_VERIFY_TOKEN: "نص عشوائي تختاره" };
console.log(`\n✓ المنصة تعمل: ${app}\n  عنوان Webhook لدى Meta: ${app}/webhooks/meta`);
if (!media) console.log("\n! خدمة R2 غير مفعّلة أو لا يشملها المفتاح، فالرسائل نصية فقط ورفع الصور والملفات متوقف. فعّلها من لوحة Cloudflare ثم أعد هذا الأمر.");
const left = Object.keys(need).filter((k) => !secrets.includes(k));
if (left.length) console.log(`\nبقي أن تضيف هذه الأسرار من لوحة Cloudflare: Workers ← ${NAME} ← Settings ← Variables and Secrets\n${left.map((k) => `  - ${k}: ${need[k]}`).join("\n")}`);
for (const k of ["META_APP_ID", "META_CONFIG_ID"]) if (!valueOf(k)) console.log(`  - ${k}: يُكتب في ${FILE} ثم يُعاد هذا الأمر`);
