"""Brand guidelines PDF for «وِرد» (A4 landscape), built with Playwright from HTML.

python3 tools/guide.py
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "wird-brand"))
sys.path.insert(0, HERE)
from brand import PALETTE as P  # noqa: E402

F = os.path.join(ROOT, "tokens", "fonts")
R = "file://" + ROOT
C = json.load(open(os.path.join(ROOT, "tokens", "colors.json"), encoding="utf-8"))

CSS = f"""
@font-face{{font-family:P;font-weight:400;src:url(file://{F}/IBMPlexSansArabic-400.ttf)}}
@font-face{{font-family:P;font-weight:500;src:url(file://{F}/IBMPlexSansArabic-500.ttf)}}
@font-face{{font-family:P;font-weight:600;src:url(file://{F}/IBMPlexSansArabic-600.ttf)}}
@font-face{{font-family:L;font-weight:400;src:url(file://{F}/IBMPlexSans-400.ttf)}}
@font-face{{font-family:L;font-weight:500;src:url(file://{F}/IBMPlexSans-500.ttf)}}
@font-face{{font-family:Q;src:url(file://{F}/AmiriQuran-400.ttf)}}
@page{{size:297mm 210mm;margin:0}}
*{{box-sizing:border-box}} html,body{{margin:0;font-family:P,L;color:{P['ink']}}}
.pg{{width:297mm;height:210mm;padding:16mm 18mm 14mm;position:relative;overflow:hidden;page-break-after:always;background:{P['ivory']}}}
.pg.dark{{background:{P['mushaf-green']};color:{P['ivory']}}}
.no{{position:absolute;bottom:9mm;left:18mm;font-family:L;font-size:9pt;color:{P['muted']}}}
.run{{position:absolute;bottom:9mm;right:18mm;font-size:9pt;color:{P['muted']}}}
.dark .no,.dark .run{{color:{P['sage']}}}
.eyebrow{{font-size:10pt;color:{P['emerald']};font-weight:500;margin:0 0 3mm}}
.dark .eyebrow{{color:{P['gold-light']}}}
h1{{font-size:26pt;font-weight:600;margin:0 0 5mm;line-height:1.3;color:{P['mushaf-green']}}}
.dark h1{{color:{P['ivory']}}}
h2{{font-size:13pt;font-weight:600;margin:0 0 2mm;color:{P['mushaf-green']}}}
p,li{{font-size:11pt;line-height:1.85}} ul{{padding-inline-start:5mm;margin:0}}
.grid2{{display:grid;grid-template-columns:1fr 1fr;gap:10mm}} .grid3{{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm}}
.box{{background:{P['paper']};border-radius:4mm;padding:7mm;display:flex;align-items:center;justify-content:center}}
.box.g{{background:{P['mushaf-green']}}} .box.w{{background:#fff;outline:0.3mm solid #E4DCCB}} .box.k{{background:#111}}
.cap{{font-size:9pt;color:{P['muted']};margin-top:2mm}}
img{{display:block;max-width:100%}}
table{{border-collapse:collapse;width:100%;font-size:9.5pt}} td,th{{padding:2mm 2.5mm;border-bottom:0.3mm solid #E4DCCB;text-align:start;vertical-align:middle}}
th{{color:{P['muted']};font-weight:500}}
.mono{{font-family:L;direction:ltr;unicode-bidi:isolate}}
.dont{{position:relative}} .dont:after{{content:'';position:absolute;top:3mm;left:3mm;width:7mm;height:7mm;border-radius:50%;
background:#B3261E url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M3 3l4 4M7 3l-4 4' stroke='white' stroke-width='1.4'/%3E%3C/svg%3E") center/70% no-repeat}}
"""


def pg(n, title, body, eyebrow="", dark=False):
    return (f'<section class="pg{" dark" if dark else ""}"><div class="eyebrow">{eyebrow}</div><h1>{title}</h1>{body}'
            f'<div class="run">وِرد | القرآن الكريم — دليل الهوية البصرية</div><div class="no">{n:02d}</div></section>')


def build():
    pages = []
    # 01 cover
    pages.append(f"""<section class="pg dark" style="display:flex;flex-direction:column;align-items:center;justify-content:center">
<img src="{R}/logo/vertical/wird-vertical-reverse.svg" style="height:92mm">
<div style="margin-top:12mm;font-size:16pt;font-weight:500">دليل الهوية البصرية</div>
<div class="mono" style="margin-top:2mm;font-size:10pt;color:{P['sage']}">Brand Guidelines · v1.0 · 2026</div></section>""")
    # 02 idea
    values = [("السكينة", "مساحات واسعة، ألوان هادئة، حركة بطيئة."), ("الوقار", "خطوط مستقيمة، تناظر، لا زخرفة زائدة."),
              ("الأصالة", "الرحل: قطعة من بيوت المسلمين وحلقات التحفيظ."), ("المواظبة", "الكتاب المفتوح دائمًا على حامله: وِرد كل يوم."),
              ("الحداثة", "هندسة مسطّحة دقيقة تعمل بأي مقاس وعلى أي شاشة."), ("البساطة الفاخرة", "لونان وذهبي قليل؛ القيمة في التفاصيل.")]
    vals = "".join(f'<div><h2>{a}</h2><p style="margin:0">{b}</p></div>' for a, b in values)
    pages.append(pg(2, "الفكرة: كتابٌ مفتوح على رحله كل يوم", f"""<div class="grid2" style="grid-template-columns:1.1fr 1fr">
<div><p>«وِرد» رفيقٌ يومي للمسلم مع القرآن الكريم: يذكّره بورده، وينظّم ختماته، ويسجّل إنجازه، ويفتح له التفسير ومعاني الكلمات.</p>
<p>الرمز مستوحى من <b>الرَّحْل</b>، كرسيّ المصحف الخشبي الذي يُطوى ويُفتح: لوحان متقاطعان يحملان مصحفًا مفتوحًا. هو صورة «الورد» الحاضر في البيت والمسجد — المصحف لا يُغلق، بل ينتظر قارئه في موعده.</p>
<p>بُني الرمز من خطوط مستقيمة فقط بزاوية ثابتة <span class="mono">35°</span>، ويمرّ أحد اللوحين فوق الآخر بفجوة دقيقة كما في <b>التضفير</b> الهندسي الإسلامي. الصفحتان الذهبيتان تستقرّان على الحامل بالفجوة نفسها، فتتّسع من الكعب إلى الحافة كما تنفتح الصفحات.</p></div>
<div class="grid2" style="gap:6mm;align-content:start">{vals}</div></div>""", "01 · الفلسفة"))
    # 03 construction
    pages.append(pg(3, "بناء الرمز", f"""<div class="grid2" style="grid-template-columns:1.55fr 1fr;align-items:start">
<img src="{R}/logo/construction/wird-symbol-construction-grid.png" style="border-radius:3mm">
<div><ul><li>شبكة <span class="mono">1000</span> وحدة، خطوط فرعية كل 25 ورئيسية كل 100.</li>
<li>لوحان بعرض <b>t = 94</b> يتقاطعان في <b>X</b> بزاوية <span class="mono">35°</span> مع الأفق.</li>
<li>كل لوح يُقصّ بخطّين أفقيين فقط: القصّ العلوي والأرض — وهذا ما يجعله حاملًا لا حرف X.</li>
<li>التضفير: اللوح «/» فوق اللوح «\\» بفجوة <b>g = 20</b>، والصفحتان على الحامل بالفجوة ذاتها.</li>
<li>الصفحتان: سماكة 58 عند الكعب و90 عند الحافة، وتتجاوزان طرف الحامل بـ 110.</li>
<li><b>نسخة المقاسات الصغيرة</b> (≤ 64px أو 48px للرمز): ألواح أعرض (128)، بلا فجوة تضفير، وفجوة صفحات 44 — كي يبقى الشكل واضحًا عند 20px.</li>
<li>وحدة المساحة الآمنة <b>x</b> = عرض لوح واحد.</li></ul></div></div>""", "02 · الرمز"))
    # 04 logos
    pages.append(pg(4, "الشعار ونسخه", f"""<div class="grid2" style="grid-template-columns:1.6fr 1fr;gap:7mm">
<div class="box" style="height:62mm"><img src="{R}/logo/horizontal/wird-horizontal-color.svg" style="width:92%"></div>
<div class="box" style="height:62mm;grid-row:span 2"><img src="{R}/logo/vertical/wird-vertical-color.svg" style="height:112mm"></div>
<div class="box g" style="height:62mm"><img src="{R}/logo/horizontal/wird-horizontal-reverse.svg" style="width:92%"></div></div>
<div class="grid3" style="margin-top:6mm;grid-template-columns:1fr 1fr 1.6fr"><div class="cap">الشعار الأفقي — الاستخدام الافتراضي: رؤوس الصفحات، المتاجر، العروض.</div>
<div class="cap">الشعار الرأسي — المساحات المربّعة والطولية: الشاشة الافتتاحية، الملصقات، البطاقات.</div>
<div class="cap">الترتيب من اليمين: الرمز ثم «وِرد» ثم فاصل ذهبي ثم «القرآن الكريم». «وِرد» دائمًا العنصر الأبرز، و«القرآن الكريم» بحجم 30٪ منه.</div></div>""", "03 · الشعار"))
    # 05 symbol + mono
    pages.append(pg(5, "الرمز المستقل، والأبيض والأسود", f"""<div class="grid3" style="grid-template-columns:repeat(4,1fr);gap:6mm">
<div><div class="box" style="height:48mm"><img src="{R}/logo/symbol/wird-symbol-color.svg" style="width:80%"></div><div class="cap">ملوّن — على العاجي/الأبيض</div></div>
<div><div class="box g" style="height:48mm"><img src="{R}/logo/symbol/wird-symbol-reverse.svg" style="width:80%"></div><div class="cap">معكوس — على أخضر المصحف</div></div>
<div><div class="box k" style="height:48mm"><img src="{R}/logo/symbol/wird-symbol-white.svg" style="width:80%"></div><div class="cap">أبيض — على الصور والخلفيات الداكنة</div></div>
<div><div class="box w" style="height:48mm"><img src="{R}/logo/symbol/wird-symbol-black.svg" style="width:80%"></div><div class="cap">أسود — الطباعة بلون واحد والختم</div></div></div>
<div class="grid2" style="margin-top:7mm;gap:6mm"><div class="box k" style="height:40mm"><img src="{R}/logo/horizontal/wird-horizontal-white.svg" style="width:80%"></div>
<div class="box w" style="height:40mm"><img src="{R}/logo/horizontal/wird-horizontal-black.svg" style="width:80%"></div></div>
<p class="cap" style="margin-top:4mm">النسختان الأحاديتان ملفّان مستقلان بلون واحد (لا تُصنعان بتطبيق فلتر). في الرمادي يبقى الفرق بين الحامل والصفحات واضحًا بفضل الفجوة لا اللون وحده.</p>""", "04 · النسخ"))
    # 06 clear space & min size
    pages.append(pg(6, "المساحة الآمنة والحد الأدنى", f"""<div class="grid2" style="grid-template-columns:1.4fr 1fr;align-items:start">
<div class="box" style="padding:10mm;flex-direction:column"><div style="position:relative;outline:0.4mm dashed {P['ink-gold']};background:repeating-linear-gradient(45deg,rgba(138,109,59,.06) 0 2mm,transparent 2mm 4mm)">
<img src="{R}/logo/horizontal/wird-horizontal-color.svg" style="width:150mm;display:block"></div>
<div class="cap" style="margin-top:4mm">الإطار المتقطّع = حدود الملف = المساحة الآمنة الدنيا <b>x</b> (عرض لوح واحد من الرمز) من كل جهة. لا يدخلها نص ولا صورة ولا حافة.</div></div>
<div><table><tr><th>النسخة</th><th>رقمي</th><th>طباعة</th></tr>
<tr><td>الأفقي</td><td class="mono">120 px</td><td class="mono">30 mm</td></tr>
<tr><td>الرأسي</td><td class="mono">64 px</td><td class="mono">18 mm</td></tr>
<tr><td>الرمز</td><td class="mono">24 px</td><td class="mono">8 mm</td></tr>
<tr><td>الرمز — النسخة الصغيرة</td><td class="mono">16–48 px</td><td class="mono">5–12 mm</td></tr></table>
<p style="margin-top:5mm">تحت هذه المقاسات يُستخدم الرمز وحده. بين 16 و48px تُستخدم <b>نسخة المقاسات الصغيرة</b> (ملفات <span class="mono">icon-small-optical</span> و <span class="mono">favicon</span>).</p>
<p>الكسرة الذهبية في «وِرد» جزء من الشعار: لا تُحذف ولا تُستبدل بكسرة الخط، ولا يُكتب الاسم بلا تشكيل في الشعار.</p></div></div>""", "05 · الاستخدام"))
    # 07 colours
    core = ["mushaf-green", "emerald", "ivory", "paper", "ink", "matte-gold", "ink-gold"]
    sw = "".join(f"""<div><div style="height:24mm;border-radius:3mm;background:{C['colors'][k]['hex']};outline:0.3mm solid rgba(0,0,0,.08)"></div>
<div style="font-weight:600;font-size:10.5pt;margin-top:2mm">{C['colors'][k]['name_ar']}</div><div class="mono" style="font-size:9pt">{C['colors'][k]['hex']} · RGB {' '.join(map(str, C['colors'][k]['rgb']))}</div>
<div class="cap" style="margin-top:1mm;line-height:1.6">{C['colors'][k]['usage']}</div></div>""" for k in core)
    rows = "".join(f'<tr><td>{c["fg"]} / {c["bg"]}</td><td class="mono">{c["ratio"]}:1</td><td>{c["verdict"]}</td><td>{c["use"]}</td></tr>' for c in C["contrast"] if (c["fg"] != "matte-gold" or c["bg"] != "ivory") and c["fg"] not in ("emerald-light", "gold-light"))
    pages.append(pg(7, "الألوان", f"""<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4mm">{sw}</div>
<div class="grid2" style="margin-top:6mm;grid-template-columns:1fr 1.5fr;gap:8mm"><div>
<h2>النِّسب</h2><div style="display:flex;height:9mm;border-radius:2mm;overflow:hidden"><div style="flex:60;background:{P['mushaf-green']}"></div><div style="flex:30;background:{P['ivory']};outline:0.3mm solid #E4DCCB"></div><div style="flex:7;background:{P['emerald']}"></div><div style="flex:3;background:{P['matte-gold']}"></div></div>
<p class="cap">الذهبي المطفي على العاجي 2.54:1 — ممنوع؛ استخدم الذهبي الحبري. 60 أخضر المصحف · 30 العاجي/الورق · 7 الزمردي · 3 ذهبي على الأكثر. الذهبي لمسة لا تسيطر، ولا تدرّجات ولا لمعان.</p>
<p class="cap">الوضع الليلي: الليل <span class="mono">#0A2620</span> · العاجي الخافت <span class="mono">#EDE6D8</span> · الزمردي الفاتح <span class="mono">#6DB59A</span> · الذهبي الفاتح <span class="mono">#CDB07A</span>.</p></div>
<div><h2>التباين (WCAG 2.2)</h2><table style="font-size:7.8pt">{rows}</table></div></div>""", "06 · الألوان"))
    # 08 typography
    pages.append(pg(8, "الخطوط", f"""<div class="grid2" style="grid-template-columns:1.2fr 1fr;gap:10mm">
<div><div style="font-size:54pt;font-weight:600;line-height:1.2;color:{P['mushaf-green']}">رفيقك اليومي</div>
<div style="font-size:16pt;font-weight:500;margin:2mm 0 6mm">IBM Plex Sans Arabic — للواجهة كلها</div>
<p style="font-size:12.5pt">أكمل وِردك اليوم: بقيت سبع صفحات على ختم الجزء الثالث. افتح التفسير لأي آية بلمسة، واطّلع على معاني الكلمات دون مغادرة الصفحة.</p>
<div class="mono" style="font-size:12pt;margin-top:3mm">IBM Plex Sans · Daily Wird 0123456789</div>
<div style="font-family:Q;font-size:22pt;margin-top:6mm;line-height:2">ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ</div><div class="cap">Amiri Quran — لنص المصحف فقط (النص من مشروع تنزيل، دون تعديل)</div></div>
<div><table><tr><th>النمط</th><th>الحجم / السطر</th><th>الوزن</th></tr>
<tr><td style="font-size:16pt;font-weight:600">عنوان عرض</td><td class="mono">36 / 1.3</td><td class="mono">600</td></tr>
<tr><td style="font-size:14pt;font-weight:600">عنوان ١</td><td class="mono">28 / 1.35</td><td class="mono">600</td></tr>
<tr><td style="font-size:12pt;font-weight:600">عنوان ٢</td><td class="mono">22 / 1.45</td><td class="mono">600</td></tr>
<tr><td>نص</td><td class="mono">17 / 1.8</td><td class="mono">400</td></tr><tr><td style="font-size:9.5pt">صغير</td><td class="mono">14 / 1.6</td><td class="mono">400</td></tr>
<tr><td style="font-family:Q;font-size:13pt">مصحف</td><td class="mono">26 / 2.2</td><td class="mono">400</td></tr></table>
<p class="cap" style="margin-top:4mm">كل الخطوط برخصة SIL Open Font License 1.1. لا تباعد أحرف ولا مائل مع العربية. في الشعار: «وِرد» IBM Plex Sans Arabic SemiBold و«القرآن الكريم» Medium، محوّلتان إلى مسارات مع كسرة مرسومة.</p></div></div>""", "07 · الخطوط"))
    # 09 icon
    pages.append(pg(9, "أيقونة التطبيق", f"""<div class="grid2" style="grid-template-columns:0.8fr 2fr;gap:8mm;align-items:start">
<div><img src="{R}/icon/ios/AppIcon.appiconset/AppIcon-1024.png" style="width:62mm;border-radius:22.37%">
<ul style="margin-top:5mm;font-size:10pt"><li>الرمز المعكوس على أخضر المصحف، بعرض 60٪ من المربع.</li><li>أندرويد المتكيّفة: الرمز داخل دائرة الأمان 66dp من 108dp (عرض 54٪).</li>
<li>نسخة المقاسات الصغيرة لكل ما دون 64px.</li><li>iOS 18: نسخ داكنة وملوّنة بالنظام (dark/tinted). أندرويد 13: monochrome.</li><li>بلا نصوص وبلا تفاصيل دقيقة.</li></ul></div>
<div><img src="{R}/tests/01-icon-sizes.png" style="border-radius:3mm;height:68mm;object-fit:cover;object-position:top;width:100%">
<img src="{R}/tests/02-masks-adaptive.png" style="border-radius:3mm;margin-top:4mm;height:68mm;object-fit:cover;object-position:top;width:100%"></div></div>""", "08 · الأيقونة"))
    # 10-11 mockups
    pages.append(pg(10, "نماذج تطبيقية", f"""<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5mm">
<div><img src="{R}/mockups/01-home-screen-icon.png" style="border-radius:3mm"><div class="cap">الأيقونة على الشاشة الرئيسية</div></div>
<div><img src="{R}/mockups/02-splash-screen.png" style="border-radius:3mm"><div class="cap">الشاشة الافتتاحية</div></div>
<div><img src="{R}/mockups/03-mushaf-page.png" style="border-radius:3mm"><div class="cap">صفحة المصحف — نص تنزيل دون تعديل</div></div>
<div><img src="{R}/mockups/06-wallpaper-lockscreen.png" style="border-radius:3mm"><div class="cap">خلفية الهاتف (نقش ٣٥°)</div></div></div>""", "09 · التطبيقات"))
    pages.append(pg(11, "نماذج تطبيقية", f"""<div class="grid2" style="gap:7mm">
<div><img src="{R}/mockups/04-social-profile.png" style="border-radius:3mm"><div class="cap">صورة الحساب والغلاف</div></div>
<div><img src="{R}/mockups/05-app-card.png" style="border-radius:3mm"><div class="cap">البطاقة التعريفية</div></div></div>
<p class="cap" style="margin-top:4mm">النقش الخلفي: شبكة خطوط بزاويتي ±35° (زاوية ألواح الرحل) بلون العاجي وشفافية 4–6٪ فقط. يُستخدم على أخضر المصحف وحده.</p>""", "09 · التطبيقات"))
    # 12 don'ts
    logo = f"{R}/logo/horizontal/wird-horizontal-color.svg"
    donts = [(f'<img src="{logo}" style="width:80%;transform:rotate(-12deg)">', "لا تُدوّر الشعار"),
             (f'<img src="{logo}" style="width:80%;height:22mm;object-fit:fill">', "لا تمطّه ولا تضغطه"),
             (f'<img src="{logo}" style="width:80%;filter:hue-rotate(160deg) saturate(2)">', "لا تغيّر ألوانه"),
             (f'<img src="{logo}" style="width:80%;filter:drop-shadow(2mm 2mm 1.5mm rgba(0,0,0,.5))">', "لا ظلال ولا لمعان ولا تدرّجات"),
             (f'<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(60deg,#B39256 0 4mm,#14634F 4mm 8mm)"><img src="{logo}" style="width:80%"></div>', "لا خلفيات مزدحمة"),
             (f'<img src="{R}/logo/horizontal/wird-horizontal-color.svg" style="width:80%;opacity:.35">', "لا شفافية على الشعار")]
    cells = "".join(f'<div><div class="box dont" style="height:40mm;overflow:hidden;padding:0">{h}</div><div class="cap">{t}</div></div>' for h, t in donts)
    pages.append(pg(12, "استخدامات غير صحيحة", f"""<div class="grid3" style="gap:6mm">{cells}</div>
<p class="cap" style="margin-top:4mm">وأيضًا: لا تُضَف آيات أو لفظ الجلالة إلى الشعار أو الأيقونة، ولا يُضَف هلال أو قبة، ولا يُفصل الرمز عن الاسم بترتيب مختلف، ولا يُكتب «وِرد» بخط آخر.</p>""", "10 · المحاذير"))
    # 13 files & credits
    pages.append(pg(13, "الملفات والمصادر", """<div class="grid2" style="gap:10mm"><div><table>
<tr><td class="mono">logo/</td><td>الأفقي والرأسي والرمز وكلمة «وِرد» × (ملوّن، معكوس، أبيض، أسود) × SVG وPNG شفاف 4096px، وشبكة البناء</td></tr>
<tr><td class="mono">icon/ios/</td><td>AppIcon.appiconset (1024 + داكن + ملوّن بالنظام) و AppIcon-AllSizes لكل المقاسات القديمة مع Contents.json</td></tr>
<tr><td class="mono">icon/android/</td><td>mipmap بكل الكثافات، adaptive (foreground/background)، monochrome لأندرويد 13، Vector Drawables، أيقونة المتجر 512</td></tr>
<tr><td class="mono">icon/web/</td><td>favicon.ico/svg، 192، 512، maskable، apple-touch-icon، site.webmanifest</td></tr>
<tr><td class="mono">mockups/</td><td>ست لوحات تطبيقية + ملفات الخلفيات وصورة الحساب والغلاف</td></tr>
<tr><td class="mono">tokens/</td><td>colors.json، tokens.css، fonts.md، الخطوط ورخصها</td></tr>
<tr><td class="mono">tests/</td><td>اختبارات المقاسات والأقنعة والأحادي والتباين والتشابه</td></tr></table></div>
<div><h2>المصادر والرخص</h2><ul style="font-size:10pt">
<li>IBM Plex Sans Arabic / IBM Plex Sans — © IBM Corp. — SIL OFL 1.1.</li><li>Amiri Quran — © The Amiri Project Authors — SIL OFL 1.1.</li>
<li>النص القرآني في نموذج صفحة المصحف: Tanzil Quran Text (Uthmani, v1.1) © Tanzil Project — CC BY 3.0، منقول حرفيًا دون تعديل، tanzil.net.</li>
<li>الرمز والكلمة مرسومان بكود SVG (مسارات) دون صور نقطية.</li></ul>
<h2 style="margin-top:6mm">ملاحظة</h2><p style="font-size:10pt">توجد تطبيقات على المتاجر باسم «Wird/وِرد»؛ يُنصح بمراجعة قانونية لتسجيل العلامة قبل الإطلاق.</p></div></div>""", "11 · المرجع"))
    html = f'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(pages)}</body></html>'
    out = os.path.join(ROOT, "guide")
    os.makedirs(out, exist_ok=True)
    hp = os.path.join(out, ".guide.html")
    open(hp, "w", encoding="utf-8").write(html)
    jobs = [{"in": hp, "out": os.path.join(out, "wird-brand-guidelines.pdf"), "w": 1123, "h": 794, "pdf": {"width": "297mm", "height": "210mm"}}]
    jf = os.path.join(out, ".jobs.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    os.remove(jf)
    return hp


if __name__ == "__main__":
    print(build())
