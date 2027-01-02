// محاكي محلي لواجهة الفواتير المستضافة في Moyasar. للتطوير والاختبار فقط ولا يُنشر، ولا يطلب أي بيانات بطاقة.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

export function startMoyasar({ port = 4020, webhookUrl, key, secret, autoWebhook = true }) {
  const invoices = new Map();
  const state = { down: false, webhooks: autoWebhook, refundBreak: false, creates: 0 };
  const auth = "Basic " + Buffer.from(key + ":").toString("base64");
  async function hook(type, data) {
    if (!state.webhooks) return;
    const body = JSON.stringify({ id: randomUUID(), type, created_at: new Date().toISOString(), secret_token: secret, account_name: null, live: false, data });
    for (let i = 0; i < 4; i++) {
      const r = await fetch(webhookUrl, { method: "POST", headers: { "content-type": "application/json" }, body }).catch(() => null);
      if (r?.ok) return;
      await new Promise((x) => setTimeout(x, 500 * (i + 1)));
    }
  }
  async function pay(id, { ok = true, amount } = {}) {
    const i = invoices.get(id);
    const now = new Date().toISOString();
    const p = { id: randomUUID(), status: ok ? "paid" : "failed", amount: amount ?? i.amount, fee: 0, currency: i.currency, refunded: 0, refunded_at: null, captured: 0, voided_at: null, invoice_id: id, metadata: null, created_at: now, updated_at: now,
      source: { type: "creditcard", company: "mada", message: ok ? "APPROVED" : "INSUFFICIENT FUNDS" } };
    i.payments.push(p); if (ok) i.status = "paid"; i.updated_at = now;
    await hook(ok ? "payment_paid" : "payment_failed", p);
    return p;
  }
  const page = (i, note = "") => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>محاكي الدفع</title>
<body style="font:16px/1.7 Tahoma,sans-serif;max-width:26rem;margin:3rem auto;padding:0 1rem"><p style="background:#fff3cd;padding:.75rem 1rem;border-radius:8px"><b>محاكي محلي للتطوير.</b> هذه ليست صفحة Moyasar، ولا تُدخل فيها أي بطاقة.</p>
<h1 style="font-size:1.2rem">${i.description.replace(/</g, "&lt;")}</h1><p style="font-size:2rem;margin:0"><bdi dir="ltr">${(i.amount / 100).toFixed(2)} SAR</bdi></p>${note}
<form method="post" action="/pay/${i.id}">${["ok:دفع ناجح", "fail:دفع مرفوض"].map((b) => { const [v, t] = b.split(":"); return `<button name="r" value="${v}" style="display:block;width:100%;padding:1rem;margin:.5rem 0;font:inherit;cursor:pointer">${t}</button>`; }).join("")}</form><a href="${i.back_url}">رجوع إلى المنصة</a>`;

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`), chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString();
    const send = (o, st = 200) => { res.writeHead(st, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    const html = (h) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(h); };
    const m = url.pathname.match(/^\/pay\/(.+)$/);
    if (m) {
      const i = invoices.get(m[1]);
      if (!i) return send({}, 404);
      if (i.status !== "initiated") return html(page(i, `<p>حالة الفاتورة: ${i.status}</p>`));
      if (req.method === "GET") return html(page(i));
      const ok = raw.includes("r=ok"), done = pay(i.id, { ok });
      if (!ok) { await done; return html(page(i, "<p style='color:#b00020'>رُفضت العملية. يمكنك المحاولة مرة أخرى.</p>")); }
      res.writeHead(303, { location: i.success_url }); return res.end(); // التحويل قد يسبق الإشعار كما في الواقع
    }
    if (state.down) return send({ type: "api_error", message: "down" }, 503);
    if (req.headers.authorization !== auth) return send({ type: "authentication_error", message: "Invalid authorization credentials", errors: null }, 401);
    const b = raw ? JSON.parse(raw) : {}, now = new Date().toISOString();
    if (req.method === "POST" && url.pathname === "/v1/invoices") {
      if (!Number.isInteger(b.amount) || b.amount < 100 || !b.description) return send({ type: "invalid_request_error", message: "Validation Failed", errors: { amount: ["invalid"] } }, 400);
      const id = randomUUID(); state.creates++;
      invoices.set(id, { id, status: "initiated", amount: b.amount, currency: b.currency ?? "SAR", description: b.description, url: `http://localhost:${port}/pay/${id}`, callback_url: null, expired_at: b.expired_at ?? null, created_at: now, updated_at: now, back_url: b.back_url, success_url: b.success_url, payments: [], metadata: b.metadata ?? null });
      return send(invoices.get(id), 201);
    }
    const g = url.pathname.match(/^\/v1\/invoices\/([^/]+)(\/cancel)?$/);
    if (g) {
      const i = invoices.get(g[1]);
      if (!i) return send({ type: "record_not_found", message: "not found", errors: null }, 404);
      if (g[2] && state.cancelBreak) return send({ type: "rate_limit_error", message: "slow down" }, 429);
      if (g[2]) { if (i.status !== "initiated") return send({ type: "invalid_request_error", message: "cannot cancel" }, 400); i.status = "canceled"; }
      return send(i);
    }
    const f = url.pathname.match(/^\/v1\/payments\/([^/]+)\/refund$/);
    if (f && req.method === "POST") {
      const p = [...invoices.values()].flatMap((i) => i.payments).find((x) => x.id === f[1]);
      const n = b.amount ?? p?.amount;
      if (!p || !["paid", "refunded"].includes(p.status) || n > p.amount - p.refunded) return send({ type: "invalid_request_error", message: "cannot refund" }, 400);
      p.refunded += n; p.status = "refunded";
      hook("payment_refunded", p);
      return state.refundBreak ? send({ type: "api_error", message: "timeout" }, 500) : send(p);
    }
    send({ type: "record_not_found", message: "not found" }, 404);
  });
  return new Promise((r) => server.listen(port, () => r({ server, invoices, state, pay, close: () => server.close() })));
}
