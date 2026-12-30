import type { AppEnv } from "../env";

/** خطأ أعادته Graph API. ambiguous: لا نعرف هل نُفِّذ الطلب أم لا (انقطاع أو مهلة). */
export class MetaError extends Error {
  constructor(public code: number, message: string, public status: number, public ambiguous = false, public subcode?: number) {
    super(message);
  }
}

interface Req {
  method?: "GET" | "POST" | "DELETE";
  query?: Record<string, string>;
  json?: unknown;
  body?: BodyInit;
  headers?: Record<string, string>;
  timeout?: number;
}

export async function graph<T = any>(env: AppEnv, token: string | null, path: string, req: Req = {}): Promise<T> {
  const url = new URL(`${env.GRAPH_BASE_URL}/${env.GRAPH_VERSION}/${path}`);
  for (const [k, v] of Object.entries(req.query ?? {})) url.searchParams.set(k, v);
  const headers: Record<string, string> = { ...req.headers };
  if (token && !headers.authorization) headers.authorization = `Bearer ${token}`;
  if (req.json !== undefined) headers["content-type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(url, {
      method: req.method ?? "GET", headers,
      body: req.json !== undefined ? JSON.stringify(req.json) : req.body,
      signal: AbortSignal.timeout(req.timeout ?? 20_000),
    });
  } catch (e) {
    throw new MetaError(0, String(e), 0, true);
  }
  const data: any = await res.json().catch(() => null);
  if (res.ok && data) return data as T;
  const err = data?.error;
  // رد خطأ مفصّل من Meta يعني أن الطلب رُفض؛ أما رد بوابة بلا تفاصيل فنتيجته مجهولة.
  if (!err) throw new MetaError(0, `HTTP ${res.status}`, res.status, true);
  throw new MetaError(err.code ?? 0, err.error_data?.details ?? err.error_user_msg ?? err.message ?? "", res.status, false, err.error_subcode);
}

export const appToken = (env: AppEnv) => `${env.META_APP_ID}|${env.META_APP_SECRET}`;

export async function exchangeCode(env: AppEnv, code: string): Promise<string> {
  const r = await graph<{ access_token: string }>(env, null, "oauth/access_token", {
    query: { client_id: env.META_APP_ID, client_secret: env.META_APP_SECRET, code },
  });
  return r.access_token;
}

/** الحسابات التي منح العميل تطبيقنا صلاحية عليها فعلاً، بحسب Meta لا بحسب المتصفح، وموعد انتهاء الصلاحية إن وُجد. */
export async function grantedAccounts(env: AppEnv, token: string): Promise<{ ids: string[]; expiresAt: number | null }> {
  const { data } = await graph<{ data: any }>(env, null, "debug_token", { query: { input_token: token, access_token: appToken(env) } });
  if (!data?.is_valid || String(data.app_id) !== env.META_APP_ID) return { ids: [], expiresAt: null };
  const scopes: any[] = data.granular_scopes ?? [];
  const ids = (name: string): string[] | null => {
    const s = scopes.find((x) => x.scope === name);
    return s ? (s.target_ids ?? []).map(String) : null;
  };
  const manage = ids("whatsapp_business_management");
  const send = ids("whatsapp_business_messaging");
  return { ids: manage && send ? manage.filter((x) => send.includes(x) || send.length === 0) : [], expiresAt: data.expires_at ? data.expires_at * 1000 : null };
}

export interface MetaPhone {
  id: string; display_phone_number?: string; verified_name?: string; name_status?: string;
  quality_rating?: string; status?: string; whatsapp_business_manager_messaging_limit?: string;
  is_on_biz_app?: boolean;
}
export const PHONE_FIELDS = "id,display_phone_number,verified_name,name_status,quality_rating,status,whatsapp_business_manager_messaging_limit,is_on_biz_app";

export const listPhones = async (env: AppEnv, token: string, waba: string) =>
  (await graph<{ data: MetaPhone[] }>(env, token, `${waba}/phone_numbers`, { query: { fields: PHONE_FIELDS, limit: "100" } })).data;
export const getPhone = (env: AppEnv, token: string, phoneId: string) =>
  graph<MetaPhone>(env, token, phoneId, { query: { fields: PHONE_FIELDS } });

const TIERS: Record<string, number> = { TIER_50: 50, TIER_250: 250, TIER_1K: 1000, TIER_2K: 2000, TIER_10K: 10_000, TIER_100K: 100_000 };
/** حد المستلمين الفريدين خلال 24 ساعة، أو null لغير المحدود. الفئة المجهولة تُعامل كأدنى حد. */
export function tierLimit(tier: string | null): number | null {
  if (tier === "TIER_UNLIMITED") return null;
  return TIERS[tier ?? ""] ?? 250;
}
