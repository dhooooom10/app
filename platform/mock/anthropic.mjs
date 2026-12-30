// محاكي محلي لمساعد الكتابة. للتطوير والاختبار فقط ولا يُنشر. يعيد نصوصاً ثابتة ولا يقيس جودة النموذج الحقيقي.
// كلمات في الهدف تغيّر الرد: [عطل] خطأ خادم، [رفض] امتناع، [مخالف] نص لا تقبله Meta، [بطيء] تأخير
import { createServer } from "node:http";

const AR = {
  title: "دعوة افتتاح الفرع الجديد",
  professional: "مرحباً {{name}}،\n\nيسرّنا دعوتكم لحضور افتتاح فرعنا الجديد يوم {{date}} في {{location}}. تعرّفوا على خدماتنا عن قرب والتقوا بفريقنا.\n\nأكّدوا حضوركم بالضغط على الزر أدناه، ونسعد باستقبالكم 🌟",
  short: "مرحباً {{name}}، ندعوكم لافتتاح فرعنا الجديد يوم {{date}} في {{location}}. هل نتوقع حضوركم؟",
  formal: "السادة {{name}} المحترمين،\n\nتحية طيبة وبعد، يشرّفنا دعوتكم لحضور حفل افتتاح فرعنا الجديد، المقرر إقامته يوم {{date}} في {{location}}.\n\nنأمل التكرم بتأكيد الحضور عبر الزر أدناه، وتفضلوا بقبول فائق التقدير.",
  variables: [{ name: "name", example: "نورة" }, { name: "date", example: "الأحد 7 مساءً" }, { name: "location", example: "حي العليا، الرياض" }], buttons: ["سأحضر", "أعتذر"],
};
const EN = {
  title: "New branch opening",
  professional: "Hello {{name}},\n\nWe'd love to see you at the opening of our new branch on {{date}} at {{location}}. Meet the team and see what we offer.\n\nTap below to let us know you're coming 🌟",
  short: "Hello {{name}}, our new branch opens on {{date}} at {{location}}. Will you join us?",
  formal: "Dear {{name}},\n\nWe are pleased to invite you to the opening of our new branch, to be held on {{date}} at {{location}}.\n\nKindly confirm your attendance using the button below. We look forward to welcoming you.",
  variables: [{ name: "name", example: "Noura" }, { name: "date", example: "Sunday 7 PM" }, { name: "location", example: "Olaya, Riyadh" }], buttons: ["I'll be there", "Can't make it"],
};
export function startAnthropic({ port = 4030 }) {
  const calls = [];
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const b = JSON.parse(Buffer.concat(chunks).toString() || "{}"), text = JSON.stringify(b.messages ?? "");
    const send = (o, st = 200) => { res.writeHead(st, { "content-type": "application/json" }); res.end(JSON.stringify(o)); };
    if (new URL(req.url, "http://x").pathname !== "/v1/messages" || !req.headers.authorization) return send({ type: "error", error: { type: "not_found_error", message: "not found" } }, 404);
    calls.push(b);
    if (text.includes("[عطل]")) return send({ type: "error", error: { type: "api_error", message: "simulated" } }, 500);
    await new Promise((r) => setTimeout(r, text.includes("[بطيء]") ? 3000 : 200));
    const refused = text.includes("[رفض]"), out = { ...(text.includes("Language: English") ? EN : AR) };
    if (text.includes("[مخالف]")) for (const k of ["professional", "short", "formal"]) out[k] = "{{name}} نص يبدأ بمتغير " + k;
    send({ id: "msg_sim", type: "message", role: "assistant", model: b.model, stop_reason: refused ? "refusal" : "end_turn", stop_sequence: null, usage: { input_tokens: 700, output_tokens: 500 }, content: refused ? [] : [{ type: "text", text: JSON.stringify(out) }] });
  });
  return new Promise((ok) => server.listen(port, () => ok({ server, calls, close: () => server.close() })));
}
