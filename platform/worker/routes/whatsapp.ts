import { Hono } from "hono";
import { z } from "zod";
import type { NumberUsage, WaAccount } from "../../shared/api";
import type { AppEnv, HonoEnv } from "../env";
import { decrypt, encrypt } from "../lib/crypto";
import { enforce, planOf, usage } from "../lib/plan";
import { toNumber } from "../lib/rows";
import { AppError, audit, body, DAY, id, logIntegration, need, notFound } from "../lib/util";
import { exchangeCode, getPhone, graph, grantedAccounts, listPhones, MetaError, type MetaPhone } from "../meta/client";
import { accountStatusFor } from "../meta/errors";
import { limitUsage } from "../lib/capacity";
import { syncTemplates } from "./templates";

const ctx = (tenantId: string, wabaId: string) => `${tenantId}:${wabaId}`;

export async function accountToken(env: AppEnv, a: { tenant_id: string; waba_id: string; token_enc: string | null }) {
  if (!a.token_enc) throw new AppError("wa_disconnected", 409);
  return decrypt(env.TOKEN_KEY, a.token_enc, ctx(a.tenant_id, a.waba_id));
}

const isLocal = (env: AppEnv) => ["localhost", "127.0.0.1"].includes(new URL(env.GRAPH_BASE_URL).hostname);

export async function saveNumber(env: AppEnv, tenantId: string, accountId: string, p: MetaPhone) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO wa_numbers (id,tenant_id,account_id,phone_number_id,display_phone,verified_name,name_status,quality,status,is_on_biz_app,synced_at,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(phone_number_id) DO UPDATE SET display_phone=excluded.display_phone, verified_name=excluded.verified_name,
         name_status=excluded.name_status, quality=excluded.quality, status=excluded.status, is_on_biz_app=excluded.is_on_biz_app,
         synced_at=excluded.synced_at, account_id=excluded.account_id WHERE wa_numbers.tenant_id=excluded.tenant_id`,
    ).bind(id(), tenantId, accountId, p.id, p.display_phone_number ?? null, p.verified_name ?? null, p.name_status ?? null,
      p.quality_rating ?? null, p.status ?? null, p.is_on_biz_app ? 1 : 0, now, now),
    env.DB.prepare("UPDATE wa_accounts SET limit_tier=COALESCE(?,limit_tier), updated_at=? WHERE id=? AND tenant_id=?")
      .bind(p.whatsapp_business_manager_messaging_limit ?? null, now, accountId, tenantId),
  ]);
}

/** يحدّث حالة الرقم والحد من Meta مباشرة. يعيد null إن تعذّر، بعد تسجيل السبب على الحساب. */
export async function refreshNumber(env: AppEnv, numberId: string, tenantId: string) {
  const n = await env.DB.prepare(
    "SELECT n.*, a.waba_id, a.token_enc, a.status astatus FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id WHERE n.id=? AND n.tenant_id=?",
  ).bind(numberId, tenantId).first<any>();
  if (!n) throw notFound();
  if (!n.token_enc) return null;
  try {
    const p = await getPhone(env, await accountToken(env, n), n.phone_number_id);
    await saveNumber(env, tenantId, n.account_id, p);
    if (n.astatus === "needs_reauth") {
      await env.DB.prepare("UPDATE wa_accounts SET status='connected', status_reason=NULL WHERE id=?").bind(n.account_id).run();
    }
    return p;
  } catch (e) {
    if (!(e instanceof MetaError)) throw e;
    const s = e.ambiguous ? null : accountStatusFor(e.code);
    if (s) await env.DB.prepare("UPDATE wa_accounts SET status=?, status_reason=? WHERE id=?").bind(s, String(e.code), n.account_id).run();
    await logIntegration(env, tenantId, "meta.phone", e.message, { code: e.code });
    return null;
  }
}

export const whatsapp = new Hono<HonoEnv>()
  .get("/config", (c) => {
    const e = c.env;
    const missing = (["META_APP_ID", "META_CONFIG_ID", "META_APP_SECRET", "META_WEBHOOK_VERIFY_TOKEN", "TOKEN_KEY"] as const).filter((k) => !e[k]);
    return c.json({
      ready: missing.length === 0, missing, appId: e.META_APP_ID, configId: e.META_CONFIG_ID, graphVersion: e.GRAPH_VERSION,
      simulator: isLocal(e) ? e.GRAPH_BASE_URL : null,
    });
  })
  .get("/accounts", async (c) => {
    const t = c.get("auth").tenantId;
    const [acc, nums] = await c.env.DB.batch<any>([
      c.env.DB.prepare("SELECT * FROM wa_accounts WHERE tenant_id=? ORDER BY created_at").bind(t),
      c.env.DB.prepare("SELECT * FROM wa_numbers WHERE tenant_id=? ORDER BY created_at").bind(t),
    ]);
    return c.json<WaAccount[]>(acc!.results.map((a) => ({
      id: a.id, wabaId: a.waba_id, name: a.name, status: a.status, statusReason: a.status_reason, limitTier: a.limit_tier, expiresAt: a.status === "connected" ? a.token_expires_at : null,
      numbers: nums!.results.filter((n) => n.account_id === a.id).map(toNumber),
    })));
  })
  // نهاية Embedded Signup: المتصفح يرسل الرمز المؤقت (صلاحيته 5 دقائق) والمعرّفات، والخادم يتحقق منها لدى Meta.
  .post("/connect", async (c) => {
    const { tenantId } = need(c, "admin");
    const env = c.env;
    const b = await body(c, z.object({
      code: z.string().min(1).max(2000), wabaId: z.string().regex(/^\d+$/).nullish(), phoneNumberId: z.string().regex(/^\d+$/).nullish(),
      businessId: z.string().regex(/^\d+$/).nullish(),
    }));
    try {
      const token = await exchangeCode(env, b.code);
      const { ids: granted, expiresAt } = await grantedAccounts(env, token);
      const wabaId = b.wabaId ?? (granted.length === 1 ? granted[0]! : null);
      // لا نثق بمعرّف قادم من المتصفح: يجب أن يكون ضمن ما منحته Meta لهذا الرمز.
      if (!wabaId || !granted.includes(wabaId)) throw new AppError("wa_not_granted", 403);

      let existing = await env.DB.prepare("SELECT id, tenant_id, status FROM wa_accounts WHERE waba_id=?").bind(wabaId).first<any>();
      if (existing && existing.tenant_id !== tenantId) {
        if (existing.status !== "disconnected") throw new AppError("wa_linked_elsewhere", 409);
        // فصله حساب آخر في المنصة، وأثبتت Meta ملكية من يربطه الآن: نحرر المعرّفات وتبقى تقارير الأول عنده
        await env.DB.batch([
          env.DB.prepare("UPDATE wa_numbers SET phone_number_id='x:'||id WHERE account_id=?").bind(existing.id),
          env.DB.prepare("UPDATE wa_accounts SET waba_id='x:'||id WHERE id=? AND status='disconnected'").bind(existing.id),
        ]);
        existing = null;
      }

      let phones = await listPhones(env, token, wabaId);
      if (b.phoneNumberId && !phones.some((p) => p.id === b.phoneNumberId)) throw new AppError("wa_not_granted", 403);
      // نربط الرقم الذي اختاره العميل فقط. عند إعادة الربط نحدّث أيضاً الأرقام المعروفة لدينا.
      const known = new Set(existing ? (await env.DB.prepare("SELECT phone_number_id p FROM wa_numbers WHERE account_id=?").bind(existing.id).all<any>()).results.map((r) => r.p) : []);
      if (b.phoneNumberId) phones = phones.filter((p) => p.id === b.phoneNumberId || known.has(p.id));
      if (!phones.length) throw new AppError("wa_no_phone", 409);
      const [{ limits }, used] = await Promise.all([planOf(env, tenantId), usage(env, tenantId)]);
      enforce(used.numbers + phones.filter((p) => !known.has(p.id)).length, limits.numbers, "plan_numbers");

      const info = await graph<{ name?: string }>(env, token, wabaId, { query: { fields: "id,name" } });
      const now = Date.now();
      const accountId = existing?.id ?? id();
      await env.DB.prepare(
        `INSERT INTO wa_accounts (id,tenant_id,waba_id,business_id,name,token_enc,token_expires_at,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'connected',?,?)
         ON CONFLICT(waba_id) DO UPDATE SET business_id=COALESCE(excluded.business_id,business_id), name=excluded.name, token_enc=excluded.token_enc, token_expires_at=excluded.token_expires_at, reminded=0,
           status='connected', status_reason=NULL, updated_at=excluded.updated_at WHERE wa_accounts.tenant_id=excluded.tenant_id`,
      ).bind(accountId, tenantId, wabaId, b.businessId ?? null, info.name ?? null, await encrypt(env.TOKEN_KEY, token, ctx(tenantId, wabaId)), expiresAt, now, now).run();

      await graph(env, token, `${wabaId}/subscribed_apps`, { method: "POST" });

      for (const p of phones) {
        await saveNumber(env, tenantId, accountId, p);
        // رقم يعمل على تطبيق واتساب للأعمال (Coexistence) مسجَّل أصلاً ولا يُعاد تسجيله.
        if (p.status !== "CONNECTED" && !p.is_on_biz_app) await register(env, token, tenantId, p.id);
      }
      await syncTemplates(env, tenantId, accountId, wabaId, token);
      await audit(c, "whatsapp.connected", accountId, { wabaId });
      return c.json({ accountId });
    } catch (e) {
      if (!(e instanceof MetaError)) throw e;
      await logIntegration(env, tenantId, "meta.connect", e.message, { code: e.code, subcode: e.subcode });
      throw new AppError("wa_connect_failed", 502, { code: e.code, message: e.message });
    }
  })
  .get("/usage", async (c) => {
    const t = c.get("auth").tenantId;
    const [nums, stats, busy] = await c.env.DB.batch<any>([
      c.env.DB.prepare("SELECT n.id, n.account_id, a.business_id FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id WHERE n.tenant_id=?").bind(t),
      c.env.DB.prepare(
        `SELECT k.number_id id, SUM(m.accepted_at IS NOT NULL) accepted, SUM(m.delivered_at IS NOT NULL OR m.read_at IS NOT NULL) delivered, SUM(m.status='failed') failed
         FROM campaign_messages m JOIN campaigns k ON k.id=m.campaign_id WHERE m.tenant_id=?1 AND k.started_at>=?2 GROUP BY k.number_id`).bind(t, Date.now() - 30 * DAY),
      c.env.DB.prepare("SELECT number_id id, name FROM campaigns WHERE tenant_id=? AND status='running' ORDER BY started_at DESC").bind(t),
    ]);
    const caps = new Map(await Promise.all([...new Set(nums!.results.map((n) => n.account_id as string))].map(async (a) => [a, await limitUsage(c.env, t, a)] as const)));
    return c.json<NumberUsage[]>(nums!.results.map((n) => {
      const s = stats!.results.find((x) => x.id === n.id), cap = caps.get(n.account_id)!;
      return {
        id: n.id, limit: cap.limit, used: cap.used, accepted: s?.accepted ?? 0, delivered: s?.delivered ?? 0, failed: s?.failed ?? 0,
        sharedWith: nums!.results.filter((x) => x.id !== n.id && (x.account_id === n.account_id || (n.business_id && x.business_id === n.business_id))).length,
        busy: busy!.results.find((x) => x.id === n.id)?.name ?? null,
      };
    }));
  })
  .patch("/numbers/:id", async (c) => {
    const { tenantId } = need(c, "admin");
    const b = await body(c, z.object({ label: z.string().trim().max(40) }));
    const r = await c.env.DB.prepare("UPDATE wa_numbers SET label=? WHERE id=? AND tenant_id=?").bind(b.label, c.req.param("id"), tenantId).run();
    if (!r.meta.changes) throw notFound();
    return c.json({ ok: true });
  })
  .post("/numbers/:id/refresh", async (c) => {
    const { tenantId } = need(c, "operator");
    const p = await refreshNumber(c.env, c.req.param("id"), tenantId);
    if (!p) throw new AppError("wa_refresh_failed", 502);
    return c.json({ ok: true });
  })
  .post("/numbers/:id/register", async (c) => {
    const { tenantId } = need(c, "admin");
    const b = await body(c, z.object({ pin: z.string().regex(/^\d{6}$/).optional() }));
    const n = await c.env.DB.prepare(
      "SELECT n.phone_number_id, a.tenant_id, a.waba_id, a.token_enc FROM wa_numbers n JOIN wa_accounts a ON a.id=n.account_id WHERE n.id=? AND n.tenant_id=?",
    ).bind(c.req.param("id"), tenantId).first<any>();
    if (!n) throw notFound();
    const ok = await register(c.env, await accountToken(c.env, n), tenantId, n.phone_number_id, b.pin);
    await refreshNumber(c.env, c.req.param("id"), tenantId);
    if (!ok) throw new AppError("wa_register_failed", 502);
    return c.json({ ok: true });
  })
  .delete("/accounts/:id", async (c) => {
    const { tenantId } = need(c, "admin");
    const a = await c.env.DB.prepare("SELECT * FROM wa_accounts WHERE id=? AND tenant_id=?").bind(c.req.param("id"), tenantId).first<any>();
    if (!a) throw notFound();
    if (a.token_enc) {
      // نلغي اشتراك التطبيق لدى Meta إن أمكن، ونحذف الرمز من عندنا في كل الأحوال.
      await graph(c.env, await accountToken(c.env, a), `${a.waba_id}/subscribed_apps`, { method: "DELETE" })
        .catch((e) => logIntegration(c.env, tenantId, "meta.disconnect", String(e.message)));
    }
    await c.env.DB.batch([
      c.env.DB.prepare("UPDATE wa_accounts SET token_enc=NULL, status='disconnected', status_reason='user', updated_at=? WHERE id=? AND tenant_id=?").bind(Date.now(), a.id, tenantId),
      c.env.DB.prepare("UPDATE campaigns SET status='paused', reason='wa_disconnected' WHERE tenant_id=? AND status='running' AND number_id IN (SELECT id FROM wa_numbers WHERE account_id=?)").bind(tenantId, a.id),
    ]);
    await audit(c, "whatsapp.disconnected", a.id);
    return c.json({ ok: true });
  });

/** تسجيل الرقم في Cloud API. الفشل لا يُلغي الربط: يظهر الرقم بحالته الحقيقية مع خيار إعادة المحاولة. */
async function register(env: AppEnv, token: string, tenantId: string, phoneNumberId: string, pin?: string) {
  const code = pin ?? String(crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000).padStart(6, "0");
  try {
    await graph(env, token, `${phoneNumberId}/register`, { method: "POST", json: { messaging_product: "whatsapp", pin: code } });
    await env.DB.prepare("UPDATE wa_numbers SET status='CONNECTED', pin_enc=? WHERE phone_number_id=? AND tenant_id=?")
      .bind(await encrypt(env.TOKEN_KEY, code, `${tenantId}:${phoneNumberId}`), phoneNumberId, tenantId).run();
    return true;
  } catch (e) {
    if (!(e instanceof MetaError)) throw e;
    await logIntegration(env, tenantId, "meta.register", e.message, { code: e.code });
    return false;
  }
}
