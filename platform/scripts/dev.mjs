// تشغيل محلي كامل بأمر واحد: محاكي Meta + قاعدة البيانات المحلية + الخادم + الواجهة.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { startSimulator } from "../mock/meta.mjs";

if (!existsSync(".dev.vars") || readFileSync(".dev.vars", "utf8").includes("REPLACE_WITH")) {
  writeFileSync(".dev.vars", readFileSync(".dev.vars.example", "utf8").replace("REPLACE_WITH_32_BYTES_BASE64", randomBytes(32).toString("base64")));
}
const vars = Object.fromEntries(readFileSync(".dev.vars", "utf8").split("\n").filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const run = (cmd, args) => spawn("npx", [cmd, ...args], { stdio: "inherit" });
mkdirSync(".wrangler", { recursive: true });
mkdirSync("dist", { recursive: true });
if (spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "DB", "--local"], { stdio: "inherit" }).status) process.exit(1);

if (vars.GRAPH_BASE_URL?.includes("localhost:4010")) {
  await startSimulator({ port: 4010, webhookUrl: "http://localhost:8787/webhooks/meta", appId: vars.META_APP_ID, secret: vars.META_APP_SECRET, stateFile: ".wrangler/sim-templates.json" });
  console.log("Meta simulator: http://localhost:4010");
}
const kids = [run("vite", ["build", "--watch", "--mode", "development"]), run("wrangler", ["dev", "--port", "8787"])];
// wrangler المحلي لا يطلق المؤقتات، فنستدعيها هنا كل دقيقة كما تفعل Cloudflare
setInterval(() => fetch("http://localhost:8787/cdn-cgi/handler/scheduled?cron=*+*+*+*+*").catch(() => {}), 60_000);
const stop = () => { kids.forEach((k) => k.kill()); process.exit(); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
console.log("\n  نداء يعمل على http://localhost:8787\n");
