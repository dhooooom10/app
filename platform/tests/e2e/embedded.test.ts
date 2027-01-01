import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { chromium } from "playwright";
import { until } from "../integration/harness";

const base = "http://localhost:8841", dir = mkdtempSync(join(tmpdir(), "rasel-embedded-"));
let p: ChildProcess, log = "";
beforeAll(async () => {
  const e = spawnSync(process.execPath, ["scripts/embed.mjs"], { encoding: "utf8" });
  expect(e.status, e.stderr).toBe(0);
  const m = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "DB", "--local", "--persist-to", dir], { encoding: "utf8" });
  expect(m.status, m.stderr).toBe(0);
  p = spawn("npx", ["wrangler", "dev", "--config", "wrangler.embedded.jsonc", "--port", "8841", "--inspector-port", "10841", "--persist-to", dir, "--show-interactive-dev-session=false", "--infer-origin-from-routes=false"], { detached: true });
  p.stdout!.on("data", (d) => (log += d)); p.stderr!.on("data", (d) => (log += d));
  await until(async () => (await fetch(`${base}/api/me`).catch(() => null))?.status === 401, 50_000).catch(() => { throw new Error(log); });
}, 60_000);
afterAll(() => { try { process.kill(-p.pid!); } catch { /* توقف */ } rmSync(dir, { recursive: true, force: true }); });

it("يقدّم كل ملفات الواجهة كما هي وبالترويسات نفسها", async () => {
  for (const f of readdirSync("dist/assets")) {
    const r = await fetch(`${base}/assets/${f}`);
    expect(r.status, f).toBe(200);
    expect(r.headers.get("cache-control")).toContain("immutable");
    expect(Buffer.from(await r.arrayBuffer()).equals(readFileSync(`dist/assets/${f}`)), f).toBe(true);
  }
  const home = await fetch(base), csp = /Content-Security-Policy: (.*)/.exec(readFileSync("dist/_headers", "utf8"))![1]!;
  expect(home.headers.get("content-security-policy")).toBe(csp);
  expect(home.headers.get("x-frame-options")).toBe("DENY");
  expect(home.headers.get("cache-control")).not.toContain("immutable");
  expect(await (await fetch(`${base}/app/campaigns`)).text()).toBe(await home.text());
  const gone = await fetch(`${base}/assets/old-123.js`);
  expect([gone.status, gone.headers.get("cache-control")?.includes("immutable")]).toEqual([404, false]);
  expect((await fetch(base, { headers: { "if-none-match": home.headers.get("etag")! } })).status).toBe(304);
  expect((await fetch(base, { method: "POST" })).status).toBe(405);
  expect((await fetch(`${base}/api/nope`)).headers.get("content-type")).toContain("json");
});

it("تفتح الصفحة في المتصفح بلا أخطاء", async () => {
  const b = await chromium.launch(), page = await b.newPage(), errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("/api/me")) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(base);
  await page.getByRole("heading", { level: 1 }).waitFor();
  expect(errors).toEqual([]);
  await b.close();
});
