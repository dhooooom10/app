import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto";

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
const unb64 = (s: string) => new Uint8Array(Buffer.from(s, "base64"));

// scrypt بمعاملات OWASP (N=2^14, r=8, p=5) تناسب ذاكرة العامل.
const S = { N: 16384, r: 8, p: 5 };
const derive = (pw: string, salt: Uint8Array) =>
  new Promise<Buffer>((ok, no) => scrypt(pw.normalize("NFKC"), salt, 32, S, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `s1$${b64(salt)}$${b64(await derive(pw, salt))}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [, salt, hash] = stored.split("$");
  return timingSafeEqual(await derive(pw, unb64(salt!)), unb64(hash!));
}
/** تجزئة وهمية تُستخدم عندما لا يوجد الحساب حتى لا يكشف زمن الرد وجوده. */
export const DUMMY_HASH = `s1$${b64(new Uint8Array(16))}$${b64(new Uint8Array(32))}`;

export const newToken = () => randomBytes(32).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

async function aesKey(secret: string) {
  const raw = unb64(secret);
  if (raw.length !== 32) throw new Error("TOKEN_KEY must be 32 bytes, base64 encoded");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
/** context يربط النص المشفّر بصاحبه: نسخ الرمز إلى سجل عميل آخر يُفشل فك التشفير. */
export async function encrypt(secret: string, plain: string, context: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(context) }, await aesKey(secret), enc.encode(plain));
  return `v1.${b64(iv)}.${b64(new Uint8Array(ct))}`;
}
export async function decrypt(secret: string, stored: string, context: string) {
  const [, iv, ct] = stored.split(".");
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(iv!), additionalData: new TextEncoder().encode(context) }, await aesKey(secret), unb64(ct!));
  return new TextDecoder().decode(pt);
}

/** توقيع Meta: HMAC-SHA256 لجسم الطلب الخام بسر التطبيق. */
export async function verifySignature(secret: string, raw: ArrayBuffer, header: string | undefined) {
  if (!secret || !header?.startsWith("sha256=")) return false;
  const hex = header.slice(7);
  if (!/^[0-9a-f]{64}$/i.test(hex)) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, Buffer.from(hex, "hex"), raw);
}
