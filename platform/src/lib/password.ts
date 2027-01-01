import { scryptAsync } from "@noble/hashes/scrypt.js";

/**
 * كلمة المرور لا تغادر الجهاز. نشتق منها هنا مفتاحاً بـ scrypt بمعاملات OWASP، والخادم لا يقبل غيره ولا يحفظه إلا مجزأً بسره.
 * من يسرق القاعدة يدفع كلفة scrypt كاملة عن كل تخمين كما لو حُسبت في الخادم، والحساب لا يستهلك معالجة الخادم.
 * تغيير أي قيمة هنا يبطل كل كلمات المرور المحفوظة.
 */
export async function passKey(email: string, password: string) {
  const k = await scryptAsync(password.normalize("NFKC"), `rasel:v1:${email.trim().toLowerCase()}`, { N: 16384, r: 8, p: 5, dkLen: 32 });
  return btoa(String.fromCharCode(...k)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
