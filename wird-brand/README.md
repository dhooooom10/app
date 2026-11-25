# وِرد | القرآن الكريم — حزمة الهوية البصرية v1.0

الاتجاه المعتمد: **B · الرَّحْل** — كرسيّ المصحف بلوحين متضافرين بزاوية 35° يحملان مصحفًا مفتوحًا بالذهبي المطفي.
كل الرموز والشعارات مرسومة بكود SVG (مسارات فقط، بلا خطوط ولا صور نقطية)، ومولّدة من مصدر واحد في `../tools/`.

## هيكل الملفات

| المسار | المحتوى |
|---|---|
| `logo/horizontal/` | الشعار الأفقي (الرمز + وِرد + فاصل + القرآن الكريم) × `color` · `reverse` · `white` · `black` × SVG + PNG شفاف (الضلع الأطول 4096px) |
| `logo/vertical/` | الشعار الرأسي بالنسخ الأربع نفسها |
| `logo/symbol/` | الرمز المستقل بالنسخ الأربع |
| `logo/wordmark/` | كلمة «وِرد» وحدها (ملوّن/أبيض/أسود) |
| `logo/construction/` | شبكة بناء الرمز (SVG + PNG): الزاوية 35°، عرض اللوح t، فجوة التضفير g، القصّ العلوي والأرض |
| `icon/ios/AppIcon.appiconset/` | أيقونة 1024 (بلا قناة شفافية) + نسخة iOS 18 الداكنة والملوّنة بالنظام + `Contents.json` |
| `icon/ios/AppIcon-AllSizes.appiconset/` | كل المقاسات القديمة لـ iPhone وiPad وmarketing (18 ملفًا) + `Contents.json`؛ ما دون 64px يستخدم النسخة البصرية الصغيرة |
| `icon/android/res/` | `mipmap-{m,h,xh,xxh,xxxh}dpi`: ic_launcher، ic_launcher_round، foreground/background (108dp)، monochrome — و`mipmap-anydpi-v26` (adaptive + `<monochrome>` لأندرويد 13) و`drawable/` Vector Drawables و`values/` لون الخلفية |
| `icon/android/playstore-icon-512.png` | أيقونة متجر Google Play |
| `icon/web/` | `favicon.ico` (16/32/48)، `favicon.svg`، `icon-192/512.png`، `icon-maskable-512.png`، `apple-touch-icon.png`، `site.webmanifest` |
| `icon/src/` | ملفات SVG المصدرية لكل الأيقونات |
| `mockups/` | 01 الأيقونة على الشاشة الرئيسية · 02 الشاشة الافتتاحية · 03 صفحة المصحف · 04 صورة الحساب والغلاف · 05 البطاقة التعريفية · 06 خلفية شاشة القفل |
| `mockups/files/` | ملفات جاهزة: صورة الحساب 1080، غلاف 1500×500، خلفية هاتف 1290×2796، خلفية سطح مكتب 2560×1440 |
| `mockups/source/tanzil-al-fatiha.txt` | نص سورة الفاتحة من مشروع تنزيل (الرسم العثماني 1.1) حرفيًا مع إشعار الحقوق كما هو |
| `tokens/colors.json` | الألوان بـ HEX وRGB والاسم العربي والاستخدام ونسب التباين |
| `tokens/tokens.css` | متغيرات CSS (الوضع الفاتح والداكن، الخطوط، المسافات، الزوايا) |
| `tokens/fonts.md` + `tokens/fonts/` | الخطوط المعتمدة (OFL 1.1) وملفات الرخصة |
| `tests/` | اختبارات المقاسات 1024→20، الأقنعة وAdaptive، الأحادي والرمادي، التباين، التعرّف والتشابه |
| `guide/wird-brand-guidelines.pdf` | دليل الهوية (13 صفحة، A4 أفقي) |
| `explorations/` | الاتجاهات الثلاثة الأولى ولوحات اختبارها |

## إعادة التوليد
```
python3 tools/build.py      # الشعارات والأيقونات وشبكة البناء
python3 tools/tests.py      # لوحات الاختبار
python3 tools/mockups.py    # النماذج التطبيقية
python3 tools/guide.py      # الدليل PDF
```
المتطلبات: Python 3 مع `fonttools uharfbuzz skia-pathops pillow`، وNode مع Playwright.

## الخطوط والمصادر
- IBM Plex Sans Arabic / IBM Plex Sans — © IBM Corp. — SIL OFL 1.1.
- Amiri Quran — © The Amiri Project Authors — SIL OFL 1.1.
- النص القرآني: Tanzil Quran Text (Uthmani v1.1) © Tanzil Project — CC BY 3.0، دون تعديل — tanzil.net.
