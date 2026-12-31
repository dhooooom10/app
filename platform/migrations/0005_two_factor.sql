-- التحقق بخطوتين (TOTP): السر مشفّر بـ TOKEN_KEY، ورموز الاسترداد تجزئات فقط
ALTER TABLE users ADD COLUMN totp_secret TEXT;
ALTER TABLE users ADD COLUMN totp_on INTEGER NOT NULL DEFAULT 0;
-- آخر خطوة زمنية قُبل رمزها: الرمز الواحد لا يُستخدم مرتين
ALTER TABLE users ADD COLUMN totp_step INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN recovery TEXT NOT NULL DEFAULT '[]';
