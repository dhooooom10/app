import { randomBytes, timingSafeEqual, createHash, createHmac } from "node:crypto";

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
const unb64 = (s: string) => new Uint8Array(Buffer.from(s, "base64"));

/**
 * المتصفح يشتق المفتاح من كلمة المرور بـ scrypt (انظر src/lib/password.ts)، فلا تصلنا هي أبداً.
 * ما يصلنا 256 بت، فيكفيه HMAC بسر الخادم: تسريب القاعدة وحدها لا يسمح حتى ببدء التخمين.
 */
export const PASS_KEY = /^[A-Za-z0-9_-]{43}$/;
export const hashPassKey = (secret: string, key: string) => {
  if (unb64(secret ?? "").length !== 32) throw new Error("TOKEN_KEY must be 32 bytes, base64 encoded");
  return `k1$${createHmac("sha256", unb64(secret)).update(`password:${key}`).digest("base64")}`;
};
export function verifyPassKey(secret: string, key: string, stored: string | undefined) {
  const a = Buffer.from(hashPassKey(secret, key)), b = Buffer.from(stored ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}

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
