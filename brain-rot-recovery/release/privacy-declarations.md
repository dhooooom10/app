# إقرارات الخصوصية والأذونات: MIND RESET 1.0.0

آخر مراجعة: 2026-12-21. هذا الملف هو ما تنقله أنت إلى App Store Connect وPlay Console. كل إجابة مبنية على كود هذا الفرع، والدليل بجانبها.

**الخلاصة:** التطبيق لا يجمع أي بيانات ولا يشاركها. كل شيء يبقى على الجهاز، ولا حساب، ولا خادم، ولا إعلانات، ولا تحليلات، ولا تتبع.

الأدلة على ذلك:

- لا طلبات شبكة في بناء 1.0: `src/features/cloud/__tests__/config.test.ts` يثبت أن المزامنة معطلة، ولا مكتبة تحليلات أو إعلانات في `package.json`.
- لا رمز إشعارات دفع: لا استدعاء لـ `getExpoPushTokenAsync` أو `getDevicePushTokenAsync` في `src`.
- معرّف الإعلانات محذوف من بيان Android (`blockedPermissions` يشمل `com.google.android.gms.permission.AD_ID`).

---

## 1. Apple: App Privacy (App Store Connect ← App Privacy)

| السؤال | الإجابة |
|---|---|
| Do you or your third-party partners collect data from this app? | **No, we do not collect data from this app** |
| النتيجة في صفحة المتجر | Data Not Collected |
| Tracking | لا تتبع (`NSPrivacyTracking: false`) |

ملاحظة: تقارير الأعطال التي تعرضها Apple لمن وافق على مشاركة التشخيص مع المطورين تجمعها Apple نفسها، لا التطبيق، فلا تُذكر هنا. السياسة تذكرها للشفافية.

## 2. Apple: Privacy Manifest (`PrivacyInfo.xcprivacy`)

يُولَّد من `app.json` ← `expo.ios.privacyManifests`، وتحققت منه في بناء تجريبي (prebuild).

| المفتاح | القيمة | السبب |
|---|---|---|
| `NSPrivacyTracking` | `false` | لا تتبع |
| `NSPrivacyTrackingDomains` | `[]` | لا نطاقات تتبع |
| `NSPrivacyCollectedDataTypes` | `[]` | لا جمع بيانات |
| `NSPrivacyAccessedAPICategoryFileTimestamp` | `C617.1` | مكتبة SQLite المضمّنة في `expo-sqlite` تستدعي `stat`/`fstat` على ملف قاعدة البيانات داخل حاوية التطبيق، ولا تحمل ملف خصوصية خاصاً بها |
| `NSPrivacyAccessedAPICategoryDiskSpace` | `E174.1` | SQLite نفسها تستدعي `statfs`/`fstatfs` قبل الكتابة |

React Native وبقية وحدات Expo تحمل ملفات خصوصيتها بنفسها (`React-Core_privacy` وغيره)، فلا تُكرر هنا.

**تحقق بعد أول بناء (خطوتك):** في Xcode ← Product ← Archive ← Generate Privacy Report، تأكد أن التقرير يجمع كل الأسباب. إن وصلتك رسالة "Missing API declaration" من Apple بعد الرفع، فأرسلها لي.

المصدر الرسمي (قُرئ 2026-12-21): https://developer.apple.com/news/upcoming-requirements/ ونصه: "You'll need to include approved reasons for the listed APIs used by your app's code (including from third-party SDKs)". صفحة رموز الأسباب https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api لم تُقرأ آلياً (الصفحة تُعرض بـ JavaScript)، فراجع الرمزين C617.1 وE174.1 فيها. ⚠️

## 3. Google Play: Data safety (Play Console ← App content ← Data safety)

| السؤال | الإجابة |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Is all of the user data collected by your app encrypted in transit? | لا يُسأل عند الإجابة بـ No |
| Do you provide a way for users to request that their data is deleted? | لا يُسأل عند الإجابة بـ No. للعلم: الإعدادات ← «حذف جميع بياناتي» يمسح كل شيء من الجهاز |

البيانات التي تبقى على الجهاز ولا تُرسل لا تُعد «جمعاً». النسخ الاحتياطي التلقائي في Android (`android:allowBackup="true"`، الافتراضي في Expo) يحفظ بيانات التطبيق في حساب Google الخاص بالمستخدم نفسه، ولا تصلنا. **تحقق من هذين التعريفين في صفحة Google الرسمية قبل الإرسال:** https://support.google.com/googleplay/android-developer/answer/10787469 (لم تُقرأ آلياً من هذه البيئة) ⚠️

أسئلة أخرى في App content:

| البند | الإجابة |
|---|---|
| Ads | لا يحتوي إعلانات |
| App access | كل الوظائف متاحة دون تسجيل دخول |
| Target audience | 13–15، 16–17، 18+ (لا فئة دون 13) |
| Content rating (IARC) | الإجابات في `release/store/` (المرحلة 6) |
| Health apps declaration | التطبيق ليس تطبيقاً صحياً أو طبياً؛ تدريب ذهني وعافية رقمية دون ادعاءات |
| Government / Financial / News | لا |

## 4. الأذونات

### Android (البيان النهائي بعد دمج المكتبات، من prebuild)

| الإذن | لماذا | يُطلب من المستخدم؟ |
|---|---|---|
| `POST_NOTIFICATIONS` | تذكير التدريب وتذكير الاستراحة، فقط إذا فعّلهما المستخدم | نعم، عند تفعيل تذكير فقط |
| `RECEIVE_BOOT_COMPLETED` | إعادة جدولة التذكيرات بعد إعادة تشغيل الهاتف (من `expo-notifications`) | لا (إذن عادي) |
| `VIBRATE` | اهتزاز خفيف عند الإجابة، ويُطفأ من الإعدادات (من `expo-haptics`) | لا |
| `MODIFY_AUDIO_SETTINGS` | تشغيل أصوات اللعب القصيرة (من `expo-audio`) | لا |
| `INTERNET` | يضيفه React Native وExpo تلقائياً؛ بناء 1.0 لا يرسل شيئاً | لا |

محذوفة صراحةً في `app.json` ← `blockedPermissions`: الكاميرا، والميكروفون، والموقع، والتخزين الخارجي، والنافذة العائمة، ومعرّف الإعلانات، وخدمات الواجهة الأمامية للصوت والميكروفون.

### iOS

لا يحتاج التطبيق أي نص `NS…UsageDescription`: لا كاميرا، ولا ميكروفون، ولا صور، ولا موقع، ولا جهات اتصال، ولا Face ID (`faceIDPermission: false`)، ولا تتبع. الإشعارات في iOS لا تحتاج نص سبب في `Info.plist`.

### نص السبب الذي يراه المستخدم (داخل التطبيق، باللغتين)

| الموضع | English | العربية |
|---|---|---|
| فوق مفاتيح التذكير في الإعدادات | Optional, and you choose the time. Off by default. | اختيارية، وأنت تختار وقتها. متوقفة افتراضياً. |
| إذا رفض المستخدم الإذن | Notifications are blocked for this app. You can allow them in your phone settings. | الإشعارات محظورة لهذا التطبيق. يمكنك السماح بها من إعدادات الهاتف. |

## 5. التخزين والأمان

| البند | الحالة |
|---|---|
| مكان البيانات | SQLite محلي داخل حاوية التطبيق (`results`، `focus_sessions`، `kv`)؛ لا تُكتب خارج الحاوية |
| البيانات الحساسة | لا شيء حساس في 1.0. `expo-secure-store` يُستخدم فقط لجلسة المزامنة، والمزامنة معطلة |
| الاتصالات | لا اتصالات في 1.0. إن فُعّلت المزامنة لاحقاً فلا تقبل إلا خادماً بـ `https://` (`7edd59d`)، وApp Transport Security يمنع الاتصال غير المشفر (`NSAllowsArbitraryLoads: false`) |
| السجلات في الإنتاج | لا: كل `console.warn` محاطة بـ `__DEV__` (3 مواضع) |
| مدخلات المستخدم | حقل واحد: اسم العرض، محدود بـ 40 حرفاً ومقصوص. كل استعلامات SQLite بمعاملات مربوطة (`?`)، وقراءة JSON محمية بـ try/catch |
| التشفير وتصدير البرمجيات | `usesNonExemptEncryption: false` (لا تشفير غير معفى) |
