-- المرحلة الثانية: الباقات والاشتراكات والدفع والقسائم والفريق. كل المبالغ بالهللة، والأسعار شاملة للضريبة إن وُجدت.

ALTER TABLE plans ADD COLUMN description_ar TEXT NOT NULL DEFAULT '';
ALTER TABLE plans ADD COLUMN description_en TEXT NOT NULL DEFAULT '';
ALTER TABLE plans ADD COLUMN price_month INTEGER;                 -- NULL: لا تُباع بهذه المدة
ALTER TABLE plans ADD COLUMN price_year INTEGER;
ALTER TABLE plans ADD COLUMN public INTEGER NOT NULL DEFAULT 1;   -- 0: لا تظهر للعملاء (اتفاق خاص)
ALTER TABLE plans ADD COLUMN sort INTEGER NOT NULL DEFAULT 0;

-- الباقة المجانية: ما يحصل عليه من لا اشتراك ساري له. الأسعار والحدود كلها مبدئية وتُعدَّل من لوحة المالك.
UPDATE plans SET name_ar='المجانية', name_en='Free', description_ar='لتجربة المنصة برقمك', description_en='Try the platform with your number',
  limits='{"users":1,"numbers":1,"contacts":200,"messages_per_month":100,"campaigns_per_month":5,"storage_mb":50,"scheduling":false}' WHERE id='early';
INSERT INTO plans (id,name_ar,name_en,description_ar,description_en,price_month,price_year,public,sort,limits) VALUES
 ('starter','البداية','Starter','للأعمال الصغيرة','For small businesses',4900,49000,1,1,'{"users":1,"numbers":1,"contacts":2000,"messages_per_month":2000,"campaigns_per_month":30,"storage_mb":200,"scheduling":true}'),
 ('growth','النمو','Growth','لحملات منتظمة وفريق صغير','For regular campaigns and a small team',14900,149000,1,2,'{"users":3,"numbers":2,"contacts":10000,"messages_per_month":15000,"campaigns_per_month":null,"storage_mb":1000,"scheduling":true}'),
 ('business','الأعمال','Business','لقوائم كبيرة وأكثر من رقم','For large lists and several numbers',29900,299000,1,3,'{"users":10,"numbers":5,"contacts":50000,"messages_per_month":60000,"campaigns_per_month":null,"storage_mb":5000,"scheduling":true}');

ALTER TABLE tenants ADD COLUMN vat_number TEXT NOT NULL DEFAULT '';
ALTER TABLE tenants ADD COLUMN billing_address TEXT NOT NULL DEFAULT '';

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

-- كل صف مدة واحدة مدفوعة أو ممنوحة، فالجدول هو سجل الاشتراكات أيضاً. الحدود لقطة وقت الشراء فلا يُنقصها تعديل لاحق للباقة.
CREATE TABLE subscriptions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  period TEXT NOT NULL CHECK (period IN ('month','year','custom')),
  limits TEXT NOT NULL,
  amount INTEGER NOT NULL,                       -- قيمة المدة بعد الخصم، ويُحسب منها رصيد الترقية
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','replaced','refunded','ended')),
  order_id TEXT UNIQUE,                          -- NULL: منحها المالك
  note TEXT NOT NULL DEFAULT '',
  reminded INTEGER NOT NULL DEFAULT 0,           -- آخر تذكير أُرسل
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_subs_tenant ON subscriptions(tenant_id, status, ends_at);
CREATE INDEX idx_subs_due ON subscriptions(status, ends_at);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  period TEXT NOT NULL CHECK (period IN ('month','year')),
  kind TEXT NOT NULL CHECK (kind IN ('new','renew','upgrade','change')),
  replaces TEXT,                                 -- الاشتراك الذي تحل محله الترقية
  limits TEXT NOT NULL,
  list_amount INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  credit INTEGER NOT NULL DEFAULT 0,
  amount INTEGER NOT NULL,
  vat_rate INTEGER NOT NULL DEFAULT 0,
  coupon_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','refunded','cancelled','expired')),
  refunded INTEGER NOT NULL DEFAULT 0,
  provider TEXT NOT NULL,                        -- moyasar | none (خصم كامل)
  provider_ref TEXT,
  pay_url TEXT,
  live INTEGER NOT NULL DEFAULT 0,
  run TEXT,                                      -- يضمن تنفيذ التفعيل مرة واحدة
  created_by TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  checked_at INTEGER NOT NULL DEFAULT 0,
  paid_at INTEGER
);
CREATE UNIQUE INDEX idx_orders_ref ON orders(provider, provider_ref) WHERE provider_ref IS NOT NULL;
CREATE UNIQUE INDEX idx_orders_pending ON orders(tenant_id) WHERE status='pending';   -- طلب معلّق واحد لكل عميل
CREATE INDEX idx_orders_time ON orders(created_at DESC);

-- كل محاولة دفع كما تعيدها البوابة، الناجحة والفاشلة. لا تُحفظ أي بيانات بطاقة.
CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  amount INTEGER NOT NULL,
  refunded INTEGER NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT '',               -- mada | visa | applepay ...
  message TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_payments_order ON payments(order_id);

-- مستندات محاسبية نهائية: لا تُعدَّل ولا تُحذف مع حساب العميل، ولذلك بلا مفتاح أجنبي.
CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  live INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('invoice','credit_note')),
  related_id TEXT,
  tenant_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  seller TEXT NOT NULL,
  buyer TEXT NOT NULL,
  lines TEXT NOT NULL,
  total INTEGER NOT NULL,
  vat_rate INTEGER NOT NULL,
  vat INTEGER NOT NULL,
  method TEXT NOT NULL DEFAULT '',
  issued_at INTEGER NOT NULL,
  UNIQUE (live, seq)
);
CREATE INDEX idx_invoices_tenant ON invoices(tenant_id, issued_at DESC);
CREATE INDEX idx_invoices_time ON invoices(live, issued_at);
CREATE UNIQUE INDEX idx_invoices_order ON invoices(order_id) WHERE type='invoice';

CREATE TABLE coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('percent','fixed')),
  value INTEGER NOT NULL,                        -- نسبة أو هللات
  starts_at INTEGER,
  ends_at INTEGER,
  max_customers INTEGER,                         -- NULL: بلا حد
  cycles INTEGER,                                -- مرات الخصم للعميل الواحد؛ 1: مرة، NULL: كل تجديد
  min_amount INTEGER NOT NULL DEFAULT 0,
  plan_ids TEXT,                                 -- JSON أو NULL لكل الباقات
  restricted INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE coupon_targets (
  coupon_id TEXT NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('tenant','email','phone')),
  value TEXT NOT NULL,
  PRIMARY KEY (coupon_id, kind, value)
) WITHOUT ROWID;
CREATE TABLE coupon_redemptions (
  order_id TEXT PRIMARY KEY,
  coupon_id TEXT NOT NULL REFERENCES coupons(id),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('reserved','used','released')),
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_redemptions ON coupon_redemptions(coupon_id, status, tenant_id);

CREATE TABLE invites (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','operator','viewer')),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (tenant_id, email)
);

-- عمليات مالك المنصة، منفصلة عن سجلات العملاء
CREATE TABLE admin_logs (
  id TEXT PRIMARY KEY,
  user_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  meta TEXT,
  created_at INTEGER NOT NULL
);
