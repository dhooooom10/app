-- كل جدول يخص عميلاً يحمل tenant_id، والمفاتيح الأجنبية المركّبة (tenant_id, id)
-- تمنع على مستوى قاعدة البيانات ربط سجل عميل بسجل عميل آخر.

CREATE TABLE plans (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  limits TEXT NOT NULL,               -- JSON: {numbers, contacts, messages_per_month, storage_mb}
  active INTEGER NOT NULL DEFAULT 1
);
-- الباقات المدفوعة تأتي في المرحلة الثانية؛ هذه باقة الإطلاق التجريبي وحدودها تُعدَّل من هنا لا من الكود.
INSERT INTO plans VALUES ('early', 'الإطلاق التجريبي', 'Early access',
  '{"numbers":2,"contacts":25000,"messages_per_month":20000,"storage_mb":200}', 1);

CREATE TABLE tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'company',          -- company | nonprofit | individual | education | government
  status TEXT NOT NULL DEFAULT 'active',         -- active | suspended
  plan_id TEXT NOT NULL DEFAULT 'early' REFERENCES plans(id),
  country TEXT NOT NULL DEFAULT 'SA',
  timezone TEXT NOT NULL DEFAULT 'Asia/Riyadh',
  created_at INTEGER NOT NULL
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  email_verified_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE memberships (
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','admin','operator','viewer')),
  PRIMARY KEY (tenant_id, user_id)
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE auth_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('verify_email','reset_password')),
  expires_at INTEGER NOT NULL
);

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT,
  action TEXT NOT NULL,
  target_id TEXT,
  meta TEXT,
  ip TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_audit_tenant ON audit_logs(tenant_id, created_at DESC);

CREATE TABLE integration_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  message TEXT NOT NULL,
  meta TEXT,
  created_at INTEGER NOT NULL
);

-- حساب واتساب للأعمال (WABA / Messaging account)
CREATE TABLE wa_accounts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  waba_id TEXT NOT NULL UNIQUE,                  -- لا يُربط الحساب نفسه بعميلين
  business_id TEXT,
  name TEXT,
  token_enc TEXT,                                -- AES-256-GCM
  status TEXT NOT NULL DEFAULT 'connected',      -- connected | needs_reauth | restricted | disconnected
  status_reason TEXT,
  limit_tier TEXT,                               -- TIER_250 ... TIER_UNLIMITED (حد المحفظة التجارية)
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (tenant_id, id)
);

CREATE TABLE wa_numbers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  phone_number_id TEXT NOT NULL UNIQUE,
  display_phone TEXT,
  verified_name TEXT,
  name_status TEXT,
  quality TEXT,                                  -- GREEN | YELLOW | RED | UNKNOWN
  status TEXT,                                   -- CONNECTED | PENDING | ... كما تعيدها Meta
  is_on_biz_app INTEGER NOT NULL DEFAULT 0,
  pin_enc TEXT,
  synced_at INTEGER,
  created_at INTEGER NOT NULL,
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, account_id) REFERENCES wa_accounts(tenant_id, id) ON DELETE CASCADE
);

CREATE TABLE contacts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,                           -- E.164 دون +
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  org TEXT NOT NULL DEFAULT '',
  fields TEXT NOT NULL DEFAULT '{}',
  search TEXT NOT NULL DEFAULT '',               -- نص مطبَّع للبحث العربي
  consent TEXT NOT NULL DEFAULT 'none' CHECK (consent IN ('granted','none','revoked')),
  consent_source TEXT,
  consent_at INTEGER,
  last_inbound_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (tenant_id, phone),
  UNIQUE (tenant_id, id)
);
CREATE INDEX idx_contacts_list ON contacts(tenant_id, created_at DESC, id);

CREATE TABLE groups (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  origin TEXT NOT NULL DEFAULT 'manual',         -- manual | import
  created_at INTEGER NOT NULL,
  UNIQUE (tenant_id, name),
  UNIQUE (tenant_id, id)
);

CREATE TABLE group_members (
  tenant_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  contact_id TEXT NOT NULL,
  PRIMARY KEY (group_id, contact_id),
  FOREIGN KEY (tenant_id, group_id) REFERENCES groups(tenant_id, id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id, contact_id) REFERENCES contacts(tenant_id, id) ON DELETE CASCADE
) WITHOUT ROWID;
CREATE INDEX idx_members_contact ON group_members(contact_id);

-- قائمة منع الإرسال: مستقلة عن جهات الاتصال حتى تبقى فعّالة بعد حذف الجهة أو إعادة استيرادها
CREATE TABLE suppressions (
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  reason TEXT NOT NULL,                          -- opt_out | meta_opt_out | blocked | manual
  created_at INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, phone)
) WITHOUT ROWID;

CREATE TABLE imports (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  group_id TEXT,
  consent_source TEXT,
  consent_at INTEGER,
  created_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  invalid_count INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE media (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('IMAGE','VIDEO','DOCUMENT')),
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  file_name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (tenant_id, id)
);

CREATE TABLE templates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  account_id TEXT,                               -- فارغ ما دام مسودة لم تُرسل إلى Meta
  meta_id TEXT,
  name TEXT,                                     -- الاسم لدى Meta
  title TEXT NOT NULL,                           -- الاسم الذي يراه العميل
  language TEXT NOT NULL DEFAULT 'ar',
  category TEXT NOT NULL DEFAULT 'MARKETING',
  status TEXT NOT NULL DEFAULT 'DRAFT',          -- DRAFT | PENDING | APPROVED | REJECTED | PAUSED | DISABLED ...
  reason TEXT,
  named INTEGER NOT NULL DEFAULT 1,              -- متغيرات بأسماء (parameter_format=NAMED)
  supported INTEGER NOT NULL DEFAULT 1,          -- 0: قالب متزامن بمكونات لا تدعمها المنصة بعد
  header_type TEXT NOT NULL DEFAULT 'NONE',      -- NONE | TEXT | IMAGE | VIDEO | DOCUMENT
  header_text TEXT NOT NULL DEFAULT '',
  header_media_id TEXT,
  body TEXT NOT NULL DEFAULT '',
  footer TEXT NOT NULL DEFAULT '',
  buttons TEXT NOT NULL DEFAULT '[]',
  examples TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, account_id) REFERENCES wa_accounts(tenant_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX idx_templates_meta ON templates(account_id, meta_id) WHERE meta_id IS NOT NULL;
CREATE INDEX idx_templates_tenant ON templates(tenant_id, updated_at DESC);

CREATE TABLE campaigns (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  number_id TEXT,
  template_id TEXT,
  header_media_id TEXT,
  audience TEXT NOT NULL DEFAULT '{"type":"none"}',
  var_map TEXT NOT NULL DEFAULT '{}',
  is_test INTEGER NOT NULL DEFAULT 0,
  rate INTEGER NOT NULL DEFAULT 15,              -- رسالة/ثانية
  timezone TEXT NOT NULL DEFAULT 'Asia/Riyadh',
  scheduled_at INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','running','paused','completed','cancelled')),
  reason TEXT,                                   -- سبب الإيقاف أو الانتظار
  total INTEGER NOT NULL DEFAULT 0,
  preflight TEXT,                                -- لقطة نتيجة الفحص وقت الإطلاق
  meta_media_id TEXT,
  started_at INTEGER,
  resumed_at INTEGER,
  finished_at INTEGER,
  created_by TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, number_id) REFERENCES wa_numbers(tenant_id, id),
  FOREIGN KEY (tenant_id, template_id) REFERENCES templates(tenant_id, id)
);
CREATE INDEX idx_campaigns_tenant ON campaigns(tenant_id, created_at DESC);
CREATE INDEX idx_campaigns_sender ON campaigns(number_id, status, started_at);
CREATE INDEX idx_campaigns_due ON campaigns(status, scheduled_at);

-- طابور الإرسال الدائم + سجل حالة كل مستلم
CREATE TABLE campaign_messages (
  id TEXT PRIMARY KEY,                           -- يُمرَّر إلى Meta في biz_opaque_callback_data
  tenant_id TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  contact_id TEXT,
  phone TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  params TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN
    ('pending','sending','unknown','accepted','sent','delivered','read','failed','skipped','cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL DEFAULT 0,
  wamid TEXT,
  error_code INTEGER,
  error_detail TEXT,
  claimed_at INTEGER,
  accepted_at INTEGER,
  sent_at INTEGER,
  delivered_at INTEGER,
  read_at INTEGER,
  failed_at INTEGER,
  UNIQUE (campaign_id, phone),
  FOREIGN KEY (tenant_id, campaign_id) REFERENCES campaigns(tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_msg_queue ON campaign_messages(campaign_id, status, next_attempt_at);
CREATE INDEX idx_msg_wamid ON campaign_messages(wamid) WHERE wamid IS NOT NULL;
CREATE INDEX idx_msg_limit ON campaign_messages(account_id, accepted_at, phone);
CREATE INDEX idx_msg_tenant_time ON campaign_messages(tenant_id, accepted_at);
CREATE INDEX idx_msg_contact ON campaign_messages(contact_id);
