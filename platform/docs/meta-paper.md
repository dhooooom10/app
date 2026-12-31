# ورقة الارتباط بـ Meta

رَسِل واتساب | RASEL WhatsApp. المتطلبات كما نشرتها Meta حتى 30 ديسمبر 2026.

**الهدف:** أن يشترك أي نشاط تجاري في المنصة ويربط رقمه بنفسه من نافذة Meta، دون تدخل منك. الصفة التي تحتاجها اسمها **Tech Provider**: أنت تقدم المنصة، وعميلك يملك حسابه ويدفع رسوم الرسائل إلى Meta مباشرة. لا تحتاج أن تكون Solution Partner. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/overview)

## أين تقف الآن

| الجزء | الحالة |
|---|---|
| نافذة الربط والقوالب والإرسال والإشعارات | مبنية ومختبرة على محاكٍ، ولم تُجرَّب مع Meta |
| صفحات الخصوصية والشروط وحذف البيانات | جاهزة، وتنتظر اعتمادك |
| أيقونة التطبيق ونصوص المراجعة وخطوات التصوير | جاهزة في هذه الورقة |
| السجل التجاري والنطاق وتوثيق النشاط والتطبيق | **عليك أنت**، ولا يستطيع غيرك إكمالها |

**ابدأ اليوم بمسارين معاً:** استخراج السجل وتوثيق النشاط التجاري (الخطوة 2)، والتجربة على أرقامك.

## 1. جهّز هذه الأشياء أولاً

| المطلوب | ملاحظة |
|---|---|
| سجل تجاري ساري | الوثيقة الأساسية للتوثيق في السعودية بحسب مصادر غير رسمية. اختر من القائمة التي تعرضها لك Meta |
| الاسم والعنوان والهاتف كما في السجل حرفياً | أي اختلاف بينها وبين بيانات Meta سبب شائع للرفض |
| نطاق خاص، مثل `rasel.example` | لا يلزم للتجربة على أرقامك. اشترِه قبل طلب المراجعة، دون كلمة WhatsApp |
| بريد على النطاق | للدعم وللتواصل مع Meta |
| حساب فيسبوك شخصي حقيقي مع التحقق بخطوتين | يصبح مدير المحفظة التجارية. قد تطلب Meta هويتك وصورة شخصية |
| رقم جوال للتجربة | يفضّل رقم جديد لم يُستخدم في واتساب |
| بطاقة بنكية للتجربة | لرسوم رسائل الاختبار عند Meta |

إن لم يكن لديك سجل بعد، فابدأ بالخطوات 1 ومن 3 إلى 7 على أرقامك، وأكمل الخطوة 2 عند صدوره. لم أجد مصدراً رسمياً يؤكد قبول وثيقة العمل الحر.

## 2. الخطوات بالترتيب

كل خطوة تعتمد على ما قبلها.

### الخطوة 1: انشر المنصة

تطلب Meta روابط تعمل بـ HTTPS. يمكنك البدء بعنوان Cloudflare المجاني ثم الانتقال إلى نطاقك. بعد النشر يكون لديك:

- الخصوصية: `https://نطاقك/privacy`
- الشروط: `https://نطاقك/terms`
- حذف البيانات: `https://نطاقك/data-deletion`

الصفحات جاهزة في المنصة، وتأخذ اسم منشأتك وبريدك من لوحة المالك. **اقرأ نصها واعتمده، ويفضّل مع مختص نظامي.**

ضع بريدك في `PLATFORM_ADMINS`، ثم سجّل به وأكّده وفعّل **التحقق بخطوتين**. التسجيل مغلق لغير المدعوين إلى أن تفتحه في الخطوة 9.

### الخطوة 2: وثّق نشاطك التجاري

1. افتح [business.facebook.com](https://business.facebook.com) وأنشئ محفظة تجارية (Business portfolio) بالاسم القانوني.
2. من الإعدادات افتح Security Center ثم Start verification.
3. أدخل البيانات وارفع السجل التجاري، ثم أكّد الهاتف أو البريد.

لا تقبل Meta مراجعة التطبيق قبل اكتمال التوثيق. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers)

### الخطوة 3: أنشئ التطبيق

1. من [developers.facebook.com/apps](https://developers.facebook.com/apps) أنشئ تطبيقاً، واختر حالة استخدام WhatsApp، واربطه بالمحفظة.
2. **اكتب اسم التطبيق: `RASEL`**. لا تكتب RASEL WhatsApp، فتعليمات Meta تمنع أسماء منتجاتها في اسم التطبيق. [المصدر](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/basic-settings)
3. في App settings ثم Basic أدخل ما يلي:

| الحقل | القيمة |
|---|---|
| App icon | الملف `public/brand/icon-1024.png` |
| Category | Business and pages |
| Contact email | بريدك على النطاق |
| Privacy policy URL | رابط الخصوصية |
| Terms of Service URL | رابط الشروط |
| User data deletion | اختر Data deletion instructions URL، ثم رابط حذف البيانات |

### الخطوة 4: فعّل نافذة ربط العملاء

1. وافق على شروط Tech Provider من صفحة WhatsApp في التطبيق.
2. افتح Facebook Login for Business، ثم Settings، وفعّل: Client OAuth login وWeb OAuth login وEnforce HTTPS وEmbedded Browser OAuth Login وStrict Mode وLogin with the JavaScript SDK.
3. أضف نطاقك في **Allowed domains** وفي **Valid OAuth redirect URIs**.
4. من Configurations أنشئ إعداداً من القالب **WhatsApp Embedded Signup Configuration With 60 Expiration Token**.
5. انسخ **Configuration ID** و**App ID** وضعهما في `wrangler.jsonc`.

الرمز في هذا القالب ينتهي بعد 60 يوماً، فيحتاج العميل إلى تجديد الربط. تعرض المنصة موعد الانتهاء قبله بأسبوعين، وترسل بريداً قبله بأسبوع ثم بيوم، والتجديد زر واحد. إن أتاحت لك Meta عند إنشاء إعداد مخصص مدة أطول أو رمزاً دائماً فاختره. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/implementation)

### الخطوة 5: اربط الإشعارات (Webhooks)

- Callback URL: ‏`https://نطاقك/webhooks/meta`
- Verify token: القيمة التي حفظتها في `META_WEBHOOK_VERIFY_TOKEN`
- الحقول: `messages` و`message_template_status_update` و`phone_number_quality_update` و`business_capability_update` و`account_update` و`user_preferences`

### الخطوة 6: جرّب بنفسك

بصفتك مدير التطبيق يمكنك الربط والإرسال قبل المراجعة. اربط رقم التجربة، ثم أنشئ رسالة، ثم أرسل حملة إلى رقمين تملكهما. هذه أول تجربة حقيقية للمنصة، فقد كانت كل التجارب السابقة على محاكٍ.

### الخطوة 7: سجّل مقطعين للمراجعة

مقطع مستقل لكل صلاحية، ولا تُقبل الصور الثابتة. حوّل واجهة المنصة إلى **English** قبل التسجيل. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/app-review)

**المقطع الأول، لصلاحية `whatsapp_business_messaging`:**

1. سجّل الدخول وافتح Home.
2. اضغط Create a campaign، واختر المستلم، ثم قالباً معتمداً.
3. أظهر المراجعة ثم اضغط الإرسال.
4. أظهر شاشة الجوال والرسالة تصل في واتساب.

**المقطع الثاني، لصلاحية `whatsapp_business_management`:**

1. افتح Settings ثم WhatsApp number، واعرض نافذة الربط حتى تكتمل.
2. افتح Templates ثم New template.
3. اكتب الرسالة واضغط Submit for approval.
4. أظهر حالتها In Meta review ثم Approved.

### الخطوة 8: اطلب Advanced Access

اطلب الصلاحيتين معاً. الصق النصوص التالية، وعدّلها إن غيّرت شيئاً في المنصة.

**whatsapp_business_messaging**

> RASEL is a campaign tool for businesses in Saudi Arabia. Our customers connect their own WhatsApp Business account through Embedded Signup, upload contacts who have opted in, choose an approved template, review it and send it. We use this permission to send those template messages on the customer's behalf, and to receive delivery status, button replies and opt-out requests. Recipients who ask to stop are excluded from later campaigns automatically.

**whatsapp_business_management**

> We use this permission to read the WhatsApp Business accounts and phone numbers a customer chooses to share in Embedded Signup, to register the number, to subscribe to webhooks, and to create and track the customer's message templates inside our app. We also show the number's quality rating and messaging limit so customers can plan their campaigns. We access only accounts that customers have explicitly connected.

**Test instructions**

> 1. Open https://YOUR-DOMAIN/login and sign in with the test account provided.
> 2. Switch the interface to English.
> 3. Open "Settings", then "WhatsApp number", to see the Embedded Signup entry point.
> 4. Open "Templates" and choose "New template" to create a template.
> 5. Open "Campaigns" and choose "Create a campaign" to send a message.

أنشئ للمراجع حساباً مستقلاً في المنصة (أضف بريده إلى `SIGNUP_EMAILS`، ودون تحقق بخطوتين)، ولا تعطه حسابك. تطلب Meta أيضاً أسئلة عن معالجة البيانات. أجب عنها وفق صفحة الخصوصية: المعالجون هم Cloudflare وMoyasar وResend وAnthropic، ولا تصل بيانات واتساب إلى آخر ثلاثة منهم.

تقول Meta إن المراجعة تستغرق نحو 24 ساعة في المتوسط، وقد تطول أو تعود بطلب تعديل.

### الخطوة 9: افتح التسجيل

1. حوّل التطبيق إلى **Live**.
2. اطلب من شخص لا دور له في تطبيقك أن يسجل ويربط رقمه. هذا الاختبار وحده يثبت أن الربط يعمل للجميع.
3. ابدأ بثلاثة عملاء تعرفهم أسبوعاً، ثم افتح التسجيل بتغيير `SIGNUPS` إلى `open`.

**الحد:** 10 عملاء جدد كل 7 أيام قبل المراجعة، و200 بعد التوثيق والمراجعة. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview)

خطوة **Access Verification** التي تذكرها شروح قديمة أُلغيت في أكتوبر 2026. [المصدر](https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps/)

## 3. ما يحتاجه عميلك

أرسل له هذه القائمة قبل أن يبدأ:

1. حساب فيسبوك، ومحفظة تجارية. إن لم تكن لديه محفظة تُنشأ داخل نافذة الربط.
2. رقم جوال يستقبل رمز التحقق، بأحد خيارين:
   - رقم جديد غير مستخدم في واتساب، وهو الأسهل.
   - رقمه الحالي على **تطبيق واتساب للأعمال** بإصدار 2.24.17 أو أحدث، ويبقى التطبيق يعمل معه. تتوقف قوائم البث في التطبيق. لم تؤكد صفحة Meta التي قرأتها توفر هذا الخيار للأرقام السعودية، فجرّبه قبل أن تعد به.
3. اسم ظاهر يطابق نشاطه.
4. بطاقة يضيفها في مدير واتساب لدى Meta. دونها لا تُرسل الحملات.

**حدوده في البداية:** 250 مستلماً مختلفاً كل 24 ساعة لكل المحفظة. ترتفع إلى 2,000 بتوثيق نشاطه أو بجودة إرسال عالية، ثم 10 آلاف و100 ألف تلقائياً. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits)

## 4. الاسم

طلبت أن يكون الاسم التجاري «رَسِل واتساب»، وهو كذلك في الواجهة. لكن مراجع Meta سيفتح موقعك أثناء المراجعة، وتعليماتها تمنع أسماء منتجاتها في اسم التطبيق، و[قواعد علامة واتساب](https://www.meta.com/brand/resources/whatsapp/whatsapp-brand/) تمنع دمج الاسم في اسم منتج آخر. **توصيتي: اعرض «رَسِل» وحدها حتى تنتهي المراجعة على الأقل.** التبديل قيمة واحدة: `WITH_WHATSAPP` في `shared/brand.ts`، ويتغير معها الشعار والعناوين والبريد.

## 5. بعد الإطلاق

- **كل سنة:** تطلب Meta مراجعة استخدام البيانات (Data Use Checkup). تجاهلها يوقف الوصول. [المصدر](https://developers.facebook.com/docs/development/maintaining-data-access/data-use-checkup)
- **النصف الأول من 2027:** إصدار جديد من واجهة Meta يغيّر معرّفات الحسابات، ويتطلب تحديثاً في المنصة. [المصدر](https://developers.facebook.com/documentation/business-messaging/whatsapp/account-model-evolution/)

## 6. ما لم أتأكد منه

- القائمة الرسمية لوثائق التوثيق المقبولة في السعودية ومدة المراجعة.
- دعم الأرقام السعودية في ربط تطبيق واتساب للأعمال.
- النص الدقيق لأسئلة معالجة البيانات.
