// تشغيل محلي كامل بأمر واحد: محاكي Meta + قاعدة البيانات المحلية + الخادم + الواجهة.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { startSimulator } from "../mock/meta.mjs";
import { startAnthropic } from "../mock/anthropic.mjs";
import { startMoyasar } from "../mock/moyasar.mjs";

if (!existsSync(".dev.vars") || readFileSync(".dev.vars", "utf8").includes("REPLACE_WITH")) {
  writeFileSync(".dev.vars", readFileSync(".dev.vars.example", "utf8").replace("REPLACE_WITH_32_BYTES_BASE64", randomBytes(32).toString("base64")));
}
// ملف أُنشئ في إصدار أقدم: نضيف ما استجد من القيم الافتراضية دون المساس بما فيه
const have = readFileSync(".dev.vars", "utf8");
const added = readFileSync(".dev.vars.example", "utf8").split("\n").filter((l) => /^\w+=/.test(l) && !l.includes("REPLACE_WITH") && !l.startsWith("GRAPH_BASE_URL") && !new RegExp(`^${l.split("=")[0]}=`, "m").test(have));
// من يستخدم قيماً حقيقية يحذف عناوين المحاكيات عمداً، فلا نعيدها
const groups = [["MOYASAR_SECRET_KEY", /^(MOYASAR|PLATFORM)_/], ["ANTHROPIC_API_KEY", /^ANTHROPIC_/], ["SIGNUPS", /^SIGNUPS=/]].filter(([k]) => !have.includes(k));
const fresh = added.filter((l) => groups.some(([, re]) => re.test(l)));
if (fresh.length) writeFileSync(".dev.vars", `${have.trimEnd()}\n${fresh.join("\n")}\n`);
const vars = Object.fromEntries(readFileSync(".dev.vars", "utf8").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const run = (cmd, args) => spawn("npx", [cmd, ...args], { stdio: "inherit" });
mkdirSync(".wrangler", { recursive: true });
mkdirSync("dist", { recursive: true });
if (spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "DB", "--local"], { stdio: "inherit" }).status) process.exit(1);

if (vars.GRAPH_BASE_URL?.includes("localhost:4010")) {
  await startSimulator({ port: 4010, webhookUrl: "http://localhost:8787/webhooks/meta", appId: vars.META_APP_ID, secret: vars.META_APP_SECRET, stateFile: ".wrangler/sim-templates.json" });
  console.log("Meta simulator: http://localhost:4010");
}
if (vars.MOYASAR_BASE_URL?.includes("localhost:4020")) {
  await startMoyasar({ port: 4020, webhookUrl: "http://localhost:8787/webhooks/moyasar", key: vars.MOYASAR_SECRET_KEY, secret: vars.MOYASAR_WEBHOOK_SECRET });
  console.log("Moyasar simulator: http://localhost:4020");
}
if (vars.ANTHROPIC_BASE_URL?.includes("localhost:4030")) { await startAnthropic({ port: 4030 }); console.log("Assistant simulator: http://localhost:4030"); }
const kids = [run("vite", ["build", "--watch", "--mode", "development"]), run("wrangler", ["dev", "--port", "8787", "--infer-origin-from-routes=false"])];
// wrangler المحلي لا يطلق المؤقتات، فنستدعيها هنا كل دقيقة كما تفعل Cloudflare
setInterval(() => fetch("http://localhost:8787/cdn-cgi/handler/scheduled?cron=*+*+*+*+*").catch(() => {}), 60_000);
const stop = () => { kids.forEach((k) => k.kill()); process.exit(); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
console.log("\n  رَسِل يعمل على http://localhost:8787\n");
