import type { Template, VarMap } from "../../shared/api";
import { cleanParam, extractVars, type Button, type TemplateContent } from "../../shared/template";

/** شكل القالب كما تطلبه Meta عند الإنشاء. */
export function toMetaTemplate(name: string, t: TemplateContent, headerHandle?: string) {
  const ex = (vars: string[]) => vars.map((v) => ({ param_name: v, example: t.examples[v] }));
  const components: any[] = [];
  if (t.headerType === "TEXT") {
    const vars = extractVars(t.headerText);
    components.push({ type: "HEADER", format: "TEXT", text: t.headerText, ...(vars.length && { example: { header_text_named_params: ex(vars) } }) });
  } else if (t.headerType !== "NONE") {
    components.push({ type: "HEADER", format: t.headerType, example: { header_handle: [headerHandle] } });
  }
  const vars = extractVars(t.body);
  components.push({ type: "BODY", text: t.body.trim(), ...(vars.length && { example: { body_text_named_params: ex(vars) } }) });
  if (t.footer.trim()) components.push({ type: "FOOTER", text: t.footer.trim() });
  if (t.buttons.length) {
    // Meta تشترط تجميع أزرار الرد السريع معاً
    const sorted = [...t.buttons].sort((a, b) => Number(b.type === "QUICK_REPLY") - Number(a.type === "QUICK_REPLY"));
    components.push({
      type: "BUTTONS",
      buttons: sorted.map((b) =>
        b.type === "PHONE_NUMBER" ? { type: b.type, text: b.text, phone_number: b.phone } : b),
    });
  }
  return { name, language: t.language, category: t.category, parameter_format: "NAMED", components };
}

/** قراءة قالب من Meta إلى نموذجنا. supported=false عند وجود مكوّن لا نستطيع إرساله بصورة صحيحة. */
export function fromMetaTemplate(m: any) {
  const r = {
    metaId: String(m.id), name: String(m.name), language: String(m.language), category: String(m.category).toUpperCase(),
    status: String(m.status).toUpperCase(), reason: m.rejected_reason && m.rejected_reason !== "NONE" ? String(m.rejected_reason) : null,
    named: String(m.parameter_format ?? "").toUpperCase() === "NAMED", supported: ["MARKETING", "UTILITY"].includes(String(m.category).toUpperCase()),
    headerType: "NONE", headerText: "", body: "", footer: "", buttons: [] as Button[], examples: {} as Record<string, string>,
  };
  for (const c of m.components ?? []) {
    const type = String(c.type).toUpperCase();
    if (type === "HEADER") {
      r.headerType = String(c.format ?? "TEXT").toUpperCase();
      if (!["TEXT", "IMAGE", "VIDEO", "DOCUMENT"].includes(r.headerType)) { r.supported = false; r.headerType = "NONE"; }
      r.headerText = c.text ?? "";
      for (const p of c.example?.header_text_named_params ?? []) r.examples[p.param_name] = p.example;
    } else if (type === "BODY") {
      r.body = c.text ?? "";
      for (const p of c.example?.body_text_named_params ?? []) r.examples[p.param_name] = p.example;
      (c.example?.body_text?.[0] ?? []).forEach((v: string, i: number) => (r.examples[String(i + 1)] = v));
    } else if (type === "FOOTER") r.footer = c.text ?? "";
    else if (type === "BUTTONS") {
      for (const b of c.buttons ?? []) {
        const bt = String(b.type).toUpperCase();
        if (bt === "QUICK_REPLY") r.buttons.push({ type: "QUICK_REPLY", text: b.text });
        else if (bt === "URL" && !String(b.url).includes("{{")) r.buttons.push({ type: "URL", text: b.text, url: b.url });
        else if (bt === "PHONE_NUMBER") r.buttons.push({ type: "PHONE_NUMBER", text: b.text, phone: b.phone_number });
        else r.supported = false;
      }
    } else r.supported = false;
  }
  // المتغير الموضعي في العنوان والنص يحمل الاسم نفسه {{1}} بمعنيين مختلفين
  if (!r.named && r.headerType === "TEXT" && extractVars(r.headerText).length) r.supported = false;
  return r;
}

type Sendable = Pick<Template, "name" | "language" | "named" | "headerType" | "headerText" | "body">;

export function toSendPayload(t: Sendable, to: string, params: Record<string, string>, messageId: string, media?: { id: string; fileName: string }) {
  const list = (text: string) => extractVars(text).map((v) => ({
    type: "text", ...(t.named && { parameter_name: v }), text: cleanParam(params[v] ?? ""),
  }));
  const components: any[] = [];
  if (t.headerType === "TEXT") {
    const parameters = list(t.headerText);
    if (parameters.length) components.push({ type: "header", parameters });
  } else if (t.headerType !== "NONE" && media) {
    const k = t.headerType.toLowerCase();
    components.push({ type: "header", parameters: [{ type: k, [k]: { id: media.id, ...(k === "document" && { filename: media.fileName }) } }] });
  }
  const parameters = list(t.body);
  if (parameters.length) components.push({ type: "body", parameters });
  return {
    messaging_product: "whatsapp", recipient_type: "individual", to, type: "template",
    template: { name: t.name, language: { code: t.language }, ...(components.length && { components }) },
    // تعيده Meta مع كل حالة، فنطابق الحالة حتى لو سبقت حفظ wamid أو انقطع رد الإرسال
    biz_opaque_callback_data: messageId,
  };
}

export const mappedVars = (vars: string[], map: VarMap) => vars.filter((v) => map[v]);
