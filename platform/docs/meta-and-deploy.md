# ربط Meta والنشر

ابدأ بمتطلبات Meta لأنها الأطول زمناً، ومدتها عند Meta لا عندنا.

## 1. ما تفعله عند Meta

هذا ملخص. الخطوات كاملة مع نصوص المراجعة والتصوير في [meta-paper.md](meta-paper.md).

1. أنشئ محفظة تجارية (Business Portfolio) باسم منشأتك وأكمل **توثيق النشاط التجاري**.
2. أنشئ تطبيقاً من نوع Business وأضف منتج WhatsApp، وسجّل بصفة **Tech Provider**.
3. اطلب **Advanced Access** لصلاحيتي `whatsapp_business_management` و`whatsapp_business_messaging`. تطلب المراجعة تسجيلاً مصوراً لإنشاء قالب وإرسال رسالة.
4. من Facebook Login for Business أنشئ إعداد Embedded Signup واحتفظ برقمه (**Configuration ID**).
5. أضف نطاقك (HTTPS) إلى Allowed domains وValid OAuth redirect URIs.
6. أضف روابط `/privacy` و`/terms` و`/data-deletion`. نصها مسودة يجب أن يعتمدها صاحب المنشأة.

قبل اكتمال المراجعة يمكنك تجربة الربط بحسابات مضافة إلى التطبيق بدور مطوّر أو مختبِر.

## 2. موارد Cloudflare

```bash
npx wrangler d1 create rasel
```

ضع `database_id` الناتج في `wrangler.jsonc`، ثم:

```bash
npx wrangler r2 bucket create rasel-media
```

```bash
npx wrangler queues create rasel-webhooks
```

```bash
npx wrangler queues create rasel-webhooks-dlq
```

واملأ في `wrangler.jsonc` القيم: `APP_URL` (نطاقك)، `META_APP_ID`، `META_CONFIG_ID`، `MAIL_FROM`.

## 3. النشر والأسرار

```bash
npm run deploy
```

ثم أضف كل سر، ويطلب الأمر القيمة دون إظهارها:

```bash
npx wrangler secret put META_APP_SECRET
```

```bash
npx wrangler secret put META_WEBHOOK_VERIFY_TOKEN
```

```bash
npx wrangler secret put RESEND_API_KEY
```

```bash
openssl rand -base64 32 | npx wrangler secret put TOKEN_KEY
```

ومساعد الكتابة اختياري، ويبقى مخفياً دون مفتاحه. أنشئ المفتاح من https://platform.claude.com وضع له حد إنفاق شهرياً:

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

- `META_WEBHOOK_VERIFY_TOKEN` نص عشوائي تختاره وتكتبه نفسه في لوحة Meta.
- `TOKEN_KEY` يشفّر رموز عملائك. احتفظ بنسخة منه في مدير كلمات مرور: ضياعه يعني أن يعيد كل العملاء ربط أرقامهم.
- دون `RESEND_API_KEY` و`MAIL_FROM` لا تصل رسائل التأكيد، ولا يستطيع أحد إطلاق حملة.

## 4. الـ Webhook

في تطبيق Meta ← WhatsApp ← Configuration:

- Callback URL: ‏`https://نطاقك/webhooks/meta`
- Verify token: القيمة نفسها أعلاه
- الحقول: `messages`، `message_template_status_update`، `phone_number_quality_update`، `business_capability_update`، `account_update`، `user_preferences`

## 5. الدفع عبر Moyasar ولوحة المالك

1. افتح حساب تاجر في Moyasar باسم منشأتك. المبالغ تدخل هذا الحساب مباشرة ولا تمر بالمنصة. طرق الدفع التي تظهر للعميل (مدى، البطاقات، Apple Pay) هي المفعّلة في حسابك.
2. ابدأ بالمفتاح التجريبي `sk_test_`:

```bash
npx wrangler secret put MOYASAR_SECRET_KEY
```

```bash
openssl rand -hex 24
```

```bash
npx wrangler secret put MOYASAR_WEBHOOK_SECRET
```

   الأمر الأوسط يولّد نصاً عشوائياً: ضعه في السر الأخير، وفي خانة Secret Token لدى Moyasar.
3. في لوحة Moyasar أضف Webhook إلى `https://نطاقك/webhooks/moyasar` لأحداث الدفع والاسترداد. إن طلبت رمز تحقق فستجده في لوحة المالك ← السجلات.
4. حدّد بريدك مالكاً للمنصة، ثم سجّل به وأكّده وافتح `/admin`:

```bash
npx wrangler secret put PLATFORM_ADMINS
```

5. من «إعدادات البيع» أدخل اسم المنشأة. الدفع مغلق إلى أن يُحفظ.
6. من «الباقات» اعتمد أسعارك وحدودك. **الأسعار الحالية أمثلة.**
7. بعد نجاح التجربة استبدل المفتاح بـ `sk_live_`. الفواتير الحقيقية تبدأ من `INV-000001` منفصلة عن التجريبية.

**الضريبة:** إن كنت مسجلاً في ضريبة القيمة المضافة تصدر فاتورة مبسطة برمز QR. المنصة **لا** تنفذ الربط والتكامل مع منصة «فاتورة» (المرحلة الثانية لدى هيئة الزكاة والضريبة والجمارك) ولا توقّع الفواتير. راجع محاسبك في ما يلزمك قبل البيع، ومنه فواتير الشركات المسجلة.

## 6. التحقق قبل فتح التسجيل

- [ ] سجّل حساباً ويصل بريد التأكيد
- [ ] اربط رقماً تجريبياً، ويظهر «جاهز للإرسال»
- [ ] أضف وسيلة دفع في مدير واتساب
- [ ] أرسل قالباً ويصل اعتماده تلقائياً
- [ ] أرسل حملة تجريبية إلى رقمين تملكهما، وراقب «تم التسليم» ثم «مقروءة»
- [ ] اضغط «إيقاف الرسائل» من أحدهما وتأكد أنه دخل قائمة المنع
- [ ] جرّب مساعد الكتابة بعشرة أهداف من عملك، وراجع جودة العربية
- [ ] بعد أول رسائل مدفوعة، قارن تقدير التكلفة بفاتورة Meta
- [ ] افصل الحساب وأعد ربطه
- [ ] اشترك ببطاقة Moyasar التجريبية وتأكد من التفعيل والفاتورة، ثم جرّب بطاقة مرفوضة
- [ ] تأكد أن «جاهزية المنصة» في لوحة المالك تعرض آخر إشعار من Moyasar
- [ ] نفّذ استرداداً من لوحة المالك وطابقه مع لوحة Moyasar
- [ ] بعد المفتاح الحقيقي: ادفع مبلغاً صغيراً وتأكد من وصوله إلى حسابك
