# جاهزية الإطلاق: MIND RESET 1.0.0

## القرار

**غير جاهز للنشر** (تحديث المرحلة 0). القرار النهائي وقائمة ما يوقف الإطلاق في آخر مرحلة.

## قرارات المالك (2026-12-21)

| القرار | الجواب |
|---|---|
| الجمهور | 13 سنة فأكثر فقط |
| الحسابات | لا حسابات في 1.0؛ التطبيق دون اتصال بالكامل |
| التحليلات وتقارير الانهيار | لا شيء في 1.0؛ لوحات الانهيار في المتجرين فقط |
| المنصات | Android وiOS |
| الربح | مجاني، بلا مشتريات ولا اشتراك |

---

## المرحلة 0: الجرد والتشخيص

الفرع `release/1.0.0`، من `75aed69` (آخر إعادة التصميم). مخرجات الأوامر محفوظة في `release/evidence/`.

### 1. التقنية

| البند | القيمة | الدليل |
|---|---|---|
| Expo SDK | 58.1.4، بنمط CNG (لا مجلدات `ios/` و`android/` في المستودع) | `evidence/expo-status.txt` |
| React Native / React | 0.88.2 / 19.3.0، Hermes، المعمارية الجديدة | `package.json` |
| أقل Android | API 24 (Android 7.0)؛ الهدف API 36؛ البناء بـ compileSdk 36 | `expo-modules-core/android/ExpoModulesCorePlugin.gradle` و`react-native/gradle/libs.versions.toml` |
| أقل iOS | 16.4 | `ios/Podfile` و`IPHONEOS_DEPLOYMENT_TARGET` من prebuild تجريبي خارج المستودع |
| المعرّف | `com.brainrotrecovery.app` في المنصتين (لم يتغير) | `app.json` |
| الإصدار | `1.0.0`، وأرقام البناء من EAS (`appVersionSource: remote` و`autoIncrement`) | `app.json` و`eas.json` |
| `eas.json` | ملفا `preview` و`production` فقط؛ لا ملف `development`، و`submit` فارغ | `eas.json` |
| ربط EAS | غير مربوط (لا `extra.eas.projectId`)، ولا تسجيل دخول | `evidence/expo-status.txt` |
| التحديث الفوري | `expo-updates` غير مثبت، ولا `runtimeVersion` | `evidence/expo-status.txt` |
| الأذونات النهائية في Android | `INTERNET`، `VIBRATE`، `MODIFY_AUDIO_SETTINGS`، و`POST_NOTIFICATIONS` و`RECEIVE_BOOT_COMPLETED` من `expo-notifications`. الموقع والكاميرا والميكروفون والتخزين و`AD_ID` محذوفة صراحة | `AndroidManifest.xml` من prebuild تجريبي |
| iOS Privacy Manifest | `NSPrivacyTracking: false`، ولا أنواع بيانات مجمّعة | `app.json` |
| iPad | `supportsTablet: true` | `app.json` |

**المكتبات** (28 تشغيلية): expo وexpo-router وexpo-sqlite وexpo-notifications وexpo-audio وexpo-haptics وexpo-localization وexpo-font وexpo-secure-store وexpo-crypto وexpo-splash-screen وexpo-status-bar وexpo-system-ui وexpo-constants وexpo-linking وexpo-asset، مع react-native-reanimated وreact-native-worklets وreact-native-svg وreact-native-screens وreact-native-safe-area-context وreact-native-gesture-handler وreact-native-web وzustand. **لا مكتبة تحليلات أو إعلانات أو تتبع.**

### 2. الوظائف والشاشات

| المجال | المحتوى | الحالة |
|---|---|---|
| الألعاب | 28 لعبة في 5 فئات: التركيز (6)، الذاكرة (6)، المنطق (6)، سرعة المعالجة (5)، التركيز العميق (5). كلها مجانية (`PREMIUM_ENABLED=false`) | تعمل على الويب، ومختبرة وحدةً؛ **لم تُشغَّل على جهاز** |
| البداية | اللغة، ثلاث شرائح تعريف، الفئة العمرية، الهدف، التقييم المبدئي (5 مهام، اختياري) | تعمل على الويب؛ **تعرض فئة "أطفال 6 إلى 12"** |
| اليوم | حلقة الخطة اليومية، تحدي اليوم، الفئات، شريط الأرقام، تحديات الأسبوع | تعمل على الويب |
| النتائج | كشف متدرج، الدقة والسرعة منفصلتان، المكافآت، اقتراح التالي | تعمل على الويب |
| الإنجازات | 15 شارة في 3 مستويات | تعمل على الويب |
| السلسلة | يوم راحة، لا عداد ذنب | منطق مختبر |
| العافية | تنفس 4/6، جلسة تركيز، تهيئة، تذكير الاستراحة | تعمل على الويب |
| الإشعارات | تذكيران محليان اختياريان، معطلان افتراضياً، الإذن يُطلب عند التفعيل فقط | منطق مختبر؛ **لم يُجرَّب على جهاز** |
| الإعدادات | السمة، حجم الخط، اللغة، الوضع المريح، الأصوات، الاهتزاز، تقليل الحركة، حذف كل البيانات | تعمل على الويب؛ **لا صفحة "تحتاج مساعدة؟"** |
| الحساب والمزامنة | كود موجود (Supabase عبر fetch)، معطل في البناء | خارج 1.0 بقرار المالك |
| حول والخصوصية | إخلاء المسؤولية، ما ليس عليه التطبيق، سطر الدعم عند كلمات الأزمة | موجودة |

### 3. البيانات

| ماذا | أين | يُرسل لخارج الجهاز؟ |
|---|---|---|
| نتائج الألعاب (اللعبة، المستوى، الدقة، الزمن، النقاط، التاريخ)، الخطط، جلسات التركيز، الإعدادات، الاسم الاختياري، الفئة العمرية | SQLite على الجهاز (`src/data/repository.ts`: جداول `results` و`focus_sessions` و`kv`) | لا |
| جلسة الحساب السحابي | `expo-secure-store` | لا شيء في 1.0 (لا حسابات) |
| التذكيرات | مجدولة محلياً، بلا رموز push ولا خادم | لا |
| السجلات | `console.warn` واحد للمفاتيح الناقصة، داخل `__DEV__` فقط | لا |

نداء الشبكة الوحيد في الكود هو `fetch` في `src/features/cloud/supabase.ts`، ولا يعمل إلا مع `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY`، وهما غير معرّفين في `eas.json`.

### 4. الفحوص

| الأمر | النتيجة | الدليل |
|---|---|---|
| `npx jest` | 80 مجموعة، 520 اختباراً، كلها ناجحة؛ 4 لقطات ذهبية | `evidence/jest.txt` |
| `npx tsc --noEmit` | بلا أخطاء | `evidence/tsc.txt` |
| `npx expo lint` | بلا أخطاء | `evidence/lint.txt` |
| `npm audit` | 0 حرجة، 0 عالية، 25 متوسطة: أدوات الاختبار (jest، glob، minimatch)، و`css-what` عبر `react-native-svg` (لا يحلل التطبيق CSS من مصدر خارجي) | `evidence/npm-audit.json` |
| `expo-doctor` | 18 من 20؛ الفحصان الباقيان يحتاجان `exp.host` و`api.expo.dev`، وهما محجوبان في هذه البيئة | `evidence/expo-doctor.txt` |

### 5. التشغيل على المحاكيات

**لم يمكن هنا.** لا محاكي Android (لا KVM) ولا iOS في هذه البيئة، ولا جهاز من أجهزتك متصل بالجلسة. ما سبق من تحقق كان على بناء الويب، وعلى تصدير حزم Android وiOS بنجاح.

### 6. جدول المشكلات

| # | المشكلة | المكان | الأولوية | الدليل |
|---|---|---|---|---|
| 1 | فئة "أطفال 6 إلى 12" معروضة، والقرار 13+ | `src/app/onboarding/age.tsx`، الملف الشخصي، `src/core/types.ts` | P0 | `AGE_GROUPS` يحوي `child` |
| 2 | لا صفحة "تحتاج مساعدة؟" في الإعدادات | `src/app/settings.tsx` | P0 | لا مسار في `src/app` |
| 3 | سياسة الخصوصية تصف حساباً اختيارياً وفئة الأطفال | `src/content/privacy.ts`، `docs/privacy-policy.md` | P0 | النص الحالي |
| 4 | التطبيق لم يعمل على جهاز أو محاكي حقيقي | — | P0 | `evidence/expo-status.txt`: لا جهاز |
| 5 | المشروع غير مربوط بـ EAS ولا بيانات توقيع | `app.json` | P0 (خطوة مالك) | لا `projectId` |
| 6 | `supportsTablet: true` دون اختبار iPad أو لقطاته؛ ولا يمكن سحب دعم iPad بعد النشر | `app.json` | P1 | `app.json` |
| 7 | لا طريق تحديث فوري للطوارئ (`expo-updates` و`runtimeVersion`) | `package.json`، `app.json` | P1 | `evidence/expo-status.txt` |
| 8 | مسارات Maestro لم تُشغَّل | `e2e/maestro` | P1 | — |
| 9 | مقاييس الأداء على الجهاز غير مقاسة (الفتح، الذاكرة، البطارية) | — | P1 | — |
| 10 | صفحة المتجر غير جاهزة (نصوص، لقطات بمقاسات المتجر، صورة الميزة) | `release/store` | P1 | غير موجود |
| 11 | `eas.json` بلا ملف `development` ولا إعداد `submit` | `eas.json` | P2 | `eas.json` |
| 12 | `react-native-gesture-handler` مثبت وغير مستخدم | `package.json` | P2 | 0 استيراد في `src` |
| 13 | مراجعة الواجهة 80/100، دون عتبة 85 | `docs/REDESIGN-REPORT.md` | P2 | الجولة الخامسة |
| 14 | الهدف اليومي الافتراضي 15 دقيقة، والمقترح 5 إلى 10 | `src/state` | P2 | مقترح معلّق |
| 15 | فحصا `expo-doctor` لم يعملا (الشبكة) | — | P3 | `evidence/expo-doctor.txt` |
| 16 | 25 ثغرة متوسطة في أدوات التطوير | `package-lock.json` | P3 | `evidence/npm-audit.json` |
