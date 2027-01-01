// نشر ملفات الواجهة داخل العامل نفسه، لبيئة لا يمر منها رفع الملفات المنفصل (يحتاج رمزاً مؤقتاً في ترويسة يستبدلها الوسيط).
// الموارد هي نفسها. الفرق: كل ملف يُطلب يُحسب من 100,000 طلب يومي على الخطة المجانية، فالنشر المعتاد أوفر.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const OUT = ".embedded", TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
const files = readdirSync("dist", { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice("dist/".length)).filter((f) => f !== "_headers").sort();
if (!files.includes("index.html")) throw new Error("شغّل npm run build أولاً");
const rules = [];
for (const line of readFileSync("dist/_headers", "utf8").split("\n").filter((l) => l.trim())) {
  if (!/^\s/.test(line)) rules.push([line.trim().replace(/\*$/, ""), []]);
  else { const i = line.indexOf(":"); rules.at(-1)[1].push([line.slice(0, i).trim(), line.slice(i + 1).trim()]); }
}
const imports = [], map = [];
files.forEach((f, i) => {
  const type = TYPES[extname(f)];
  if (!type) throw new Error(`نوع ملف غير معروف: ${f}`);
  copyFileSync(join("dist", f), join(OUT, `${i}.bin`));
  imports.push(`import f${i} from "./${i}.bin";`);
  map.push(`  ${JSON.stringify(f === "index.html" ? "/" : `/${f}`)}: [f${i}, ${JSON.stringify(type)}, ${JSON.stringify(`"${createHash("sha256").update(readFileSync(join("dist", f))).digest("hex").slice(0, 32)}"`)}],`);
});
writeFileSync(join(OUT, "entry.js"), `import app from "../worker/index";
export { NumberSender } from "../worker/index";
${imports.join("\n")}
const FILES = {
${map.join("\n")}
};
const RULES = ${JSON.stringify(rules)};
function page(req) {
  const path = new URL(req.url).pathname;
  const headers = new Headers({ "cache-control": "public, max-age=0, must-revalidate" });
  const known = Object.hasOwn(FILES, path);
  for (const [at, list] of RULES) if (path.startsWith(at) && (at === "/" || known)) for (const [k, v] of list) headers.set(k, v);
  if (req.method !== "GET" && req.method !== "HEAD") return new Response(null, { status: 405, headers });
  // ملف من نسخة سابقة: 404 صريح بدلاً من صفحة HTML في مكان الكود
  if (!known && path.startsWith("/assets/")) return new Response(null, { status: 404, headers });
  const [body, type, etag] = FILES[known ? path : "/"];
  headers.set("content-type", type);
  headers.set("etag", etag);
  if ((req.headers.get("if-none-match") ?? "").split(",").some((t) => t.trim().replace(/^W\\//, "") === etag)) return new Response(null, { status: 304, headers });
  return new Response(req.method === "HEAD" ? null : body, { headers });
}
export default {
  ...app,
  fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (u.protocol === "http:" && u.hostname !== "localhost") { u.protocol = "https:"; return Response.redirect(u.href, 308); }
    return /^\\/(api|webhooks)\\//.test(u.pathname) ? app.fetch(req, env, ctx) : page(req);
  },
};
`);
// الإعداد نفسه دون تكرار: يتغير مدخل العامل ويُحذف قسم الملفات المنفصلة فقط
const source = readFileSync("wrangler.jsonc", "utf8");
const config = source.replace('"main": "worker/index.ts"', `"main": "${OUT}/entry.js"`).replace(/^ {2}"assets": \{[\s\S]*?^ {2}\},\n/m, "");
if (config.includes('"assets"') || !config.includes(`${OUT}/entry.js`)) throw new Error("تغيّر شكل wrangler.jsonc، راجع scripts/embed.mjs");
writeFileSync("wrangler.embedded.jsonc", config);
console.log(`✓ ${files.length} ملفاً داخل العامل`);
