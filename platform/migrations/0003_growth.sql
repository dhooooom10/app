-- المرحلة الثالثة: مساعد الكتابة، وقياس التفاعل، وتمييز الأرقام، وتقدير التكلفة

ALTER TABLE wa_numbers ADD COLUMN label TEXT NOT NULL DEFAULT '';

-- آخر رد من المستلم على هذه الرسالة نفسها (تحدده Meta في context.id). لا نحفظ نص الرد، بل اسم زر الرسالة إن ضغطه.
ALTER TABLE campaign_messages ADD COLUMN replied_at INTEGER;
ALTER TABLE campaign_messages ADD COLUMN reply_button TEXT;
ALTER TABLE campaign_messages ADD COLUMN stopped_at INTEGER;

-- متوسط ما دفعه العميل فعلاً لكل رسالة، من تحليلات Meta لحسابه. يُحدَّث مرة في اليوم على الأكثر.
CREATE TABLE wa_costs (
  account_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  currency TEXT,
  rates TEXT NOT NULL DEFAULT '{}',              -- {"SA:MARKETING": 0.17}
  fetched_at INTEGER NOT NULL
);

-- عدّاد شهري فقط: لا يُحفظ ما كتبه العميل ولا ما اقترحه المساعد
CREATE TABLE ai_usage (
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  month INTEGER NOT NULL,
  used INTEGER NOT NULL,
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, month)
) WITHOUT ROWID;

UPDATE plans SET limits=json_set(limits, '$.ai_per_month', CASE id WHEN 'early' THEN 10 WHEN 'starter' THEN 50 WHEN 'growth' THEN 150 ELSE 500 END);
