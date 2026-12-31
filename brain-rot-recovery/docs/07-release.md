# 07 — الإصدار والنشر على المتاجر (Phase 9)

## 1. قبل أول بناء — أشياء يجب أن يغيّرها صاحب التطبيق

| البند | المكان | الحالة الحالية |
|---|---|---|
| معرّف الحزمة / bundle id | `app.json` → `ios.bundleIdentifier`, `android.package` | `com.brainrotrecovery.app` (عنصر نائب — غيّره لنطاقك) |
| حساب Expo وربط المشروع | `npx eas-cli@latest init` (يضيف `extra.eas.projectId`) | غير مربوط |
| بريد الدعم والتواصل | صفحة المتجر (App Store Connect / Play Console) | غير محدد |
| الاسم التجاري النهائي | `src/constants/brand.ts` (المصدر) + `app.json` → `name` + `locales/*.json` (يتحقق منها اختبار `brand.test.ts`) | "MIND RESET" بالحروف اللاتينية في اللغتين |
| ملف الترخيص `LICENSE` | جذر المشروع | منسوخ من قالب Expo (حقوق 650 Industries) — استبدله بترخيصك أو احذفه لتطبيق تجاري مغلق |
| المزامنة السحابية (اختياري) | متغيرات EAS: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` + تنفيذ `supabase/migrations/0001_init.sql` | مُعطلة (التطبيق يعمل محلياً بالكامل) |

> ملاحظة حول الاسم: الاسم المعروض أصبح MIND RESET مع شعار «أعد تشغيل عقلك». لا تغيّر `bundleIdentifier` أو `package` أو `scheme`: تغييرها يكسر التحديثات والروابط للمستخدمين الحاليين.

## 2. ملفات البناء (eas.json)

| الملف الشخصي | الاستخدام | ملاحظات |
|---|---|---|
| `preview` | توزيع داخلي للاختبار (Android APK، iOS ad-hoc) | `EXPO_PUBLIC_PREMIUM_ENABLED=false` |
| `production` | رفع للمتاجر (AAB / IPA) | رقم البناء يُدار عن بُعد ويزيد تلقائياً (`appVersionSource: remote`) |

```bash
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile production --platform all
npx eas-cli@latest submit --platform ios      # بعد إعداد App Store Connect
npx eas-cli@latest submit --platform android  # بعد إعداد Google Play service account
```

لا يوجد ملف `development` لأن `expo-dev-client` غير مثبت؛ أضفه بـ `npx expo install expo-dev-client` إذا احتجت بناء تطوير.

## 3. قائمة التحقق قبل الرفع

- [ ] `npm run verify` (typecheck + lint + كل الاختبارات) ناجح.
- [ ] اختبار يدوي على جهاز Android حقيقي وجهاز iPhone حقيقي (انظر `06-testing.md` §5 — لم يُنفذ في بيئة التطوير هذه).
- [ ] تجربة التطبيق بالعربية (RTL) والإنجليزية، الوضع الفاتح والداكن، وحجم الخط "كبير جداً".
- [ ] تشغيل التذكيرين والتأكد من وصول الإشعار في الوقت المحدد، ثم إطفاؤهما.
- [ ] إغلاق التطبيق قسراً أثناء لعبة وأثناء جلسة تركيز ثم فتحه: لا فقدان للنتائج المحفوظة، والجلسة تُستأنف.
- [ ] وضع الطيران: كل شيء يعمل.
- [ ] "حذف جميع بياناتي" يعيد التطبيق لشاشة البداية.
- [ ] لقطات الشاشة للمتجر (6.7" و 6.5" لـ iOS، وهاتف لـ Android) بالعربية والإنجليزية.

## 4. App Store — نقاط المراجعة المتوقعة

- **التصنيف:** Health & Fitness أو Education (ليس Medical). **لا ادعاءات طبية** في الوصف أو اللقطات (Guideline 1.4.1 و 2.3.1).
- **Kids Category:** لا نوصي بالتسجيل في فئة الأطفال حالياً (تفرض قيوداً إضافية)؛ ~~التطبيق آمن للأطفال (لا إعلانات، لا روابط خارجية، لا حسابات للأطفال) ويمكن تقييمه 4+.~~ لم يعد صحيحاً: الجمهور 13+ بقرار المالك، والنسخة المجانية فيها إعلانات منذ 2026-12-29. التصنيف الحالي في `release/store/age-rating.md`.
- **حذف الحساب داخل التطبيق** (Guideline 5.1.1(v)): متوفر في "الحساب والمزامنة" عند تفعيل المزامنة.
- **Privacy Nutrition Label:**
  - بدون مزامنة سحابية: ~~*Data Not Collected*~~ منذ إضافة الإعلانات (2026-12-29) لم يعد كذلك: الإجابات في `release/privacy-declarations.md`.
  - مع المزامنة: *Contact Info → Email Address* و *User Content / Other → Gameplay content*، مرتبطة بالمستخدم، لغرض *App Functionality*، **وليست للتتبع**. حدّث أيضاً `ios.privacyManifests.NSPrivacyCollectedDataTypes` في `app.json` بنفس البنود.
- **التشفير:** `usesNonExemptEncryption: false` (HTTPS فقط).

## 5. Google Play — نقاط المراجعة

- **Data safety:** مثل البند السابق (لا بيانات بدون مزامنة؛ مع المزامنة: البريد ونتائج الاستخدام، مشفرة أثناء النقل، يمكن طلب حذفها، غير مشاركة).
- **Target audience:** 13–15 و16–17 و18+ فقط (قرار المالك)، فلا تنطبق سياسة Families. لو أُضيف من هم دون 13 لاحقاً فسيلزم تغيير الإعلانات (شبكات معتمدة للعائلات فقط). سياسة الخصوصية يجب نشرها على رابط عام (`docs/privacy-policy.md`).
- **الأذونات:** لا أذونات حساسة؛ `POST_NOTIFICATIONS` تُطلب وقت التشغيل فقط عند تفعيل تذكير. `AD_ID` محجوب.
- **Health apps declaration:** اختر "not a medical app".

## 6. نص المتجر المقترح (عربي / إنجليزي)

**العنوان:** MIND RESET: تدريب ذهني يومي · *MIND RESET: Daily Mind Training*

**الوصف المختصر:** ألعاب قصيرة يومية للتركيز والذاكرة والمنطق، وتمارين تركيز عميق تكافئ الصبر لا السرعة.
*Short daily games for focus, memory and logic — plus deep-focus exercises that reward patience, not speed.*

**الوصف (مقتطف):**

> أعد تشغيل عقلك. خطة يومية من 10–15 دقيقة تختار لك تمارين متنوعة وتتكيف صعوبتها مع أدائك. 28 تمريناً في خمس مهارات، منها قسم "التركيز العميق" للقراءة والتذكر والصبر والانتباه المستمر. تابع تقدمك بأرقام حقيقية من تمارينك فقط، وحدّد هدفاً يومياً، وخذ استراحات من المحتوى السريع. يعمل دون إنترنت.
>
> *ملاحظة: التطبيق أداة تدريب وممارسة، وليس أداة طبية أو تشخيصية أو علاجية.*

## 7. ما بعد الإطلاق

- **الاشتراكات:** ~~مؤجلة عمداً~~ نُفذت في 2026-12-29 (`expo-iap`، والعلم مفعّل في ملفات EAS). ما بقي من خطوات المالك: `release/READINESS.md` الخطوات 19 إلى 26.
- **التحديثات عبر الهواء:** إضافة `expo-updates` و `eas update` عند الحاجة (القنوات `preview` و `production` معرّفة مسبقاً في `eas.json`).
