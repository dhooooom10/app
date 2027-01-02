-- إضافات المتصفح المرتبطة بالحساب. السطر رمز ربط مؤقت أولاً، ثم مفتاح محدود بعد استعمال الرمز مرة واحدة.
-- لا تُحفظ هنا إلا بصمة المفتاح، ولا يصل رمز Meta إلى الإضافة أبداً.
CREATE TABLE extensions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  secret_hash TEXT NOT NULL UNIQUE,
  linked INTEGER NOT NULL DEFAULT 0,
  browser TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  used_at INTEGER,
  expires_at INTEGER NOT NULL
);
CREATE INDEX idx_extensions_user ON extensions(user_id);
