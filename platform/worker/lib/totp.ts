import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { AppEnv } from "../env";
import { decrypt, sha256 } from "./crypto";

// TOTP القياسي (RFC 6238): ‏SHA-1، ستة أرقام، 30 ثانية. هذا ما تفترضه كل تطبيقات المصادقة.
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP = 30_000;
export function base32(b: Uint8Array) {
  let bits = 0, v = 0, out = "";
  for (const x of b) { v = ((v << 8) | x) & 0xffff; bits += 8; while (bits >= 5) { bits -= 5; out += ABC[(v >> bits) & 31]; } }
  return bits ? out + ABC[(v << (5 - bits)) & 31] : out;
}
function unbase32(s: string) {
  let bits = 0, v = 0; const out: number[] = [];
  for (const c of s) { v = ((v << 5) | ABC.indexOf(c)) & 0xffff; bits += 5; if (bits >= 8) { bits -= 8; out.push((v >> bits) & 255); } }
  return Buffer.from(out);
}
export function totpAt(secret: string, step: number) {
  const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", unbase32(secret)).update(m).digest(), o = h[19]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** الخطوة التي يطابقها الرمز، مع سماح خطوة قبل وبعد لفرق الساعة. */
export function matchStep(secret: string, code: string, now = Date.now()) {
  const at = Math.floor(now / STEP);
  return [at, at - 1, at + 1].find((s) => timingSafeEqual(Buffer.from(totpAt(secret, s)), Buffer.from(code))) ?? null;
}
export const newSecret = () => base32(randomBytes(20));
/** رموز استرداد بخمسين بتاً، تُعرض مرة واحدة وتُحفظ تجزئتها. */
export const newRecovery = () => Array.from({ length: 8 }, () => base32(randomBytes(7)).slice(0, 10).replace(/(.{5})/, "$1-"));
export const recoveryHash = (code: string) => sha256(`recovery:${code.toUpperCase().replace(/[^A-Z2-7]/g, "")}`);
export const totpContext = (userId: string) => `totp:${userId}`;

/** يقبل رمز التطبيق أو رمز استرداد، ويستهلكه في الحالتين بأمر واحد حتى لا ينجح طلبان متزامنان بالرمز نفسه. */
export async function useCode(env: AppEnv, u: { id: string; totp_secret: string | null }, input: string) {
  const code = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\s-]/g, "");
  if (/^\d{6}$/.test(code)) {
    if (!u.totp_secret) return false;
    const step = matchStep(await decrypt(env.TOKEN_KEY, u.totp_secret, totpContext(u.id)), code);
    return step !== null && !!(await env.DB.prepare("UPDATE users SET totp_step=?1 WHERE id=?2 AND totp_step<?1").bind(step, u.id).run()).meta.changes;
  }
  const r = await env.DB.prepare(`UPDATE users SET recovery=(SELECT json_group_array(j.value) FROM json_each(users.recovery) j WHERE j.value<>?1)
    WHERE id=?2 AND EXISTS (SELECT 1 FROM json_each(users.recovery) j WHERE j.value=?1)`).bind(recoveryHash(code), u.id).run();
  return !!r.meta.changes;
}
