import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Suggestion } from "../../shared/api";
import { LIMITS, OPT_OUT_BUTTON, templateVars, validateTemplate, VAR_NAME } from "../../shared/template";
import { optIntent } from "../../shared/text";
import type { AppEnv } from "../env";
import { AppError } from "./util";

const Out = z.object({
  title: z.string(), professional: z.string(), short: z.string(), formal: z.string(),
  variables: z.array(z.object({ name: z.string(), example: z.string() })), buttons: z.array(z.string()),
});
type Out = z.infer<typeof Out>;
export interface Ask { goal: string; language: "ar" | "en"; category: "MARKETING" | "UTILITY" }

const SYSTEM = `You write WhatsApp template messages for businesses. The user gives a campaign goal; you return three versions of one message for them to review and edit. You never send anything.

Facts
- Use only facts present in the goal. Never invent a date, place, price, discount, phone number, link or brand name.
- A detail the message needs but the goal lacks becomes a variable, for example {{date}} or {{location}}.
- Greet the recipient with {{name}}.

Meta's format rules
- Variables look like {{name}}: lowercase English letters, digits and underscores.
- A message never starts or ends with a variable, not even one followed only by punctuation. Put at least one word between two variables.
- At most one blank line between paragraphs. No links in the text.
- List every variable you used in "variables" with a realistic example in the message language.

Versions
- professional: warm and clear, 40 to 70 words, short paragraphs.
- short: at most 25 words, still a complete message.
- formal: suited to a government body or a large company, 40 to 70 words, no emoji.
- Each version says what is offered, why it matters to the recipient, and one clear next step.

Other fields
- title: an internal name for the message, 2 to 5 words, no variables.
- buttons: one or two quick replies that match the next step, at most 20 characters each, for example "سأحضر". Do not add an opt-out button; the platform adds it.

Style
- Write in the language the request names. For Arabic, use simple Modern Standard Arabic with correct grammar, and address the recipient in the plural polite form.
- No exaggeration, false urgency, or claims the goal does not support. At most one emoji per version.
- For UTILITY, keep to the existing order, booking or request: nothing promotional.`;

/** لا يُعرض على العميل إلا ما تقبله Meta. نسخة مخالفة تُحذف، وإن خالفت كلها عُدّت محاولة فاشلة. */
export function clean(o: Out, a: Ask): Suggestion | null {
  const examples: Record<string, string> = {};
  for (const v of o.variables) if (VAR_NAME.test(v.name) && v.example.trim()) examples[v.name] = v.example.replace(/\s+/g, " ").trim().slice(0, 60);
  const seen = new Set<string>();
  const versions = (["professional", "short", "formal"] as const).flatMap((kind) => {
    const body = o[kind].replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
    const bad = validateTemplate({ category: a.category, language: a.language, headerType: "NONE", headerText: "", headerMediaId: null, body, footer: "", buttons: [], examples });
    if (bad.length || seen.has(body)) return [];
    seen.add(body);
    return [{ kind, body }];
  });
  if (!versions.length) return null;
  const used = new Set(versions.flatMap((v) => templateVars({ headerType: "NONE", headerText: "", body: v.body })));
  const buttons = [...new Set(o.buttons.map((b) => b.trim()))].filter((b) => b && b.length <= LIMITS.buttonText && !/[{}\n]/.test(b) && optIntent(b) === null && b !== OPT_OUT_BUTTON[a.language]).slice(0, 2);
  return { title: o.title.replace(/[{}]/g, "").trim().slice(0, 80), versions, examples: Object.fromEntries(Object.entries(examples).filter(([k]) => used.has(k))), buttons };
}

export async function suggest(env: AppEnv, a: Ask): Promise<{ suggestion: Suggestion; tokensIn: number; tokensOut: number }> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL, timeout: 40_000, maxRetries: 1 });
  let r;
  try {
    r = await client.messages.parse({
      model: env.AI_MODEL, max_tokens: 6000, system: SYSTEM, output_config: { effort: "low", format: zodOutputFormat(Out) },
      messages: [{ role: "user", content: `Language: ${a.language === "ar" ? "Arabic" : "English"}\nCategory: ${a.category}\nCampaign goal:\n${a.goal}` }],
    });
  } catch (e) {
    // نص الخطأ قد يحوي ما كتبه العميل، فلا نسجّل إلا نوعه ورمزه
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error("assistant_failed", status ?? (e as Error).name);
    throw new AppError(status === 429 || status === 529 ? "ai_busy" : "ai_failed", 502, "unbilled");
  }
  if (r.stop_reason === "refusal") throw new AppError("ai_refused", 422);
  const s = r.stop_reason === "end_turn" && r.parsed_output ? clean(r.parsed_output, a) : null;
  if (!s) { console.error("assistant_unusable", r.stop_reason); throw new AppError("ai_failed", 502); }
  return { suggestion: s, tokensIn: r.usage.input_tokens, tokensOut: r.usage.output_tokens };
}
