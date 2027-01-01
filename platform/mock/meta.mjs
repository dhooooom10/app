// محاكي محلي لواجهات Meta المستخدمة في المنصة. للتطوير والاختبار فقط ولا يُنشر.
// يحاكي: Embedded Signup (نافذة مبسطة)، OAuth، القوالب واعتمادها، الأرقام، الإرسال، وإشعارات Webhook الموقّعة.
//
// سلوك المستلم حسب آخر 4 أرقام من جواله:
//   0001 غير موجود على واتساب (131026) | 0002 أوقف الرسائل التسويقية (131050) | 0003 حجب توزيع من Meta (131049)
//   0004 ضغط مؤقت ثم نجاح (130429)    | 0005 ينقطع الرد بعد قبول الرسالة      | غيرها: إرسال ثم تسليم ثم قراءة لنحو 70%
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

export function startSimulator({ port = 4010, webhookUrl, appId, secret, stateFile, approveAfter = 1500, statusDelay = 400 }) {
  const accounts = {
    "900100": { name: "مؤسسة تجريبية", phones: { "700100": { display_phone_number: "+966 55 000 1111", verified_name: "مؤسسة تجريبية" } } },
    "900200": { name: "جمعية تجريبية", phones: { "700200": { display_phone_number: "+966 55 000 2222", verified_name: "جمعية تجريبية" } } },
  };
  for (const a of Object.values(accounts)) for (const p of Object.values(a.phones)) Object.assign(p, { status: "PENDING", quality_rating: "GREEN", name_status: "APPROVED", whatsapp_business_manager_messaging_limit: "TIER_10K", is_on_biz_app: false });
  let templates = {};
  if (stateFile && existsSync(stateFile)) templates = JSON.parse(readFileSync(stateFile, "utf8"));
  const save = () => stateFile && writeFileSync(stateFile, JSON.stringify(templates));
  const files = []; // ما رُفع من ملفات
  const sent = []; // {to, phoneId, payload, at}
  const tries = new Map();
  let failNext = null; // {code, count}
  let latency = 0;

  const rid = (n = 12) => randomBytes(n).toString("hex");
  async function webhook(wabaId, field, value) {
    const body = JSON.stringify({ object: "whatsapp_business_account", entry: [{ id: wabaId, changes: [{ field, value }] }] });
    const sig = "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
    for (let i = 0; i < 5; i++) {
      const r = await fetch(webhookUrl, { method: "POST", headers: { "content-type": "application/json", "x-hub-signature-256": sig }, body }).catch(() => null);
      if (r?.ok) return true;
      await new Promise((r) => setTimeout(r, 300 * (i + 1)));
    }
    return false;
  }
  const outbox = new Map(); // تجميع الحالات كما تفعل Meta
  function status(wabaId, phoneId, s) {
    const k = `${wabaId}|${phoneId}`;
    if (!outbox.has(k)) { outbox.set(k, []); setTimeout(() => {
      const statuses = outbox.get(k); outbox.delete(k);
      webhook(wabaId, "messages", { messaging_product: "whatsapp", metadata: { phone_number_id: phoneId }, statuses });
    }, 150); }
    outbox.get(k).push({ timestamp: String(Math.floor(Date.now() / 1000)), ...s });
  }
  const wabaOf = (phoneId) => Object.keys(accounts).find((w) => accounts[w].phones[phoneId]);

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const chunks = []; for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const json = () => JSON.parse(raw.toString() || "{}");
    const send = (o, st = 200) => { res.writeHead(st, { "content-type": "application/json", "access-control-allow-origin": "*" }); res.end(JSON.stringify(o)); };
    const err = (code, message, st = 400, details) => send({ error: { code, message, ...(details && { error_data: { details } }) } }, st);

    if (url.pathname === "/dialog") {
      const target = JSON.stringify(url.searchParams.get("origin") ?? "");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(`<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>محاكي محلي</title><body style="font:16px/1.7 Tahoma,sans-serif;max-width:26rem;margin:3rem auto;padding:0 1rem">
<p style="background:#fff3cd;padding:.75rem 1rem;border-radius:8px"><b>محاكي محلي للتطوير.</b> هذه ليست نافذة Meta ولا تطلب أي بيانات دخول.</p><h1 style="font-size:1.2rem">اختر حساباً تجريبياً</h1>
${Object.entries(accounts).map(([w, a]) => `<button data-w="${w}" data-p="${Object.keys(a.phones)[0]}" style="display:block;width:100%;text-align:start;padding:1rem;margin:.5rem 0;font:inherit;cursor:pointer">${a.name}<br><bdi dir="ltr">${Object.values(a.phones)[0].display_phone_number}</bdi></button>`).join("")}
<button id="x" style="font:inherit;padding:.5rem 1rem">إلغاء</button><script>
const o=${target};const s=(m)=>{opener&&opener.postMessage(m,o);window.close()};
document.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>s({simulator:true,code:"code_"+b.dataset.w,wabaId:b.dataset.w,phoneNumberId:b.dataset.p,businessId:"800"+b.dataset.w.slice(3)}));
document.getElementById("x").onclick=()=>s({simulator:true,cancel:true});</script>`);
    }
    if (url.pathname === "/_sim") {
      if (req.method === "GET") return send({ sent, templates, accounts });
      const b = json();
      if (b.phone) Object.assign(accounts[wabaOf(b.phone.id)].phones[b.phone.id], b.phone.set);
      if (b.pricing) accounts[b.pricing.wabaId].pricing = b.pricing.points;
      if ("failNext" in b) failNext = b.failNext;
      if ("latency" in b) latency = b.latency;
      if (b.webhook) await webhook(b.webhook.wabaId, b.webhook.field, b.webhook.value);
      return send({ ok: true });
    }

    const path = url.pathname.split("/").slice(2).join("/"); // دون رقم الإصدار
    if (path === "oauth/access_token") {
      const code = url.searchParams.get("code") ?? "";
      if (url.searchParams.get("client_secret") !== secret || !code.startsWith("code_")) return err(100, "Invalid verification code");
      return send({ access_token: "tok_" + code.slice(5), token_type: "bearer" });
    }
    if (path === "debug_token") {
      const t = url.searchParams.get("input_token");
      if (url.searchParams.get("access_token") !== `${appId}|${secret}`) return err(190, "bad app token", 401);
      const target_ids = [t.slice(4)];
      return send({ data: { app_id: appId, is_valid: true, expires_at: Math.floor(Date.now() / 1000) + 60 * 86400, granular_scopes: [{ scope: "whatsapp_business_management", target_ids }, { scope: "whatsapp_business_messaging", target_ids }] } });
    }
    const auth = req.headers.authorization ?? "";
    const granted = auth.replace(/^(Bearer|OAuth) tok_/, "");
    if (!accounts[granted]) return err(190, "Invalid OAuth access token", 401);
    if (path.endsWith("/uploads")) return send({ id: "upload:" + rid() });
    if (path.startsWith("upload:")) files.push({ via: "example", bytes: raw });
    if (path.startsWith("upload:")) return raw.length ? send({ h: "4::" + rid() }) : err(100, "empty upload");

    const [node, edge] = path.split("/");
    const waba = accounts[node] ? node : wabaOf(node);
    if (waba !== granted) return err(100, "Unsupported request: object does not exist or missing permissions");
    const acc = accounts[waba];

    if (accounts[node]) {
      const f = url.searchParams.get("fields") ?? "";
      if (!edge && f.includes("pricing_analytics")) {
        if (acc.pricing === "error") return err(200, "Permissions error", 403);
        return send({ id: node, currency: "SAR", pricing_analytics: { data: [{ data_points: acc.pricing ?? [] }] } });
      }
      if (!edge) return send({ id: node, name: acc.name });
      if (edge === "phone_numbers") return send({ data: Object.entries(acc.phones).map(([id, p]) => ({ id, ...p })) });
      if (edge === "subscribed_apps") return send({ success: true });
      if (edge === "message_templates") {
        templates[node] ??= [];
        if (req.method === "GET") return send({ data: templates[node] });
        const b = json();
        const bodyText = b.components?.find((c) => c.type === "BODY")?.text ?? "";
        if (!/^[a-z0-9_]{1,512}$/.test(b.name)) return err(100, "Invalid template name");
        if (/^\{\{|\}\}$/.test(bodyText)) return err(100, "Variables cannot be at the start or end of the template");
        const vars = [...bodyText.matchAll(/\{\{(.*?)\}\}/g)].map((m) => m[1]);
        const ex = b.components.find((c) => c.type === "BODY").example?.body_text_named_params ?? [];
        if (vars.some((v) => !ex.find((e) => e.param_name === v && e.example))) return err(100, "Missing examples");
        const t = { ...b, id: String(Date.now()) + Math.floor(Math.random() * 1000), status: "PENDING" };
        templates[node].push(t); save();
        setTimeout(() => {
          const bad = bodyText.includes("[رفض]");
          t.status = bad ? "REJECTED" : "APPROVED"; if (bad) t.rejected_reason = "PROMOTIONAL"; save();
          webhook(node, "message_template_status_update", { event: t.status, message_template_id: Number(t.id), message_template_name: t.name, message_template_language: t.language, reason: bad ? "PROMOTIONAL" : "NONE", message_template_category: t.category });
        }, approveAfter);
        return send({ id: t.id, status: "PENDING", category: t.category });
      }
    }
    const phone = acc.phones[node];
    if (!phone) return err(100, "unknown object");
    if (!edge) return send({ id: node, ...phone });
    if (edge === "register") { if (!/^\d{6}$/.test(json().pin)) return err(100, "pin"); phone.status = "CONNECTED"; return send({ success: true }); }
    if (edge === "media") {
      const f = await new Response(raw, { headers: { "content-type": req.headers["content-type"] ?? "" } }).formData().catch(() => null), file = f?.get("file");
      if (f?.get("messaging_product") !== "whatsapp" || !file?.size || file.type !== f.get("type")) return err(100, "invalid media upload");
      files.push({ via: "media", name: file.name, type: file.type, bytes: Buffer.from(await file.arrayBuffer()) });
    }
    if (edge === "media") return send({ id: "media" + rid(6) });
    if (edge === "messages") {
      if (latency) await new Promise((r) => setTimeout(r, latency));
      if (phone.status !== "CONNECTED") return err(133010, "Phone number not registered");
      const b = json();
      if (failNext) { const f = failNext; if (--f.count <= 0) failNext = null; return err(f.code, "simulated", 400, "simulated error " + f.code); }
      const t = (templates[node === undefined ? "" : waba] ?? []).find((x) => x.name === b.template?.name && x.language === b.template?.language?.code);
      if (!t || t.status !== "APPROVED") return err(132001, "Template does not exist in the translation");
      const need = [...(t.components.find((c) => c.type === "BODY")?.text ?? "").matchAll(/\{\{(.*?)\}\}/g)].map((m) => m[1]);
      const got = b.template.components?.find((c) => c.type === "body")?.parameters ?? [];
      if (new Set(need).size !== got.length || got.some((p) => !need.includes(p.parameter_name) || !p.text || /\n/.test(p.text))) return err(132000, "Number of parameters does not match");
      const text = (t.components.find((c) => c.type === "BODY")?.text ?? "").replace(/\{\{(.*?)\}\}/g, (_, k) => got.find((p) => p.parameter_name === k).text);
      if (text.length > 1024) return err(132005, "Translated text too long");
      if (text.includes("[معيب]")) return err(131009, "Parameter value is not valid");
      const end = b.to.slice(-4), id = "wamid." + rid(16), key = b.biz_opaque_callback_data;
      const n = (tries.get(key) ?? 0) + 1; tries.set(key, n);
      if (end === "0004" && n === 1) return err(130429, "Rate limit hit");
      if (end === "0002") return err(131050, "User has stopped marketing messages");
      sent.push({ to: b.to, phoneId: node, payload: b, at: Date.now() });
      const st = (s, d, extra) => setTimeout(() => status(waba, node, { id, status: s, recipient_id: b.to, biz_opaque_callback_data: key, ...extra }), d);
      if (end === "0001") st("failed", statusDelay, { errors: [{ code: 131026, title: "Message undeliverable", error_data: { details: "Message Undeliverable." } }] });
      else if (end === "0003") st("failed", statusDelay, { errors: [{ code: 131049, title: "Not delivered to maintain healthy ecosystem engagement" }] });
      else {
        st("sent", statusDelay); st("delivered", statusDelay * 2);
        if (Number(end) % 10 < 7) st("read", statusDelay * 4);
      }
      if (end === "0005") return req.socket.destroy();
      return send({ messaging_product: "whatsapp", contacts: [{ input: b.to, wa_id: b.to }], messages: [{ id, message_status: "accepted" }] });
    }
    err(100, "unsupported in simulator: " + path);
  });
  return new Promise((ok) => server.listen(port, () => ok({ server, sent, files, close: () => server.close() })));
}
