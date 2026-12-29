"""Stage 2: list every delivered file (mind-reset-brand/FILES.md) and zip the identity.

    python3 tools-mindreset/package.py

The zip (mind-reset-brand.zip at the repo root, not committed) holds every delivery folder; explorations/ and
research/ from stage 1 are left out of it but stay in the repository.
"""
import fnmatch
import os
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
ROOT = os.path.join(REPO, "mind-reset-brand")
DELIVER = ["logo", "icon", "categories", "icons-ui", "illustration", "motion", "sound", "mockups", "tokens", "guide", "app-v1"]

# (glob relative to mind-reset-brand, Arabic description). First match wins.
RULES = [
    ("logo/symbol-small-*.svg", "الرمز المبسّط للأحجام 40 بكسل فأقل، SVG مسارات فقط"),
    ("logo/symbol-small-*.png", "الرمز المبسّط، PNG شفاف 4096"),
    ("logo/symbol-*.svg", "الرمز وحده، SVG مسارات فقط"),
    ("logo/symbol-*.png", "الرمز وحده، PNG شفاف 4096"),
    ("logo/horizontal-rtl-*.svg", "الشعار الأفقي والرمز يميناً (للواجهات العربية)، SVG والنص محوّل إلى مسارات"),
    ("logo/horizontal-rtl-*.png", "الشعار الأفقي والرمز يميناً، PNG شفاف بطول 4096"),
    ("logo/horizontal-*.svg", "الشعار الأفقي: الرمز + MIND RESET + «أعد تشغيل عقلك»، SVG والنص محوّل إلى مسارات"),
    ("logo/horizontal-*.png", "الشعار الأفقي، PNG شفاف بطول 4096"),
    ("logo/vertical-*.svg", "الشعار العمودي، SVG والنص محوّل إلى مسارات"),
    ("logo/vertical-*.png", "الشعار العمودي، PNG شفاف بطول 4096"),
    ("icon/ios/AppIcon.appiconset/Contents.json", "فهرس Xcode لكل مقاسات iOS، ومنها نسختا iOS 18 الداكنة والملوّنة"),
    ("icon/ios/AppIcon.appiconset/AppIcon-1024-dark.png", "أيقونة iOS للوضع الداكن (خلفية شفافة)"),
    ("icon/ios/AppIcon.appiconset/AppIcon-1024-tinted.png", "أيقونة iOS الملوّنة بلون النظام (رمادية)"),
    ("icon/ios/AppIcon.appiconset/*.png", "أيقونة iOS بمقاس الاسم، بلا شفافية"),
    ("icon/android/mipmap-anydpi-v26/*", "تعريف الأيقونة المتكيّفة: خلفية + واجهة + أحادية"),
    ("icon/android/values/*", "لون خلفية الأيقونة المتكيّفة"),
    ("icon/android/mipmap-*/ic_launcher_foreground.png", "واجهة الأيقونة المتكيّفة 108dp (الرمز داخل منطقة 66dp)"),
    ("icon/android/mipmap-*/ic_launcher_background.png", "خلفية الأيقونة المتكيّفة"),
    ("icon/android/mipmap-*/ic_launcher_monochrome.png", "الأيقونة الأحادية (Themed icons، أندرويد 13+)"),
    ("icon/android/mipmap-*/ic_launcher_round.png", "أيقونة دائرية للأجهزة القديمة"),
    ("icon/android/mipmap-*/ic_launcher.png", "أيقونة أندرويد للأجهزة القديمة"),
    ("icon/android/drawable-*/ic_stat_notify.png", "أيقونة الإشعار (أبيض على شفاف)"),
    ("icon/android/play-store-512.png", "أيقونة متجر Google Play"),
    ("icon/web/favicon.ico", "favicon بمقاسات 16 و32 و48"),
    ("icon/web/favicon-*.png", "favicon PNG"),
    ("icon/web/icon-512-maskable.png", "أيقونة ويب قابلة للقصّ (maskable)"),
    ("icon/web/icon-*.png", "أيقونة ويب / PWA"),
    ("icon/web/apple-touch-icon.png", "أيقونة الشاشة الرئيسية في Safari"),
    ("icon/web/icon.svg", "أيقونة ويب متجهة"),
    ("icon/web/site.webmanifest", "بيان تطبيق الويب"),
    ("categories/*-glyph.svg", "شكل الفئة"),
    ("categories/*-pattern.svg", "نمط خلفية الفئة، قابل للتكرار"),
    ("categories/*-tile-light.svg", "بطاقة الفئة، الوضع الفاتح"),
    ("categories/*-tile.svg", "بطاقة الفئة، الوضع الداكن"),
    ("categories/categories.json", "ألوان الفئات وتبايناتها والمسافات اللونية"),
    ("categories/sheet.png", "الفئات الخمس عادية وبالرمادي وتحت محاكاة عمى الألوان"),
    ("icons-ui/sheet.png", "لوح الأيقونات الاثنتي عشرة بثلاثة أحجام في الوضعين"),
    ("icons-ui/*.svg", "أيقونة واجهة، شبكة 24، خط 2، currentColor"),
    ("illustration/style.png", "قواعد أسلوب الرسوم"),
    ("illustration/*", "مثال رسم"),
    ("motion/*.json", "Lottie (bodymovin)، 60 إطاراً في الثانية"),
    ("motion/*.mp4", "فيديو الحركة، H.264"),
    ("motion/frames.png", "شريط الإطارات وجدول التوقيت"),
    ("sound/*.wav", "صوت 48 kHz / 16-bit، صُنع بالكود (CC0)"),
    ("sound/preview.png", "موجات الأصوات ونغماتها"),
    ("mockups/overview.png", "كل شاشات التطبيق في لوح واحد"),
    ("mockups/home-screen-*.png", "الأيقونة على الشاشة الرئيسية بين تطبيقات أخرى"),
    ("mockups/store-page.png", "صفحة المتجر وثلاث لقطات بعناوين"),
    ("mockups/social-*.png", "صورة الحساب ومنشور التعريف"),
    ("mockups/*.png", "شاشة تطبيق (القيم المخترعة معلَّمة «مثال»)"),
    ("tokens/colors.json", "كل الألوان: التدرجات 50–900، الوضعان، طبقة العلامة، الفئات، العافية، الدلالية"),
    ("tokens/tokens.ts", "ملف واحد للألوان والمسافات والزوايا والخط والحركة، بأسماء التطبيق نفسها"),
    ("tokens/typography.json", "الخط ورخصته وأوزانه وسلّم الأحجام والقواعد"),
    ("tokens/contrast.md", "جدول تباين WCAG لـ56 زوجاً في الوضعين"),
    ("guide/mind-reset-brand-guidelines.pdf", "دليل الهوية، 21 صفحة"),
    ("guide/mind-reset-brand-guidelines.html", "مصدر الدليل (يفتح في المتصفح)"),
    ("guide/tone-of-voice.md", "النبرة والكلمات، 18 مثالاً للواجهة، حدود الادعاءات، اسم المتجر"),
    ("guide/img/*", "صورة من صور الدليل"),
    ("app-v1/before-after-*.jpg", "لقطات قبل/بعد من التطبيق نفسه (فرع brand/v1، نسخة الويب)"),
    ("app-v1/splash-*.jpg", "إطارات شاشة البداية في التطبيق (الكاملة، والقصيرة، ولتقليل الحركة)"),
    ("app-v1/diff.json", "نسبة البكسلات المتغيّرة في كل شاشة بين قبل وبعد"),
    ("app-v1/icons.jpg", "أيقونات التطبيق كما ستُبنى (iOS بمظاهره الثلاثة، وأندرويد، والويب، والإشعار)"),
    ("*/README.md", "شرح المجلد"),
]


def describe(rel):
    for pat, d in RULES:
        if fnmatch.fnmatch(rel, pat):
            return d
    return ""


def files():
    out = []
    for top in DELIVER:
        for dp, _, fs in os.walk(os.path.join(ROOT, top)):
            for f in sorted(fs):
                out.append(os.path.relpath(os.path.join(dp, f), ROOT))
    return sorted(out)


if __name__ == "__main__":
    fl = files()
    missing = [f for f in fl if not describe(f)]
    lines = ["# ملفات الهوية · MIND RESET", "",
             f"{len(fl)} ملفاً في {len(DELIVER)} مجلدات. كلها تُولَّد من `tools-mindreset/` (انظر أول سطر في كل مولّد). "
             "مرحلة الاستكشاف ومراجعة الاسم في `explorations/` و`research/`.", ""]
    for top in DELIVER:
        group = [f for f in fl if f.startswith(top + "/")]
        lines += [f"## {top}/ ({len(group)})", "", "| الملف | المحتوى |", "|---|---|"]
        lines += [f"| `{f}` | {describe(f)} |" for f in group]
        lines.append("")
    open(os.path.join(ROOT, "FILES.md"), "w", encoding="utf-8").write("\n".join(lines))
    zp = os.path.join(REPO, "mind-reset-brand.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        for f in fl + ["README.md", "FILES.md", "HANDOFF-TO-APP-SESSION.md"]:
            p = os.path.join(ROOT, f)
            if os.path.exists(p):
                z.write(p, os.path.join("mind-reset-brand", f))
    print(len(fl), "files;", "undescribed:", missing, ";", round(os.path.getsize(zp) / 1e6, 1), "MB zip")
