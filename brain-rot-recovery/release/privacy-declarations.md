# إقرارات الخصوصية والأذونات: MIND RESET 1.0.0

آخر مراجعة: 2026-12-29 (أُضيفت الإعلانات والمشتريات، فرع `monetization/v1`). هذا الملف هو ما تنقله أنت إلى App Store Connect وPlay Console. كل إجابة مبنية على كود هذا الفرع، والدليل بجانبها.

**الخلاصة:** كود التطبيق نفسه لا يجمع بيانات ولا يرسلها: التدريب يبقى على الجهاز، ولا حساب، ولا خادم، ولا تحليلات. لكن النسخة المجانية تعرض إعلانات Google AdMob (غير مخصصة فقط)، و**مكتبة Google الإعلانية ترسل إلى Google بيانات تقنية**، فلم يعد الجواب «Data Not Collected». والمشتريات تمر عبر Apple وGoogle، ولا تصلنا بيانات الدفع.

> **حالة التحقق (2026-12-31):** لم أستطع فتح صفحتي Google من هذه البيئة (النطاق `developers.google.com` غير مسموح فيها)، لكن نتائج البحث العامة عن الصفحتين نفسيهما **تؤكد أنواع البيانات والأغراض** في القسمين 1 و3 (✅ أدناه). المكتبة المثبتة تحمل Google Mobile Ads **13.13.0 لـ iOS** (الصفحة تصف ما يُجمع منذ 13.12.0) و**25.5.0 لـ Android**. بقي ⚠️ واحد يحتاج قرارك: سؤال Apple عن «التتبع». افتح الصفحتين مرة قبل الإرسال لتطابق الجدول مع إصدار المكتبة:
> - Apple: https://developers.google.com/admob/ios/privacy/data-disclosure
> - Google Play: https://developers.google.com/admob/android/privacy/play-data-disclosure

الأدلة على ما يخص كودنا:

- لا خادم ولا مزامنة في 1.0: `src/features/cloud/__tests__/config.test.ts`. لا مكتبة تحليلات في `package.json`.
- الإعلانات غير مخصصة في كل طلب (`requestNonPersonalizedAdsOnly: true` في `src/features/monetization/ads.ts`، ويتحقق منه `free-version.test.tsx` و`after-result.test.ts`)، وتصنيف المحتوى PG كحد أقصى.
- لا طلب إذن تتبع (ATT): لا `NSUserTrackingUsageDescription` (`release-config.test.ts`).
- معرّف الإعلانات وأذونات خدمات الإعلانات في Android محذوفة من البيان: `com.google.android.gms.permission.AD_ID` و`ACCESS_ADSERVICES_AD_ID` و`ACCESS_ADSERVICES_TOPICS` في `blockedPermissions`.
- لا رمز إشعارات دفع: لا استدعاء لـ `getExpoPushTokenAsync` أو `getDevicePushTokenAsync` في `src`.

---

## 1. Apple: App Privacy (App Store Connect ← App Privacy)

| السؤال | الإجابة |
|---|---|
| Do you or your third-party partners collect data from this app? | **Yes** (مكتبة Google Mobile Ads شريك طرف ثالث) |
| أنواع البيانات | ✅ Location ← **Coarse Location** (من عنوان IP)؛ Identifiers ← **Device ID** (معرّف إعلانات أو معرّف خاص بالمطوّر)؛ Usage Data ← **Product Interaction** (مثل فتح التطبيق والنقرات ومشاهدة الفيديو) و**Advertising Data** (الإعلانات التي رآها المستخدم)؛ Diagnostics ← **Crash Data** و**Performance Data** |
| الأغراض | ✅ **Third-Party Advertising** و**Analytics** لكل نوع. صفحة Google تذكر أن بيانات التشخيص تُستخدم أيضاً للإعلان والتحليلات |
| Linked to the user's identity? | خذه من عمود الصفحة لكل نوع. من جهتنا: لا حساب ولا اسم ولا بريد |
| Used for tracking? | ⚠️ **قرارك، وتوصيتي No.** التطبيق لا يطلب إذن التتبع (ATT)، فلا يحصل أحد على معرّف IDFA، وكل طلب إعلان «غير مخصص» (`requestNonPersonalizedAdsOnly`). إن أجبت Yes فستطلب Apple نافذة ATT، وهذا يخالف قرارك «غير مخصصة فقط». إن رأيت في صفحة Google أنها تعتبر Device ID مستخدماً للتتبع حتى دون ATT، فأخبرني قبل الإرسال |
| مشتريات النسخة الكاملة | لا تُذكر: Apple تتولى الدفع، والتطبيق لا يرسل سجل الشراء لأحد |

ملف الخصوصية الخاص بمكتبة Google (`PrivacyInfo.xcprivacy` داخل GoogleMobileAds) يأتي معها ويُدمج في التقرير، فلا يُكرر في ملفنا.

ملاحظة: تقارير الأعطال التي تعرضها Apple لمن وافق على مشاركة التشخيص مع المطورين تجمعها Apple نفسها، لا التطبيق، فلا تُذكر هنا. السياسة تذكرها للشفافية.

## 2. Apple: Privacy Manifest (`PrivacyInfo.xcprivacy`)

يُولَّد من `app.json` ← `expo.ios.privacyManifests`، وتحققت منه في بناء تجريبي (prebuild).

| المفتاح | القيمة | السبب |
|---|---|---|
| `NSPrivacyTracking` | `false` | كودنا لا يتتبع. مكتبة Google تعلن ما يخصها في ملفها |
| `NSPrivacyTrackingDomains` | `[]` | لا نطاقات تتبع في كودنا |
| `NSPrivacyCollectedDataTypes` | `[]` | كودنا لا يجمع بيانات؛ ما تجمعه مكتبة الإعلانات معلن في ملفها |
| `NSPrivacyAccessedAPICategoryFileTimestamp` | `C617.1` | مكتبة SQLite المضمّنة في `expo-sqlite` تستدعي `stat`/`fstat` على ملف قاعدة البيانات داخل حاوية التطبيق، ولا تحمل ملف خصوصية خاصاً بها |
| `NSPrivacyAccessedAPICategoryDiskSpace` | `E174.1` | SQLite نفسها تستدعي `statfs`/`fstatfs` قبل الكتابة |

React Native وبقية وحدات Expo تحمل ملفات خصوصيتها بنفسها (`React-Core_privacy` وغيره)، فلا تُكرر هنا.

**تحقق بعد أول بناء (خطوتك):** في Xcode ← Product ← Archive ← Generate Privacy Report، تأكد أن التقرير يجمع كل الأسباب. إن وصلتك رسالة "Missing API declaration" من Apple بعد الرفع، فأرسلها لي.

المصدر الرسمي (قُرئ 2026-12-21): https://developer.apple.com/news/upcoming-requirements/ ونصه: "You'll need to include approved reasons for the listed APIs used by your app's code (including from third-party SDKs)". صفحة رموز الأسباب https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api لم تُقرأ آلياً (الصفحة تُعرض بـ JavaScript)، فراجع الرمزين C617.1 وE174.1 فيها. ⚠️

## 3. Google Play: Data safety (Play Console ← App content ← Data safety)

| السؤال | الإجابة |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (مكتبة Google Mobile Ads) |
| أنواع البيانات | ✅ Location ← **Approximate location** (من عنوان IP)؛ App activity ← **App interactions**؛ App info and performance ← **Crash logs** و**Diagnostics**؛ **Device or other IDs** (معرّف App Set. معرّف الإعلانات محذوف من بيان التطبيق فلا يُرسل) |
| Collected / Shared | ✅ **الاثنان**: الصفحة تقول إن المكتبة «تجمع وتشارك» هذه البيانات تلقائياً |
| الأغراض | ✅ **Advertising or marketing**، و**Analytics**، و**Fraud prevention, security, and compliance** |
| Is all of the user data collected by your app encrypted in transit? | ✅ **Yes**: الصفحة تذكر أن كل ما تجمعه المكتبة مشفّر أثناء النقل (TLS) |
| Do you provide a way for users to request that their data is deleted? | بيانات كودنا على الجهاز فقط وتُحذف من الإعدادات ← «حذف جميع بياناتي». ما تستلمه Google تحكمه سياستها |

البيانات التي تبقى على الجهاز ولا تُرسل لا تُعد «جمعاً». النسخ الاحتياطي التلقائي في Android (`android:allowBackup="true"`، الافتراضي في Expo) يحفظ بيانات التطبيق في حساب Google الخاص بالمستخدم نفسه، ولا تصلنا. **تحقق من هذين التعريفين في صفحة Google الرسمية قبل الإرسال:** https://support.google.com/googleplay/android-developer/answer/10787469 (لم تُقرأ آلياً من هذه البيئة) ⚠️

أسئلة أخرى في App content:

| البند | الإجابة |
|---|---|
| Ads | **Yes, my app contains ads** |
| Advertising ID | التطبيق لا يستخدم معرّف الإعلانات: الإذن `AD_ID` محذوف من البيان، والإعلانات غير مخصصة |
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
| `INTERNET` | يضيفه React Native وExpo ومكتبة الإعلانات؛ تستعمله الإعلانات والتحقق من المشتريات فقط | لا |
| `ACCESS_NETWORK_STATE` | مكتبة الإعلانات تعرف هل يوجد اتصال قبل طلب إعلان | لا |
| `WAKE_LOCK` | تضيفه مكتبة الإعلانات (تشغيل إعلانات الفيديو) | لا |
| `com.android.vending.BILLING` | الشراء عبر Google Play (من `expo-iap`) | لا |

محذوفة صراحةً في `app.json` ← `blockedPermissions`: الكاميرا، والميكروفون، والموقع، والتخزين الخارجي، والنافذة العائمة، ومعرّف الإعلانات، وخدمات الإعلانات في Android (المعرّف والمواضيع)، وخدمات الواجهة الأمامية للصوت والميكروفون.

⚠️ القائمة أعلاه من بيانات المكتبات المعروفة؛ البيان النهائي المدمج لا يظهر إلا بعد بناء Gradle (لم يُشغَّل هنا). بعد أول بناء، افتح Play Console ← App bundle explorer ← Permissions وقارن.

### iOS

لا يحتاج التطبيق أي نص `NS…UsageDescription`: لا كاميرا، ولا ميكروفون، ولا صور، ولا موقع، ولا جهات اتصال، ولا Face ID (`faceIDPermission: false`)، ولا تتبع (لا نافذة ATT، والإعلانات غير مخصصة). إعداد AdMob في `Info.plist` يأتي من الإضافة: `GADApplicationIdentifier`، و`SKAdNetworkItems`، وتأخير قياس التطبيق حتى الموافقة. الإشعارات في iOS لا تحتاج نص سبب في `Info.plist`.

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
| الاتصالات | من كودنا: لا شيء. مكتبة الإعلانات ومكتبة المشتريات تتصلان بـ Google وApple عبر HTTPS. إن فُعّلت المزامنة لاحقاً فلا تقبل إلا خادماً بـ `https://` (`7edd59d`)، وApp Transport Security يمنع الاتصال غير المشفر (`NSAllowsArbitraryLoads: false`) |
| السجلات في الإنتاج | لا: كل `console.warn` محاطة بـ `__DEV__` (3 مواضع) |
| مدخلات المستخدم | حقل واحد: اسم العرض، محدود بـ 40 حرفاً ومقصوص. كل استعلامات SQLite بمعاملات مربوطة (`?`)، وقراءة JSON محمية بـ try/catch |
| التشفير وتصدير البرمجيات | `usesNonExemptEncryption: false` (لا تشفير غير معفى) |

## مصادر التحقق من بيانات AdMob (بحث 2026-12-31)

- Apple: [App store data disclosure (iOS)](https://developers.google.com/admob/ios/privacy/data-disclosure)، و[نسخة Ad Manager](https://developers.google.com/ad-manager/mobile-ads-sdk/ios/privacy/data-disclosure)، و[نسخة Unity](https://developers.google.com/ad-manager/mobile-ads-sdk/unity/privacy/data-disclosure) (تشرح كل نوع)
- Google Play: [Google Play data disclosure (Android)](https://developers.google.com/admob/android/privacy/play-data-disclosure)، و[نسخة Ad Manager](https://developers.google.com/ad-manager/mobile-ads-sdk/android/privacy/play-data-disclosure)
- النتائج قُرئت من ملخصات البحث لا من الصفحة نفسها. الصفحتان تتغيران مع إصدارات المكتبة، وGoogle تقول إن المطوّر مسؤول عن مطابقة إجاباته.

