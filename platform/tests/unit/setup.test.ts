import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, expect, it } from "vitest";

// wrangler وهمي يحفظ حالته في ملف، فنختبر ترتيب الخطوات وأمان التكرار دون حساب حقيقي
const FAKE = `#!/usr/bin/env node
const fs=require("fs"),a=process.argv.slice(3).join(" "),S=process.env.FAKE_STATE,s=JSON.parse(fs.readFileSync(S));s.calls.push(a);
let out="",code=0;const input=a.startsWith("secret put")?fs.readFileSync(0,"utf8"):"";
if(a==="whoami")out=s.loggedOut?"You are not authenticated.":"ok";
else if(a==="d1 list --json")out=JSON.stringify(s.db?[{name:"rasel",uuid:s.db}]:[]);
else if(a==="d1 create rasel")s.db="11111111-2222-3333-4444-555555555555";
else if(a.startsWith("r2 ")&&s.noR2){out=s.noR2==="auth"?"Authentication error [code: 10000]":"Please enable R2 through the Cloudflare Dashboard. [code: 10042]";code=1}
else if(/ create /.test(a)){if(s.made.includes(a)){out="already exists";code=1}else s.made.push(a)}
else if(a==="deploy")out="Deployed\\n  https://rasel-platform.demo-1.workers.dev";
else if(a.startsWith("secret list")){if(s.listFails){out="[ERROR] 500";code=1}else out=JSON.stringify(s.secrets.map(name=>({name})))}
else if(a.startsWith("secret put")){s.secrets.push(a.split(" ")[2]);s.key=input}
fs.writeFileSync(S,JSON.stringify(s));console.log(out);process.exit(code)`;
let dir = "";
afterEach(() => rmSync(dir, { recursive: true, force: true }));
function rig(over: Record<string, unknown> = {}, domain = false) {
  dir = mkdtempSync(join(tmpdir(), "rasel-setup-"));
  mkdirSync(join(dir, "bin"));
  for (const [n, t] of [["npx", FAKE], ["npm", "#!/bin/sh\nexit 0"]] as const) { writeFileSync(join(dir, "bin", n), t); chmodSync(join(dir, "bin", n), 0o755); }
  const own = readFileSync("wrangler.jsonc", "utf8").replace(/\/\/ ("r2_buckets":)/, "$1");
  writeFileSync(join(dir, "wrangler.jsonc"), domain ? own : own.replace(/"APP_URL": "[^"]*"/, '"APP_URL": "https://example.com"'));
  const state = join(dir, "state.json"), read = () => JSON.parse(readFileSync(state, "utf8"));
  writeFileSync(state, JSON.stringify({ calls: [], made: [], secrets: [], ...over }));
  const run = () => spawnSync(process.execPath, [resolve("scripts/setup.mjs")], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: `${join(dir, "bin")}:${process.env.PATH}`, FAKE_STATE: state } });
  const set = (x: object) => writeFileSync(state, JSON.stringify({ ...read(), ...x }));
  return { run, read, set, config: () => readFileSync(join(dir, "wrangler.jsonc"), "utf8") };
}
it("ينشئ الموارد وينشر، والتكرار لا يستبدل شيئاً", () => {
  const r = rig(), one = r.run(), key = r.read().key;
  expect(one.status, one.stderr).toBe(0);
  expect(r.config()).toContain('"database_id": "11111111-2222-3333-4444-555555555555"');
  expect(r.config()).toContain('"APP_URL": "https://rasel-platform.demo-1.workers.dev"');
  expect(Buffer.from(key, "base64")).toHaveLength(32);
  expect(one.stdout + one.stderr).not.toContain(key);
  const before = r.config(), two = r.run();
  expect(two.status, two.stderr).toBe(0);
  expect(r.config()).toBe(before); expect(r.read().key).toBe(key);
  expect(r.read().calls.filter((c: string) => c === "d1 create rasel")).toHaveLength(1);
});
it("دون R2 ينشر بالرسائل النصية، وبعد تفعيلها يعيدها", () => {
  const r = rig({ noR2: true }), had = r.config().match(/^.*"r2_buckets".*$/m)![0], one = r.run();
  expect(one.status, one.stderr).toBe(0);
  expect(one.stdout).toContain("R2 غير مفعّلة");
  expect(r.config()).toMatch(/^\s*\/\/ "r2_buckets"/m); expect(r.read().calls).toContain("deploy");
  r.set({ noR2: false }); expect(r.run().status).toBe(0);
  expect(r.config().match(/^.*"r2_buckets".*$/m)![0]).toBe(had);
});
it("مفتاح بلا صلاحية R2 لا يوقف النشر", () => {
  const r = rig({ noR2: "auth" }), one = r.run();
  expect(one.status, one.stderr).toBe(0); expect(r.read().calls).toContain("deploy");
});
it("لا يكتب مفتاح التشفير إذا تعذر التأكد من غيابه", () => {
  const r = rig({ listFails: true });
  expect(r.run().status).toBe(1); expect(r.read().key).toBeUndefined();
});
it("يتوقف قبل أي تغيير دون تسجيل دخول", () => {
  const r = rig({ loggedOut: true });
  expect(r.run().status).toBe(1); expect(r.read().calls).toEqual(["whoami"]);
});
it("النطاق المكتوب يبقى كما هو، والنشر لا يمس إلا النطاق الفرعي", () => {
  const r = rig({}, true), out = r.run();
  expect(out.status, out.stderr).toBe(0);
  expect(out.stdout).toContain("https://rasil.artmimi.app/webhooks/meta");
  expect(r.read().calls.filter((c: string) => c === "deploy")).toHaveLength(1);
  const routes = r.config().match(/"routes": (\[.*\])/)![1]!;
  expect(JSON.parse(routes)).toEqual([{ pattern: "rasil.artmimi.app", custom_domain: true }]);
  expect(r.config()).toContain('"workers_dev": false');
});
