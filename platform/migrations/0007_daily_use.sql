-- عدّادات يومية: كتابات كل عميل (w:العميل)، والحملات المستأنفة (w:r:الحملة)، ورسائل الحساب الواحد (m:المستخدم).
-- حد الكتابة اليومي مشترك بين كل العملاء، فلكل عميل نصيب لا يتجاوزه.
CREATE TABLE daily_use (
  day INTEGER NOT NULL,
  scope TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, scope)
) WITHOUT ROWID;

-- محاولات رمز التحقق الخاطئة المتتالية، وموعد السماح بالمحاولة التالية
ALTER TABLE users ADD COLUMN code_fails INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN code_wait INTEGER NOT NULL DEFAULT 0;
