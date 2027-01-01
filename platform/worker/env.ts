import type { NumberSender } from "./sender";
import type { Role } from "../shared/api";

type Plain = "SENDER" | "GRAPH_VERSION" | "MAIL_FROM" | "WEBHOOK_QUEUE" | "AI_MODEL" | "SIGNUPS" | "ANTHROPIC_BASE_URL" | "CLOUDFLARE_PLAN" | "DAILY_WRITES" | "MEDIA";
export type AppEnv = Omit<Env, Plain> & {
  SENDER: DurableObjectNamespace<NumberSender>;
  WEBHOOK_QUEUE: Queue<WebhookJob>;
  /** غائبة إن لم تُفعَّل R2: تعمل المنصة بالرسائل النصية وحدها. */
  MEDIA?: R2Bucket;
  /** "free" أو "paid": خطة Workers في حساب Cloudflare. */
  CLOUDFLARE_PLAN: string;
  DAILY_WRITES: string;
  GRAPH_VERSION: string;
  MAIL_FROM: string;
  RESEND_API_KEY?: string;
  MOYASAR_BASE_URL: string;
  MOYASAR_SECRET_KEY?: string;
  MOYASAR_WEBHOOK_SECRET?: string;
  ANTHROPIC_BASE_URL: string;
  ANTHROPIC_API_KEY?: string;
  AI_MODEL: string;
  /** "open" يفتح التسجيل للجميع. أي قيمة أخرى تقصره على SIGNUP_EMAILS ومالك المنصة. */
  SIGNUPS?: string;
  SIGNUP_EMAILS?: string;
  /** بريد مالك المنصة، ويمكن أكثر من بريد بفواصل. لا يُمنح هذا الدور من داخل المنصة. */
  PLATFORM_ADMINS?: string;
};
export interface WebhookJob { wabaId: string; field: string; value: any }
export interface Auth { userId: string; tenantId: string; role: Role; sessionHash: string; country: string; timezone: string }
export type HonoEnv = { Bindings: AppEnv; Variables: { auth: Auth; adminEmail: string } };
