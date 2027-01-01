# ربط Meta والنشر

ابدأ بمتطلبات Meta لأنها الأطول زمناً، ومدتها عند Meta لا عندنا.

## 1. ما تفعله عند Meta

هذا ملخص. الخطوات كاملة مع نصوص المراجعة والتصوير في [meta-paper.md](meta-paper.md).

1. أنشئ محفظة تجارية (Business Portfolio) باسم منشأتك وأكمل **توثيق النشاط التجاري**.
2. أنشئ تطبيقاً من نوع Business وأضف منتج WhatsApp، وسجّل بصفة **Tech Provider**.
3. اطلب **Advanced Access** لصلاحيتي `whatsapp_business_management` و`whatsapp_business_messaging`. تطلب المراجعة تسجيلاً مصوراً لإنشاء قالب وإرسال رسالة.
4. من Facebook Login for Business أنشئ إعداد Embedded Signup واحتفظ برقمه (**Configuration ID**).
5. أضف `rasil.artmimi.app` إلى Allowed domains وValid OAuth redirect URIs.
6. أضف روابط `/privacy` و`/terms` و`/data-deletion`. نصها مسودة يجب أن يعتمدها صاحب المنشأة.

قبل اكتمال المراجعة يمكنك تجربة الربط بحسابات مضافة إلى التطبيق بدور مطوّر أو مختبِر.

## 2. النشر على Cloudflare

تحتاج إلى خطة Workers Paid، وهي [5 دولارات شهرياً على الأقل](https://developers.cloudflare.com/workers/platform/pricing/). الخطة المجانية [تحدد المعالجة بـ 10 مللي ثانية للطلب](https://developers.cloudflare.com/workers/platform/limits/)، وتشفير كلمة المرور وحده يحتاج نحو 135. فعّل أيضاً خدمة R2 مرة واحدة من اللوحة.

```bash
npx wrangler login
```

```bash
npm run setup
```

ينشئ الأمر الثاني القاعدة ومساحة الملفات وقوائم الانتظار، وينشر المنصة، ويولّد مفتاح التشفير `TOKEN_KEY`. تكراره آمن ولا يستبدل شيئاً موجوداً. العنوان `https://rasil.artmimi.app` مكتوب في `wrangler.jsonc`، وتنشئ Cloudflare [سجله وشهادته تلقائياً](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

**حدود هذا النشر:**

- يُنشر في الحساب الذي يملك `artmimi.app` وحده، بمفتاح خاص برَسِل.
- لا يُلمس `artmimi.app` نفسه ولا `www` ولا سجلاتهما. كل ما يُضاف ينتهي بـ `rasil.artmimi.app`.
- لا يُنشر شيء على `hemm.org.sa` أو ما تحته، ولا يُستخدم مفتاح «همم».

**صلاحيات المفتاح** (قالب Edit Cloudflare Workers مع إضافتين): ‏D1 Edit وQueues Edit على الحساب، و[Workers Routes Edit](https://developers.cloudflare.com/workers/authorization/workers/) على النطاق `artmimi.app` فقط. قبل أول نشر تأكد أن المفتاح يرى هذا النطاق.

| البند | التكلفة |
|---|---|
| Workers Paid | [5 دولارات شهرياً](https://developers.cloudflare.com/workers/platform/pricing/)، تشمل 10 ملايين طلب |
| R2 | [مجاني حتى 10 جيجابايت](https://developers.cloudflare.com/r2/pricing/) |
| Resend | [مجاني حتى 3,000 رسالة شهرياً و100 يومياً](https://resend.com/pricing)، ثم 20 دولاراً شهرياً |

`TOKEN_KEY` محفوظ في Cloudflare فقط ولا يُعرض. حذفه أو استبداله يعني أن يعيد كل العملاء ربط أرقامهم، وألا يدخل من فعّل التحقق بخطوتين إلا برمز استرداد.

للتحديثات اللاحقة:

```bash
npm run deploy
```

## 3. القيم والأسرار

الأسرار تُضاف من لوحة Cloudflare: ‏Workers ← ‏`rasel-platform` ← ‏Settings ← ‏Variables and Secrets، بنوع **Secret**:

| السر | القيمة |
|---|---|
| `PLATFORM_ADMINS` | بريدك. من يسجل به ويؤكده يصبح مالك المنصة |
| `RESEND_API_KEY` | من حسابك في Resend. دونه لا تصل رسائل التأكيد ولا تُطلق حملة |
| `META_APP_SECRET` | من تطبيق Meta |
| `META_WEBHOOK_VERIFY_TOKEN` | نص عشوائي تختاره وتكتبه نفسه في لوحة Meta |
| `SIGNUP_EMAILS` | بريد من تسمح لهم بالتسجيل قبل الافتتاح، بفواصل. ضع فيه حساب مراجع Meta |
| `ANTHROPIC_API_KEY` | اختياري لمساعد الكتابة. ضع له حد إنفاق شهرياً |

أما `META_APP_ID` و`META_CONFIG_ID` فيُكتبان في `wrangler.jsonc` ثم يُعاد النشر.

**بريد الإرسال:** أضف `rasil.artmimi.app` في Resend ← Domains (لا النطاق الأصلي)، ثم أضف السجلات التي يعرضها في DNS لدى Cloudflare كما هي، ودون تفعيل Proxy. يجب أن ينتهي اسم كل سجل بـ `rasil`، فإن ظهر سجل على النطاق الأصلي فتوقف. المرسل هو `no-reply@rasil.artmimi.app`، ولا يعمل البريد قبل أن تصبح الحالة Verified.

**لتغيير العنوان:** غيّر `routes` و`APP_URL` و`MAIL_FROM` في `wrangler.jsonc` معاً، وأعد النشر، ثم حدّث العنوان لدى Meta وMoyasar وResend.

**التسجيل مغلق افتراضياً** إلا للمدعوين. لفتحه للجميع اجعل `SIGNUPS` في `wrangler.jsonc` بقيمة `open` وأعد النشر.

## 4. الـ Webhook

في تطبيق Meta ← WhatsApp ← Configuration:

- Callback URL: ‏`https://rasil.artmimi.app/webhooks/meta`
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
3. في لوحة Moyasar أضف Webhook إلى `https://rasil.artmimi.app/webhooks/moyasar` لأحداث الدفع والاسترداد. إن طلبت رمز تحقق فستجده في لوحة المالك ← السجلات.
4. افتح `/admin` بحساب المالك، وفعّل له **التحقق بخطوتين** من «الحساب والفريق».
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
