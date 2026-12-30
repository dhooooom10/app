-- مراجعة الأمان والجودة قبل فتح التسجيل

-- موعد انتهاء صلاحية الربط كما تعلنه Meta (NULL: لا ينتهي أو غير معروف)، وآخر مرحلة تذكير أُرسلت
ALTER TABLE wa_accounts ADD COLUMN token_expires_at INTEGER;
ALTER TABLE wa_accounts ADD COLUMN reminded INTEGER NOT NULL DEFAULT 0;

-- عملاء استخدموا القسيمة ثم حذفوا حساباتهم: عدد فقط، كي لا يعيد الحذف فتح قسيمة محدودة العدد
ALTER TABLE coupons ADD COLUMN gone INTEGER NOT NULL DEFAULT 0;

-- نتائج الحملة المجمدة: تُحسب مرة واحدة بعد 30 يوماً من انتهائها، فلا يُعاد عدّ الرسائل القديمة مع كل عرض للقائمة
ALTER TABLE campaigns ADD COLUMN counts TEXT;
CREATE INDEX idx_msg_tenant_failed ON campaign_messages(tenant_id, failed_at) WHERE failed_at IS NOT NULL;
