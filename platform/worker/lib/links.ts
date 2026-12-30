import type { AppEnv } from "../env";
import { notice } from "./mail";
import { DAY } from "./util";

/** بعض إعدادات Meta تعطي ربطاً ينتهي بعد 60 يوماً. ننبه قبله بأسبوع ثم بيوم، كي لا تتوقف حملة مجدولة فجأة. */
export async function remindLinks(env: AppEnv, now = Date.now()) {
  for (const [stage, before] of [[1, 7 * DAY], [2, DAY]] as const) {
    const due = (await env.DB.prepare(
      "UPDATE wa_accounts SET reminded=?1 WHERE id IN (SELECT id FROM wa_accounts WHERE status='connected' AND reminded<?1 AND token_expires_at>?2 AND token_expires_at<=?3 LIMIT 50) RETURNING tenant_id, token_expires_at at")
      .bind(stage, now, now + before).all<{ tenant_id: string; at: number }>()).results;
    for (const d of due) {
      const to = (await env.DB.prepare("SELECT u.email, u.locale FROM users u JOIN memberships m ON m.user_id=u.id WHERE m.tenant_id=? AND m.role IN ('owner','admin') AND u.email_verified_at IS NOT NULL").bind(d.tenant_id).all<{ email: string; locale: string }>()).results;
      for (const u of to) {
        const on = new Intl.DateTimeFormat(u.locale === "en" ? "en-GB" : "ar-SA-u-nu-latn-ca-gregory", { dateStyle: "long", timeZone: "Asia/Riyadh" }).format(d.at);
        await notice(env, u.email, u.locale, "link_expiring", u.locale === "en"
          ? ["Renew your WhatsApp connection", `Meta ends the connection on ${on}. Renew it in under a minute so your campaigns keep sending.`, "Renew connection"]
          : ["جدّد ربط واتساب", `تنهي Meta صلاحية الربط في ${on}. جدّده في أقل من دقيقة لتستمر حملاتك.`, "تجديد الربط"], `${env.APP_URL}/whatsapp`).catch((e) => console.error("link_remind_failed", String(e)));
      }
    }
  }
}

export async function alertNotLaunched(env: AppEnv, cam: { id: string; name: string; created_by: string | null }) {
  const u = await env.DB.prepare("SELECT email, locale FROM users WHERE id=? AND email_verified_at IS NOT NULL").bind(cam.created_by).first<{ email: string; locale: string }>();
  if (u) await notice(env, u.email, u.locale, "campaign_not_launched", u.locale === "en"
    ? ["Your scheduled campaign didn't launch", `“${cam.name}” didn't start on time and is now a draft. Nothing was sent. Open it to see the reason and launch again.`, "Review campaign"]
    : ["حملتك المجدولة لم تنطلق", `لم تنطلق «${cam.name}» في موعدها وعادت مسودة، ولم تُرسل أي رسالة. افتحها لترى السبب ثم أطلقها من جديد.`, "مراجعة الحملة"], `${env.APP_URL}/campaigns/${cam.id}/edit`).catch((e) => console.error("alert_failed", String(e)));
}
