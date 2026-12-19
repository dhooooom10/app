import * as Crypto from 'expo-crypto';

/** RFC 4122 v4 id. Uses the platform crypto when available. */
export function uuid(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return Crypto.randomUUID();
}
