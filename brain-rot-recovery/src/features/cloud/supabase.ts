import type { CloudApi, CloudSession, RemoteFocus, RemoteKv, RemoteResult } from './types';

/**
 * Minimal Supabase client over plain fetch (Auth + PostgREST), so the app needs
 * no extra SDK or URL polyfills. Only used when the build is configured with
 * EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.
 */
export interface CloudConfig {
  url: string;
  anonKey: string;
}

export function cloudConfig(): CloudConfig | null {
  return parseCloudConfig(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
}

/** Sync stays off unless both values are set and the server is reached over HTTPS. */
export function parseCloudConfig(url = '', anonKey = ''): CloudConfig | null {
  return url.startsWith('https://') && anonKey ? { url: url.replace(/\/+$/, ''), anonKey } : null;
}

export class CloudError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(cfg: CloudConfig, path: string, init: { method?: string; body?: unknown; token?: string; prefer?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {
    apikey: cfg.anonKey,
    'Content-Type': 'application/json',
    Authorization: `Bearer ${init.token ?? cfg.anonKey}`,
  };
  if (init.prefer) headers.Prefer = init.prefer;
  const res = await fetch(`${cfg.url}${path}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await res.text();
  if (!res.ok) {
    let msg = text;
    try {
      const j = JSON.parse(text) as { msg?: string; message?: string; error_description?: string };
      msg = j.msg ?? j.message ?? j.error_description ?? text;
    } catch {
      /* keep raw text */
    }
    throw new CloudError(msg || `HTTP ${res.status}`, res.status);
  }
  return (text ? JSON.parse(text) : null) as T;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; email?: string };
}

const toSession = (r: TokenResponse, email: string): CloudSession => ({
  accessToken: r.access_token,
  refreshToken: r.refresh_token,
  expiresAt: Date.now() + r.expires_in * 1000,
  userId: r.user.id,
  email: r.user.email ?? email,
});

export const auth = {
  /** Sends a one-time sign-in code by email (creates the account on first use). */
  sendCode: (cfg: CloudConfig, email: string) => request<unknown>(cfg, '/auth/v1/otp', { method: 'POST', body: { email, create_user: true } }),
  verifyCode: async (cfg: CloudConfig, email: string, token: string) =>
    toSession(await request<TokenResponse>(cfg, '/auth/v1/verify', { method: 'POST', body: { type: 'email', email, token } }), email),
  refresh: async (cfg: CloudConfig, s: CloudSession) =>
    toSession(await request<TokenResponse>(cfg, '/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refreshToken } }), s.email),
  signOut: (cfg: CloudConfig, s: CloudSession) => request<unknown>(cfg, '/auth/v1/logout', { method: 'POST', token: s.accessToken }),
  /** Deletes the auth user; the database cascades to all of the user's rows. */
  deleteAccount: (cfg: CloudConfig, s: CloudSession) => request<unknown>(cfg, '/rest/v1/rpc/delete_account', { method: 'POST', body: {}, token: s.accessToken }),
};

/** Data API bound to a token getter (which refreshes the token when needed). */
export function createSupabaseApi(cfg: CloudConfig, token: () => Promise<string>): CloudApi {
  const insertIgnore = async (table: string, rows: unknown[], conflict: string) => {
    if (rows.length === 0) return;
    await request(cfg, `/rest/v1/${table}?on_conflict=${conflict}`, {
      method: 'POST',
      body: rows,
      token: await token(),
      prefer: 'resolution=ignore-duplicates,return=minimal',
    });
  };
  const pull = async <T>(table: string, afterSeq: number, limit: number) =>
    request<T[]>(cfg, `/rest/v1/${table}?select=*&seq=gt.${afterSeq}&order=seq.asc&limit=${limit}`, { token: await token() });

  return {
    pushResults: (rows: RemoteResult[]) => insertIgnore('results', rows, 'user_id,id'),
    pullResults: (after, limit) => pull<RemoteResult>('results', after, limit),
    pushFocus: (rows: RemoteFocus[]) => insertIgnore('focus_sessions', rows, 'user_id,id'),
    pullFocus: (after, limit) => pull<RemoteFocus>('focus_sessions', after, limit),
    listKv: async () => request<RemoteKv[]>(cfg, '/rest/v1/user_kv?select=*', { token: await token() }),
    upsertKv: async (rows: RemoteKv[]) => {
      if (rows.length === 0) return;
      await request(cfg, '/rest/v1/user_kv?on_conflict=user_id,key', {
        method: 'POST',
        body: rows,
        token: await token(),
        prefer: 'resolution=merge-duplicates,return=minimal',
      });
    },
  };
}
