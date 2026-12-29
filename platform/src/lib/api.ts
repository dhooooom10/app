export class ApiError extends Error {
  constructor(public code: string, public status: number, public detail?: any) { super(code); }
}
export async function api<T = any>(path: string, opts: { method?: string; json?: unknown; body?: BodyInit } = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch("/api" + path, {
      method: opts.method ?? (opts.json !== undefined || opts.body ? "POST" : "GET"),
      headers: opts.json !== undefined ? { "content-type": "application/json" } : undefined,
      body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.body,
    });
  } catch { throw new ApiError("network", 0); }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(data?.error?.code ?? "server_error", r.status, data?.error?.detail);
  return data as T;
}
export const post = <T = any>(path: string, json: unknown = {}) => api<T>(path, { json });
export const put = <T = any>(path: string, json: unknown) => api<T>(path, { method: "PUT", json });
export const del = <T = any>(path: string) => api<T>(path, { method: "DELETE" });
