# حزمة النشر: MIND RESET 1.0.0

هذه الحزمة فيها كل ما تحتاجه صفحتا المتجرين، وفيها الأوامر التي تحوّل الكود إلى ملف النشر نفسه.

## لماذا لا يوجد ملف `.aab` أو `.ipa` جاهز في الحزمة

ملف النشر يجب أن يكون **موقّعاً بمفاتيحك أنت**، وإلا رفضه المتجر، أو بقيت التحديثات القادمة مربوطة بمفتاح ليس عندك. وقاعدتك أن التوقيع يتم عبر EAS credentials، وأن المفاتيح لا تدخل المستودع ولا المحادثة. ولهذا لا يصح أن أبني الملف وأوقّعه أنا.

وحتى البناء غير الموقّع لا يمكن هنا:

| ما يلزم | الحال في بيئتي |
|---|---|
| Android SDK (من `dl.google.com`) | محجوب (403) |
| خوادم Expo لـ EAS Build (`api.expo.dev`) | محجوبة |
| Mac مع Xcode لبناء iOS | لا يوجد |

البناء من حسابك على EAS يحل الثلاثة معاً، ويحفظ المفاتيح في مكانها الآمن.

## ما في الحزمة

| الملف | ما فيه | أين يُرفع |
|---|---|---|
| `store/listing.json` | الاسم، والعنوان الفرعي، والوصف القصير والكامل، والكلمات المفتاحية، و«ما الجديد»، بالعربية والإنجليزية | App Store Connect وPlay Console |
| `store/framed/ios-6.9/{ar,en}/` | 7 لقطات 1320×2868 | App Store ← iPhone 6.9 بوصة |
| `store/framed/android-phone/{ar,en}/` | 7 لقطات 1080×1920 | Google Play ← Phone screenshots |
| `store/feature-graphic-{ar,en}.png` | صورة الميزة 1024×500 | Google Play ← Feature graphic |
| `store/play-icon-512.png` | أيقونة 512×512 | Google Play ← App icon |
| `store/age-rating.md` | إجابات استبيان التصنيف العمري (13+) | الاستبيان في المتجرين |
| `store/review-notes.md` | ملاحظات للمراجع، وإجابة «App access» | Apple: App Review Information. Google: App access |
| `privacy-declarations.md` | إجابات «App Privacy» و«Data safety». منذ 2026-12-29 فيها بيانات مكتبة الإعلانات (مسودة تُطابق مع صفحة Google) | المتجران |
| `privacy-policy.md` (في المستودع: `docs/privacy-policy.md`) | سياسة الخصوصية بالعربية والإنجليزية | انشرها على رابط عام، وضع الرابط في المتجرين |
| `READINESS.md` | ما بقي قبل النشر، ولماذا | للمراجعة قبل أي رفع |
| `LAUNCH-PLAN-ar.md` | خطة الإطلاق خطوة بخطوة | |
| `TESTERS-GUIDE-ar.md` | دليل المختبرين للاختبار المغلق | أرسله للمختبرين |

**أربعة حقول فارغة عن قصد** في `store/listing.json` ← `ownerInputs`: رابط سياسة الخصوصية، ورابط الدعم، وبريد التواصل، وسطر حقوق النشر. لا أخترعها؛ أرسلها لي أو اكتبها مباشرة في المتجرين.

## قبل أن تبني: ما يوقف النشر الآن

القرار في `READINESS.md` ما زال **«غير جاهز للنشر»** بسبب خمسة بنود كلها عندك:

1. تشغيل التطبيق على جهاز Android وiPhone حقيقيين (لم يعمل على جهاز بعد).
2. حسابا المطوّر، وربط EAS، ومفاتيح التوقيع.
3. بحث العلامة التجارية «MIND RESET».
4. روابط عامة لسياسة الخصوصية والدعم والبريد.
5. الاختبار المغلق في Google Play: 12 مختبراً لمدة 14 يوماً متتالية (إن كان حسابك شخصياً)، وTestFlight بالتوازي.

لذلك ابدأ بنسخة اختبار، لا بالنشر للعامة.

## الأوامر: من الكود إلى ملف النشر

على جهازك، بعد تثبيت Node.js 20 أو أحدث. الرسوم: حساب Apple Developer سنوي، وحساب Google Play مرة واحدة، وEAS Build فيه عدد بناءات مجاني شهرياً وما بعده مدفوع. تحقق من الأسعار الحالية في صفحاتها قبل أن تبدأ.

```bash
git clone https://github.com/dhooooom10/app.git
cd app
git checkout release/1.0.0
cd brain-rot-recovery
npm ci

# 1) الدخول وربط المشروع (يضيف extra.eas.projectId إلى app.json؛ أرسل لي التغيير لأراجعه)
npx eas-cli@latest login
npx eas-cli@latest init

# 2) نسخة اختبار لهاتف Android (ملف APK تثبّته مباشرة)
npx eas-cli@latest build -p android --profile preview

# 3) ملف النشر لـ Google Play (.aab)
npx eas-cli@latest build -p android --profile production

# 4) ملف النشر لـ App Store (.ipa)
npx eas-cli@latest build -p ios --profile production
```

أول بناء يسألك عن المفاتيح: اختر أن ينشئها EAS ويحفظها. كلمة مرور Apple تكتبها في الطرفية فقط، لا في المحادثة ولا في ملف.

**لا تغيّر المعرّف** `com.brainrotrecovery.app` بعد أول رفع: تغييره يجعل المتجر يعامله تطبيقاً جديداً.

## الرفع إلى المتجرين

ضع رقم البناء من الخطوة السابقة مكان `<BUILD_ID>`.

| | Google Play | App Store |
|---|---|---|
| أول رفع | يدوي (Google تشترطه): Play Console ← Testing ← Internal testing ← Create release ← ارفع ملف `.aab` | `npx eas-cli@latest submit -p ios --profile production --id <BUILD_ID>` يذهب إلى TestFlight |
| بعده | `npx eas-cli@latest submit -p android --profile production --id <BUILD_ID>` يذهب إلى `internal` كمسودة | المختبرون الداخليون فوراً، والخارجيون بعد مراجعة Beta |
| ثم | Closed testing: ادعُ 15 إلى 20 مختبراً، حتى يبقى 12 على الأقل مشتركين 14 يوماً متتالية | |
| الإنتاج | بعد إغلاق بنود `READINESS.md`، **وبموافقتك** | بعد إغلاق بنود `READINESS.md`، **وبموافقتك** |

التفاصيل والروابط الرسمية: `READINESS.md` ← «ما تفعله أنت» (الخطوات 4 إلى 15)، و`LAUNCH-PLAN-ar.md`.

## ما لن أفعله دون موافقتك

الرفع إلى أي متجر، أو الإرسال للمراجعة، أو النشر، أو تحديث فوري (OTA)، أو أي خدمة مدفوعة. والإصدار 1.0 بلا تحديثات فورية، كما قررت.
