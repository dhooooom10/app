# ربط Meta والنشر

ابدأ بمتطلبات Meta لأنها الأطول زمناً، ومدتها عند Meta لا عندنا.

## 1. ما تفعله عند Meta

1. أنشئ محفظة تجارية (Business Portfolio) باسم منشأتك وأكمل **توثيق النشاط التجاري**.
2. أنشئ تطبيقاً من نوع Business وأضف منتج WhatsApp، وسجّل بصفة **Tech Provider**.
3. اطلب **Advanced Access** لصلاحيتي `whatsapp_business_management` و`whatsapp_business_messaging`. تطلب المراجعة تسجيلاً مصوراً لإنشاء قالب وإرسال رسالة.
4. من Facebook Login for Business أنشئ إعداد Embedded Signup واحتفظ برقمه (**Configuration ID**).
5. أضف نطاقك (HTTPS) إلى Allowed domains وValid OAuth redirect URIs.
6. أضف رابط سياسة الخصوصية ورابط تعليمات حذف البيانات. **هاتان الصفحتان غير موجودتين في المنصة**، ويجب أن يعتمد نصهما صاحب المنشأة.

قبل اكتمال المراجعة يمكنك تجربة الربط بحسابات مضافة إلى التطبيق بدور مطوّر أو مختبِر.

## 2. موارد Cloudflare

```bash
npx wrangler d1 create nidaa
```

ضع `database_id` الناتج في `wrangler.jsonc`، ثم:

```bash
npx wrangler r2 bucket create nidaa-media
```

```bash
npx wrangler queues create nidaa-webhooks
```

```bash
npx wrangler queues create nidaa-webhooks-dlq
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

- `META_WEBHOOK_VERIFY_TOKEN` نص عشوائي تختاره وتكتبه نفسه في لوحة Meta.
- `TOKEN_KEY` يشفّر رموز عملائك. احتفظ بنسخة منه في مدير كلمات مرور: ضياعه يعني أن يعيد كل العملاء ربط أرقامهم.
- دون `RESEND_API_KEY` و`MAIL_FROM` لا تصل رسائل التأكيد، ولا يستطيع أحد إطلاق حملة.

## 4. الـ Webhook

في تطبيق Meta ← WhatsApp ← Configuration:

- Callback URL: ‏`https://نطاقك/webhooks/meta`
- Verify token: القيمة نفسها أعلاه
- الحقول: `messages`، `message_template_status_update`، `phone_number_quality_update`، `business_capability_update`، `account_update`، `user_preferences`

## 5. التحقق قبل فتح التسجيل

- [ ] سجّل حساباً ويصل بريد التأكيد
- [ ] اربط رقماً تجريبياً، ويظهر «جاهز للإرسال»
- [ ] أضف وسيلة دفع في مدير واتساب
- [ ] أرسل قالباً ويصل اعتماده تلقائياً
- [ ] أرسل حملة تجريبية إلى رقمين تملكهما، وراقب «وصلت» ثم «قُرئت»
- [ ] اضغط «إيقاف الرسائل» من أحدهما وتأكد أنه دخل قائمة المنع
- [ ] افصل الحساب وأعد ربطه
