export type HeaderType = "NONE" | "TEXT" | "IMAGE" | "VIDEO" | "DOCUMENT";
export type Button =
  | { type: "QUICK_REPLY"; text: string }
  | { type: "URL"; text: string; url: string }
  | { type: "PHONE_NUMBER"; text: string; phone: string };

export interface TemplateContent {
  category: "MARKETING" | "UTILITY";
  language: string;
  headerType: HeaderType;
  headerText: string;
  headerMediaId: string | null;
  body: string;
  footer: string;
  buttons: Button[];
  examples: Record<string, string>;
}

export const LIMITS = { header: 60, body: 1024, footer: 60, buttonText: 25, quickReplies: 3, urls: 2, phones: 1, vars: 15, buttonsTotal: 10 };
export const OPT_OUT_BUTTON: Record<string, string> = { ar: "إيقاف الرسائل", en: "Stop messages" };

const VAR = /\{\{([^{}]*)\}\}/g; // دون \s* حول الاسم: الجمع بينهما يبطئ النص المصنوع لذلك
export const VAR_NAME = /^[a-z][a-z0-9_]{0,59}$/;

/** أسماء المتغيرات بترتيب ظهورها دون تكرار. */
/** كل ظهور لمتغير في النص مع طوله كما كُتب. */
export const extractAll = (text: string) => [...text.matchAll(VAR)].map((m) => ({ name: m[1]!.trim(), raw: m[0].length }));
export function extractVars(text: string): string[] {
  return [...new Set([...text.matchAll(VAR)].map((m) => m[1]!.trim()))];
}

export function templateVars(t: { headerType: string; headerText: string; body: string }): string[] {
  return [...new Set([...(t.headerType === "TEXT" ? extractVars(t.headerText) : []), ...extractVars(t.body)])];
}

export function renderText(text: string, values: Record<string, string>): string {
  return text.replace(VAR, (_, x: string) => { const k = x.trim(); return values[k] || `{{${k}}}`; });
}

/** ترفض Meta الأسطر الجديدة والمسافات المتكررة داخل قيمة المتغير. */
export function cleanParam(v: string): string {
  return v.replace(/\s+/g, " ").trim().slice(0, 1000);
}

export interface Issue {
  code: string;
  field: "header" | "body" | "footer" | "buttons" | "examples";
  value?: string;
}

/** قواعد Meta لإنشاء القوالب، تُطبَّق في المحرر وفي الخادم معاً قبل الإرسال للاعتماد. */
export function validateTemplate(t: TemplateContent): Issue[] {
  const out: Issue[] = [];
  const add = (code: string, field: Issue["field"], value?: string) => out.push({ code, field, value });

  if (t.headerType === "TEXT") {
    if (!t.headerText.trim()) add("header_empty", "header");
    if (t.headerText.length > LIMITS.header) add("too_long", "header", String(LIMITS.header));
    if (extractVars(t.headerText).length > 1) add("header_one_var", "header");
  } else if (t.headerType !== "NONE" && !t.headerMediaId) add("media_missing", "header");

  const body = t.body.trim();
  if (!body) add("body_empty", "body");
  if (t.body.length > LIMITS.body) add("too_long", "body", String(LIMITS.body));
  if (/^\{\{[^{}]*\}\}/.test(body) || /\{\{[^{}]*\}\}[\s.!،,؟?]*$/.test(body)) add("var_at_edge", "body");
  if (/\}\}\s*\{\{/.test(body)) add("vars_adjacent", "body");
  if (/\n{3,}/.test(body)) add("too_many_newlines", "body");

  const vars = templateVars(t);
  if (vars.length > LIMITS.vars) add("too_many_vars", "body", String(LIMITS.vars));
  for (const v of vars) {
    if (!VAR_NAME.test(v)) add("var_name", "body", v);
    else if (!t.examples[v]?.trim()) add("example_missing", "examples", v);
  }

  if (t.footer.length > LIMITS.footer) add("too_long", "footer", String(LIMITS.footer));
  if (/\{\{/.test(t.footer)) add("footer_var", "footer");

  const n = (k: Button["type"]) => t.buttons.filter((b) => b.type === k).length;
  if (n("QUICK_REPLY") > LIMITS.quickReplies || n("URL") > LIMITS.urls || n("PHONE_NUMBER") > LIMITS.phones) add("too_many_buttons", "buttons");
  for (const b of t.buttons) {
    if (!b.text.trim() || b.text.length > LIMITS.buttonText) add("button_text", "buttons", String(LIMITS.buttonText));
    if (b.type === "URL" && !/^https?:\/\/[^\s{}]+\.[^\s{}]+$/.test(b.url)) add("button_url", "buttons");
    if (b.type === "PHONE_NUMBER" && !/^\+?\d{7,15}$/.test(b.phone)) add("button_phone", "buttons");
  }
  if (new Set(t.buttons.map((b) => b.text.trim())).size !== t.buttons.length) add("button_duplicate", "buttons");
  return out;
}
