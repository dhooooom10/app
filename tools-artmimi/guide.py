"""guide/: ARTmimi brand book — HTML (guide/index.html) + PDF (guide/artmimi-brand-book.pdf), A4 landscape."""
import json, os, subprocess
import am, brand as B
from tokens import PALETTE

R = am.ROOT; G = f"{R}/guide"
def rel(p): return "../" + p  # paths relative to guide/
def ex(p): return os.path.exists(f"{R}/{p}")
def img(p, style=""): return f'<img src="{rel(p)}" style="{style}">' if ex(p) else f'<div class="missing">{p}</div>'
def sv(svg, w=None, h=None, style=""):
    a = (f' width="{w}"' if w else "") + (f' height="{h}"' if h else "") + (f' style="{style}"' if style else "")
    return svg.replace("<svg ", "<svg" + a + " ", 1)

def font_face():
    fs = [("Inter Tight", "InterTight-500", 500), ("Inter Tight", "InterTight-700", 700), ("IBM Plex Sans", "IBMPlexSans-400", 400),
          ("IBM Plex Sans", "IBMPlexSans-600", 600), ("IBM Plex Sans Arabic", "IBMPlexSansArabic-400", 400),
          ("IBM Plex Sans Arabic", "IBMPlexSansArabic-500", 500), ("IBM Plex Sans Arabic", "IBMPlexSansArabic-700", 700), ("IBM Plex Mono", "IBMPlexMono-400", 400)]
    return "".join(f"@font-face{{font-family:'{f}';src:url('../tokens/fonts/{n}.ttf');font-weight:{w}}}" for f, n, w in fs)

CSS = font_face() + """
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{background:#2A2F37}
body{font-family:'IBM Plex Sans Arabic','IBM Plex Sans',sans-serif;color:#0E1116}
.pg{width:297mm;height:210mm;position:relative;overflow:hidden;background:#F1EFEA;padding:16mm 18mm 14mm;page-break-after:always;display:flex;flex-direction:column}
@media screen{.pg{margin:10mm auto;box-shadow:0 10px 40px #0006}}
.dark{background:#0E1116;color:#F1EFEA}
.k{font:500 9pt 'IBM Plex Mono';color:#7D601A;letter-spacing:.06em;direction:ltr;text-align:right}
.dark .k{color:#D9AE4E}
h1{font:700 30pt/1.25 'IBM Plex Sans Arabic';margin:3mm 0 5mm}
h1 .en{font:500 15pt 'Inter Tight';color:#5B626C;display:block;margin-top:1mm}
.dark h1 .en{color:#A3A9B1}
h2{font:700 15pt 'IBM Plex Sans Arabic';margin-bottom:2.5mm}
p,li{font:400 10.5pt/1.85 'IBM Plex Sans Arabic'} ul{padding-inline-start:5mm}
.mut{color:#5B626C} .dark .mut{color:#A3A9B1}
.foot{position:absolute;bottom:7mm;inset-inline:18mm;display:flex;justify-content:space-between;font:400 8pt 'Inter Tight';color:#A3A9B1;direction:ltr}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:8mm} .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm} .g4{display:grid;grid-template-columns:repeat(4,1fr);gap:5mm}
.card{background:#fff;border-radius:4mm;padding:6mm} .dark .card{background:#262B33}
.fill{flex:1;min-height:0}
img{max-width:100%;display:block}
.cap{font:500 8.5pt 'IBM Plex Sans Arabic';color:#5B626C;margin-top:2mm}
.sw{border-radius:3mm;padding:4mm;height:100%;display:flex;flex-direction:column;justify-content:flex-end;font:400 8.5pt/1.6 'IBM Plex Mono';direction:ltr;text-align:left}
.sw b{font:600 11pt 'IBM Plex Sans Arabic';direction:rtl;text-align:right;display:block;margin-bottom:1mm}
.no{position:relative} .no::after{content:'✕';position:absolute;top:2mm;left:3mm;color:#C0392B;font:700 14pt sans-serif}
table{border-collapse:collapse;width:100%} td,th{font:400 9pt 'IBM Plex Sans Arabic';padding:1.6mm 2mm;border-bottom:1px solid #E4E2DC;text-align:start}
.missing{border:1px dashed #A3A9B1;padding:6mm;font:400 8pt monospace;color:#A3A9B1}
"""

PAGES = []
def page(title_ar, title_en, body, key, dark=False):
    PAGES.append((title_ar, title_en, body, key, dark))

def build():
    C = B.C; data = json.load(open(f"{R}/tokens/colors.json"))
    # 1 cover
    PAGES.append(None)
    # 3
    page("الجوهر والوعد", "Essence & promise", f"""
<div class="g2 fill"><div><p style="font:700 21pt/1.6 'IBM Plex Sans Arabic'">توجد آرت ميمي لتجعل التطبيق اليومي قطعةً مصنوعة بعناية: هادئة، جميلة، وتحترم انتباهك.</p>
<p class="mut" style="font:500 13pt/1.5 'Inter Tight';margin-top:4mm;direction:ltr;text-align:left">ARTmimi exists to make everyday apps feel crafted: calm, beautiful, and respectful of your attention.</p></div>
<div class="card"><h2>الوعد</h2><ul><li><b>هدوء مصمَّم:</b> لا إعلانات مقتحمة، ولا أنماط مظلمة.</li><li><b>عربية أصيلة بمعيار عالمي:</b> واجهات تُصمَّم بالعربية أولاً.</li>
<li><b>عائلة واحدة بمجالات متعددة:</b> ذِكر، ولعب، ومال، وحياة، بمستوى حِرفة واحد.</li></ul>
<h2 style="margin-top:5mm">الشعار اللفظي</h2><p style="font-size:14pt"><b>تطبيقات تصلك بما يهمّك.</b></p><p class="mut" dir="ltr" style="text-align:left">Apps that connect you to what matters.</p></div></div>""", "01 · STRATEGY")
    # 4
    rows = [("هادئة", "واثقة، بطيئة الإيقاع، تترك مساحة", "باهتة أو مملة"), ("راقية", "دقيقة في التفاصيل، مقتصدة", "متعالية أو باردة"),
            ("فنية", "لها توقيع، وتهتم بالجمال", "غامضة أو مزخرفة"), ("تقنية ودافئة", "هندسة متينة بلمسة إنسانية (mimi)", "باردة كآلة، أو طفولية")]
    page("الشخصية", "Personality", '<div class="g4 fill">' + "".join(
        f'<div class="card"><p style="font:700 20pt \'IBM Plex Sans Arabic\'">{a}</p><p style="margin-top:4mm"><b>هي:</b> {b}</p><p class="mut"><b>ليست:</b> {c}</p></div>' for a, b, c in rows) + "</div>", "01 · STRATEGY")
    # 5
    page("قراءة الاسم", "The name", f"""
<div class="g2 fill"><div><p><b>ART</b> = الحِرفة والجدية والمعيار. <b>mimi</b> = الإيقاع والدفء والقرب. التباين هو قوة الاسم، وحالة الأحرف جزء منه.</p>
<table style="margin-top:5mm"><tr><th>الصيغة</th><th>الاستخدام</th></tr><tr><td dir="ltr">ARTmimi</td><td>✔ دائماً في النصوص والشعار</td></tr>
<tr><td>آرت ميمي</td><td>✔ بالعربية، كلمتان، بالمدّ</td></tr><tr><td dir="ltr">artmimi.studio · @artmimi.studio</td><td>✔ النطاق والحسابات (أحرف صغيرة)</td></tr>
<tr><td dir="ltr">Artmimi · ART MIMI · Art Mimi</td><td>✕ ممنوع</td></tr><tr><td>ارت ميمي · آرتميمي</td><td>✕ ممنوع</td></tr></table>
<p class="mut" style="margin-top:4mm">النطق: <span dir="ltr">/ɑːrt ˈmiː.miː/</span> «آرت ميمي».</p></div>
<div class="card" style="display:grid;place-items:center;gap:6mm">{sv(B.lockup_svg("wordmark","color","en"), w="80%")}{sv(B.lockup_svg("wordmark","color","ar"), w="70%")}</div></div>""", "01 · STRATEGY")
    # 6 competitor map
    comp = [("Tamatem", 8, 2), ("Kammelna", 7, 3), ("Hakbah", 4, 4), ("Muslim Pro", 2, 3), ("Quran.com", 1, 7), ("Tarteel AI", 3, 6), ("ustwo games", 7, 9), ("Snowman", 5, 9)]
    pts = "".join(f'<circle cx="{40+x*42}" cy="{450-y*42}" r="7" fill="#A3A9B1"/><text x="{52+x*42}" y="{455-y*42}" font-family="Inter Tight" font-size="15" fill="#5B626C">{n}</text>' for n, x, y in comp)
    pts += f'<circle cx="{40+4*42}" cy="{450-8*42}" r="13" fill="#D9AE4E"/><circle cx="{40+4*42}" cy="{450-8*42}" r="24" fill="none" stroke="#7D601A" stroke-dasharray="3 4"/><text x="{40+4*42-34}" y="{450-8*42+46}" font-family="Inter Tight" font-weight="700" font-size="17" fill="#0E1116">ARTmimi</text>'
    axes = ('<line x1="40" y1="450" x2="480" y2="450" stroke="#0E1116"/><line x1="40" y1="450" x2="40" y2="20" stroke="#0E1116"/>'
            '<text x="40" y="475" font-size="13" font-family="IBM Plex Sans Arabic">جاد</text><text x="440" y="475" font-size="13" font-family="IBM Plex Sans Arabic">مرِح</text>'
            '<text x="48" y="30" font-size="13" font-family="IBM Plex Sans Arabic">راقٍ</text><text x="48" y="440" font-size="13" font-family="IBM Plex Sans Arabic">جماهيري</text>')
    page("المنافسون والموقع", "Competitive landscape", f"""
<div class="g2 fill"><svg viewBox="0 0 500 490" style="height:135mm" direction="ltr">{axes}{pts}</svg>
<div><p>الربع «الهادئ الراقي» لا تشغله أي علامة عربية تغطي أكثر من مجال. ARTmimi تقف عند (مرِح 4، راقٍ 8): وقار يكفي لتطبيق قرآن، ودفء يكفي للعبة.</p>
<h2 style="margin-top:5mm">ما نتجنبه</h2><ul><li>الأخضر الإسلامي المعتاد والرموز الحرفية (مسجد، هلال).</li><li>الكحلي مع الذهبي (Quran.com).</li><li>التدرّج النعناعي-السماوي (Tarteel).</li><li>ألوان الألعاب الصاخبة (Tamatem).</li></ul>
<p class="mut" style="margin-top:4mm;font-size:9pt">المصادر وتاريخ التحقق: brand/research/RESEARCH.md · المواقع على المحاور تقدير تحريري.</p></div></div>""", "01 · STRATEGY")
    # 7 symbol idea
    page("الفكرة: شبكة تكبر بكل تطبيق", "The idea", f"""
<div class="g2 fill"><div class="card dark" style="background:#0E1116;display:grid;place-items:center">{sv(B.symbol_svg("reverse"), w="70%")}</div>
<div><p style="font:700 15pt/1.7 'IBM Plex Sans Arabic'">خمس عُقد متصلة ترسم «M»، وعقدة ذهبية جديدة تنضم إليها.</p>
<ul style="margin-top:4mm"><li><b>العُقد والوصلات:</b> لغة الشبكات والبيانات والذكاء الاصطناعي. تطبيقاتنا تصل الناس بإيمانهم ومالهم ومتعتهم.</li>
<li><b>النقطتان «··»:</b> اتصال يحدث الآن، أو إشارة تنتقل.</li><li><b>العقدة الذهبية:</b> التطبيق الجديد، والعميل الجديد، والفكرة الجديدة. هي «mimi»: اللمسة الدافئة على هندسة «ART».</li>
<li><b>الذهب:</b> معدن الوصلات الحقيقية في الشرائح الإلكترونية.</li></ul>
<p class="mut" style="margin-top:4mm">تعديل أصالة: حُذفت ساق الـi من المسودة لتجنّب قراءة «Mi» (علامة Xiaomi).</p></div></div>""", "02 · LOGO")
    # 8 construction
    page("شبكة البناء", "Construction", f"""<div class="g2 fill" style="grid-template-columns:1.4fr 1fr">{img("logo/construction/artmimi-symbol-construction.png","max-height:150mm")}
<div><ul><li>الوحدة <b>u = 4</b> على شبكة 100.</li><li>العُقد على الأعمدة 14 · 43 · 72 · 103 والصفوف 22 · 55 · 80.</li><li>سماكة الوصلة 1.25u، ونصف قطر العقدة 1.75u، والعقدة الجديدة 2u.</li>
<li>النقطتان: نصف سماكة الوصلة، بتباعد متساوٍ.</li><li>الإطار المتقطع: <b>المساحة الحرة</b> = قطر عقدة واحدة (3.5u) من كل جانب.</li>
<li>نسخة <b>المقاس الصغير</b> (≤32px): وصلات أسمك (1.75u) ووصلة ذهبية متصلة بدل النقطتين.</li></ul></div></div>""", "02 · LOGO")
    # 9 wordmarks
    page("الشعار النصي بلغتين متكافئتين", "Wordmarks", f"""
<div class="g2 fill"><div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:5mm">{sv(B.lockup_svg("wordmark","color","en"), w="100%")}
<p>Inter Tight: «ART» بوزن 700، و«mimi» بوزن 500. نقطتا الـi <b>عقدتان بينهما وصلة</b>.</p></div>
<div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:5mm">{sv(B.lockup_svg("wordmark","color","ar"), w="92%")}
<p>IBM Plex Sans Arabic: «آرت» 700 و«ميمي» 500. الحروف بلا نقاط (ٮ، ى)، ونقطتا التاء ونقطتا كل ياء <b>عُقد متصلة</b> رُسمت يدوياً. ليست كتابة بخط جاهز.</p></div></div>""", "02 · LOGO")
    # 10 lockups
    page("التكوينات", "Lockups", f"""<div class="g2 fill" style="grid-template-rows:1fr 1fr">
<div class="card" style="display:grid;place-items:center">{sv(B.lockup_svg("horizontal","color","en"), w="85%")}<span class="cap">أفقي (الرئيسي)</span></div>
<div class="card" style="display:grid;place-items:center">{sv(B.lockup_svg("horizontal","color","ar"), w="80%")}<span class="cap">أفقي عربي: الرمز يمين النص</span></div>
<div class="card" style="display:grid;place-items:center">{sv(B.lockup_svg("bilingual","color","en"), w="70%")}<span class="cap">ثنائي اللغة: العربية بعرض اللاتينية نفسه</span></div>
<div class="card dark" style="background:#0E1116;display:grid;place-items:center">{sv(B.lockup_svg("vertical","reverse","en"), h="44mm")}<span class="cap" style="color:#A3A9B1">رأسي</span></div></div>""", "02 · LOGO")
    # 11 clear space & min size
    page("المساحة الحرة وأصغر حجم", "Clear space & minimum size", f"""
<div class="g2 fill"><div class="card" style="display:grid;place-items:center"><div style="border:1.5px dashed #7D601A;padding:9mm">{sv(B.lockup_svg("horizontal","color","en"), w="120mm")}</div>
<p class="cap">المساحة الحرة = قطر عقدة الرمز (x) من كل جانب، ولا يدخلها أي عنصر.</p></div>
<div><table><tr><th>العنصر</th><th>طباعة</th><th>شاشة</th></tr><tr><td>الشعار الأفقي</td><td>25mm عرضاً</td><td>96px</td></tr><tr><td>الشعار الرأسي</td><td>18mm</td><td>64px</td></tr>
<tr><td>الرمز</td><td>8mm</td><td>24px (النسخة الكاملة)</td></tr><tr><td>الرمز، نسخة صغيرة</td><td>5mm</td><td>16px</td></tr><tr><td>تطريز</td><td>25mm للرمز</td><td>—</td></tr><tr><td>الختم الدائري</td><td>20mm</td><td>120px</td></tr></table>
{img("tests/01-sizes.png","margin-top:5mm;border-radius:3mm")}</div></div>""", "02 · LOGO")
    # 12 colourways
    ways = [("color", C["paper"], "ملوّن على فاتح"), ("reverse", C["silicon"], "سالب على داكن (الأساسي للتطبيقات)"), ("black", "#fff", "أحادي أسود"), ("white", C["slate"], "أحادي أبيض")]
    page("نسخ الألوان", "Colourways", '<div class="g2 fill" style="grid-template-rows:1fr 1fr">' + "".join(
        f'<div style="background:{bg};border-radius:4mm;display:grid;place-items:center;border:1px solid #E4E2DC">{sv(B.lockup_svg("horizontal", w, "en"), w="70%")}<span class="cap" style="color:{"#A3A9B1" if w in ("reverse","white") else "#5B626C"}">{lab}</span></div>' for w, bg, lab in ways) + "</div>", "02 · LOGO")
    # 13 misuse
    hz = B.lockup_svg("horizontal", "color", "en")
    bad = [
        (sv(hz, w="90%", style="transform:scaleX(1.35)"), "لا تمطّ الشعار"),
        (sv(hz, w="80%", style="transform:rotate(-12deg)"), "لا تدوّره"),
        (sv(hz.replace(B.C["silicon"], "#D9AE4E").replace(B.C["gold_deep"], "#19C3F0"), w="85%"), "لا تغيّر الألوان"),
        (sv(hz, w="85%", style="filter:drop-shadow(4px 4px 3px #0008)"), "لا ظلال ولا تأثيرات"),
        (f'<div style="font:400 20pt \'IBM Plex Sans\'">{sv(B.symbol_svg("color"), h="14mm")} Artmimi</div>', "لا تُعِد كتابته بخط آخر"),
        (sv(B.symbol_svg("color").replace('fill="#7D601A"/>', 'fill="#7D601A" transform="translate(-60 40)"/>'), h="30mm"), "لا تحرّك العُقد"),
        (f'<div style="background:linear-gradient(120deg,#E85D4A,#3FA7D6,#F2C14E);width:100%;height:100%;display:grid;place-items:center;border-radius:3mm">{sv(B.lockup_svg("horizontal","color","en"), w="85%")}</div>', "لا تضعه على صورة مزدحمة"),
        (sv(hz, w="85%", style="opacity:.35"), "لا تخفّف شفافيته"),
    ]
    page("الاستخدامات الممنوعة", "Misuse", '<div class="g4 fill" style="grid-template-rows:1fr 1fr">' + "".join(
        f'<div class="card no" style="display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;padding:4mm"><div style="height:30mm;width:100%;display:grid;place-items:center">{b}</div><span class="cap">{t}</span></div>' for b, t in bad) + "</div>", "02 · LOGO")
    # 14 signature / icon / seal
    page("الأيقونة والتوقيع والختم", "App icon, avatar, seal", f"""<div class="g4 fill">
<div class="card" style="display:grid;place-items:center">{img("icon/app/ios-app-icon-1024.png","width:42mm;border-radius:9.5mm")}<span class="cap">أيقونة التطبيق (iOS/Android)</span></div>
<div class="card" style="display:grid;place-items:center">{img("icon/social/avatar-instagram-320.png","width:42mm;border-radius:50%")}<span class="cap">صورة الحسابات (دائرية)</span></div>
<div class="card" style="display:grid;place-items:center">{img("logo/seal/artmimi-seal-reverse.png","width:46mm")}<span class="cap">الختم الدائري: ملصقات وتغليف</span></div>
<div class="card" style="display:grid;place-items:center"><div style="position:relative;width:42mm;height:42mm;border-radius:9.5mm;background:#3FA7D6">{sv(B.tile_svg("reverse",radius=22,small=True), w="9mm", style="position:absolute;bottom:2.5mm;left:2.5mm;border-radius:2mm")}</div><span class="cap">توقيع الاستوديو على تطبيقاته: بلاطة 18% في الزاوية السفلية، أو «من آرت ميمي» في شاشة البداية</span></div></div>""", "02 · LOGO")
    # 15 palette
    sws = ""
    for k, ar, en, role, pms, cmyk in PALETTE:
        h = C[k]; dark = k in ("silicon", "graphite", "gold_deep", "slate")
        r_, g_, b_ = data["colors"][k]["rgb"]
        sws += (f'<div class="sw" style="background:{h};color:{"#F1EFEA" if dark else "#0E1116"};border:1px solid #E4E2DC;height:{"62mm" if role=="primary" else "48mm"}">'
                f'<b>{ar} · {en}</b>{h}<br>RGB {r_} {g_} {b_}<br>CMYK {cmyk[0]} {cmyk[1]} {cmyk[2]} {cmyk[3]}<br>PMS {pms}</div>')
    page("الألوان", "Colour", f'<div class="fill" style="display:grid;grid-template-columns:repeat(5,1fr);gap:4mm;align-content:start">{sws}</div><p class="mut" style="font-size:9pt">النِّسب: 60% سيليكون أو ورق · 30% محايدات · 10% ذهب. الذهب الفاتح #D9AE4E على الداكن فقط. Pantone تقريبي ويُعتمد من دليل ألوان فعلي.</p>', "03 · COLOUR")
    # 16 contrast
    page("جدول التباين", "Contrast (WCAG 2.2)", f'<div class="fill">{img("tests/04-contrast.png","max-height:160mm;margin:auto")}</div>', "03 · COLOUR")
    # 17 typography
    page("الخطوط", "Typography", f"""<div class="g3 fill">
<div class="card"><p class="k">DISPLAY · LATIN</p><p style="font:700 34pt 'Inter Tight';direction:ltr;text-align:left">Inter Tight</p><p style="font:500 13pt 'Inter Tight';direction:ltr;text-align:left">Apps that connect you.</p><p class="mut" style="margin-top:3mm">العناوين اللاتينية · 500 و700 · SIL OFL 1.1</p></div>
<div class="card"><p class="k">TEXT · LATIN</p><p style="font:600 30pt 'IBM Plex Sans';direction:ltr;text-align:left">IBM Plex Sans</p><p style="font:400 11pt/1.6 'IBM Plex Sans';direction:ltr;text-align:left">Calm, precise apps for faith, money, play and life.</p><p class="mut" style="margin-top:3mm">النصوص اللاتينية · 400 و600 · SIL OFL 1.1</p></div>
<div class="card"><p class="k">ARABIC · ALL ROLES</p><p style="font:700 30pt 'IBM Plex Sans Arabic'">آي بي إم بلكس</p><p style="font:400 12pt/1.8 'IBM Plex Sans Arabic'">تطبيقات هادئة ودقيقة للإيمان والمال واللعب والحياة.</p><p class="mut" style="margin-top:3mm">كل الأدوار العربية · 400 و500 و700 · SIL OFL 1.1</p></div></div>
<p class="mut" style="font-size:9pt">IBM Plex Mono للأرقام والبيانات والكود. الملفات والرخص في tokens/fonts/. لا تباعد أحرف ولا أحرف كبيرة في العربية.</p>""", "04 · TYPE")
    # 18 scale
    scale = [("hero", 76, "تطبيقات تصلك"), ("display", 61, "بما يهمّك"), ("h1", 49, "عنوان رئيسي"), ("h2", 39, "عنوان قسم"), ("h3", 31, "عنوان فرعي"), ("lead", 20, "فقرة افتتاحية أكبر قليلاً"), ("body", 16, "نص أساسي بارتفاع سطر 1.8 للعربية و1.5 للاتينية."), ("caption", 14, "تعليق صغير"), ("micro", 12, "ملاحظة")]
    page("سلّم الأحجام", "Type scale · ratio 1.25 · base 16px", '<div class="fill">' + "".join(
        f'<div style="display:flex;align-items:baseline;gap:6mm;border-bottom:1px solid #E4E2DC;padding:1mm 0"><span class="k" style="width:30mm;text-align:left">{n} · {px}px</span><span style="font:{700 if px>=31 else 400} {px*0.62:.1f}pt/1.3 \'IBM Plex Sans Arabic\'">{t}</span></div>' for n, px, t in scale) + "</div>", "04 · TYPE")
    # 19 pattern
    page("النقش", "Pattern · node mesh", f"""<div class="g3 fill">{img("pattern/artmimi-mesh-dark-3x3-seamless-check.png","border-radius:3mm")}{img("pattern/artmimi-mesh-light-3x3-seamless-check.png","border-radius:3mm")}
<div><p>شبكة عُقد متصلة بلا حواف (تتكرر بلا فواصل)، تتولد من منطق الرمز نفسه. ثلاث عُقد ذهبية فقط في كل بلاطة.</p><ul style="margin-top:3mm"><li>الداكن: التغليف، والخلفيات، وشاشات البداية.</li><li>الفاتح: الورق، والمواقع، والعروض.</li><li>نقش الرمز المتكرر: الشريط اللاصق والورق الداخلي.</li></ul>{img("pattern/artmimi-symbol-repeat-tile-1200.png","margin-top:4mm;border-radius:3mm")}</div></div>""", "05 · ELEMENTS")
    # 20 icons
    page("الأيقونات", "Icon set · 12", f"""<div class="fill">{img("icons/am-icons-sheet.png","border-radius:3mm")}</div>
<p class="mut" style="font-size:9pt">شبكة 24، وخط 1.75، وأطراف وزوايا دائرية. <b>التوقيع:</b> طرف واحد في كل أيقونة ينتهي بعقدة ذهبية، أو تجلس العقدة على نقطة المعنى. SVG فاتح وداكن في icons/.</p>""", "05 · ELEMENTS")
    # 21 photography
    do = ["أيدٍ حقيقية تستخدم الهاتف في ضوء طبيعي جانبي دافئ", "مكتب الاستوديو: شاشات، ورسومات، وأوراق تصميم، بلقطات قريبة وهادئة", "خلفيات داكنة (سيليكون) أو فاتحة (ورق) بمساحات فارغة لوضع النص", "لقطات شاشات حقيقية من تطبيقاتنا داخل إطار جهاز بسيط", "لمسة ذهبية واحدة: انعكاس ضوء، أو كوب، أو قلم"]
    dont = ["صور مخزنة لأشخاص يبتسمون للكاميرا", "روبوتات ودوائر زرقاء متوهجة (كليشيه «التقنية»)", "ألوان مشبعة وفلاتر قوية", "صور دينية مستهلكة (مسجد عند الغروب) لتسويق تطبيق ديني", "خلفيات مزدحمة يوضع فوقها الشعار مباشرة"]
    ph = lambda bg, inner: f'<div style="height:34mm;border-radius:3mm;background:{bg};position:relative;overflow:hidden">{inner}</div>'
    phone = '<div style="position:absolute;left:38%;top:18%;width:16mm;height:30mm;border-radius:3mm;background:#0E1116;border:1.5px solid #3a3f47"></div><div style="position:absolute;left:30%;top:58%;width:30mm;height:22mm;border-radius:50% 50% 0 0;background:#B98A6A;opacity:.8"></div>'
    page("أسلوب الصور", "Photography", f"""<div class="g2 fill"><div class="card"><h2 style="color:#1B5E20">✔ نصوّر</h2>{ph("radial-gradient(circle at 80% 20%,#D9AE4E55,#0E1116 60%)", phone)}<ul style="margin-top:3mm">{"".join(f"<li>{x}</li>" for x in do)}</ul></div>
<div class="card"><h2 style="color:#B03A2E">✕ لا نصوّر</h2>{ph("linear-gradient(135deg,#00D4FF,#7A00FF)", '<div style="position:absolute;inset:0;display:grid;place-items:center;font:700 22pt sans-serif;color:#fff">🤖✨</div>')}<ul style="margin-top:3mm">{"".join(f"<li>{x}</li>" for x in dont)}</ul></div></div>
<p class="mut" style="font-size:9pt">الصور توضيحية تخطيطية. التصوير الفعلي يُنفَّذ لاحقاً وفق هذه القواعد.</p>""", "05 · ELEMENTS")
    # 22 motion
    page("الحركة", "Motion", f"""<div class="fill">{img("motion/artmimi-logo-reveal-keyframes.png","border-radius:3mm")}
<div class="g3" style="margin-top:6mm"><div><h2>القصة (ثانيتان)</h2><p>العُقد تضيء واحدة تلو الأخرى، ثم تُرسم الوصلات بينها لتصبح «M»، ثم تنتقل نبضتان، وتتصل العقدة الذهبية، ويستقر الاسم.</p></div>
<div><h2>القواعد</h2><ul><li>منحنى التسارع cubic-bezier(.2,.7,.1,1)، ولا ارتداد قوي.</li><li>المدد: 160 / 320 / 640ms.</li><li>تظهر العقد قبل الوصلات دائماً.</li><li>احترام prefers-reduced-motion.</li></ul></div>
<div><h2>الملفات</h2><ul dir="ltr" style="text-align:left;font-family:'IBM Plex Mono';font-size:9pt"><li>artmimi-logo-reveal.lottie.json</li><li>artmimi-logo-reveal.svg</li><li>…-1080.mp4 · …-1080x1920.mp4</li></ul></div></div></div>""", "06 · MOTION")
    # 23 voice
    page("النبرة", "Tone of voice", """<div class="g2 fill"><div><p style="font:700 15pt/1.7 'IBM Plex Sans Arabic'">نتكلم كمهندس فنان: يعرف ما يقول، ويقوله بهدوء.</p>
<table style="margin-top:4mm"><tr><th>نحن</th><th>ولسنا</th></tr><tr><td>واضحون: جملة قصيرة وفعل مباشر</td><td>تقنيين بلا داعٍ</td></tr><tr><td>هادئون: بلا تعجّب</td><td>باردين أو رسميين</td></tr><tr><td>دقيقون: أرقام لا مبالغات</td><td>مبالغين</td></tr><tr><td>دافئون: نخاطب الإنسان</td><td>مدلّلين أو طفوليين</td></tr></table></div>
<div class="card"><h2>قواعد سريعة</h2><ul><li>فصحى معاصرة خفيفة. Sentence case بالإنجليزية.</li><li>إيموجي واحد كحد أقصى، ونفضّل «··●».</li><li>أرقام غربية في الواجهات.</li><li>رسائل الخطأ: ماذا حدث، وماذا تفعل، وطمأنة.</li></ul></div></div>""", "07 · VOICE")
    ex_ = [("نبذة الحساب", "استوديو تقنية سعودي · نصمم ونبني تطبيقات هادئة ودقيقة · للإيمان والمال واللعب والحياة", "Saudi app studio · Calm, precise apps for faith, money, play and life."),
           ("شكر بعد الاشتراك", "أهلاً بك في «وِرد». جهّزنا كل شيء ليكون وردك اليومي أسهل.", "Welcome to Wird. Everything's set up to make your daily reading easier."),
           ("إعلان تطبيق", "عُقدة جديدة في شبكتنا ··● «وِرد» متاح الآن: مصحف هادئ بلا إعلانات.", "A new node joins the network ··● Wird is live: a calm, ad-free Quran app."),
           ("رد على شكوى", "نعتذر عن هذا، ومعك حق. فريقنا يتابع المشكلة الآن، وسنرسل لك تحديثاً خلال 24 ساعة.", "We're sorry, and you're right. We're on it and will update you within 24 hours."),
           ("رسالة خطأ", "تعذّر الاتصال الآن. تحقق من الإنترنت ثم أعد المحاولة. لن يضيع شيء مما كتبته.", "Can't connect right now. Try again. Nothing you wrote will be lost."),
           ("وظيفة", "نبحث عن مصمم واجهات يحب التفاصيل الصغيرة. الرياض أو عن بُعد.", "We're hiring a product designer who cares about the small things.")]
    page("أمثلة النبرة", "Voice in use (10 examples in brand/03-VOICE.md)", '<div class="g3 fill">' + "".join(
        f'<div class="card"><p class="k">{t}</p><p style="font-weight:500;margin-top:2mm">{a}</p><p class="mut" dir="ltr" style="text-align:left;font:400 9.5pt/1.6 \'IBM Plex Sans\'">{e}</p></div>' for t, a, e in ex_) + "</div>", "07 · VOICE")
    # 25-28 applications
    page("التطبيقات: إنستغرام", "Applications · Instagram", f'<div class="g2 fill" style="grid-template-columns:1fr 1.3fr">{img("social/instagram-profile-mockup.png","max-height:165mm;margin:auto")}<div class="g3" style="align-content:start">' +
         "".join(img("social/posts/" + f, "border-radius:2mm") for f in sorted(os.listdir(R + "/social/posts"))) + "</div></div>", "08 · APPLICATIONS")
    page("التطبيقات: الموقع", "Applications · Studio website", f'<div class="g2 fill" style="grid-template-columns:2.2fr 1fr">{img("web/screenshots/index-desktop-1440.png","max-height:160mm;object-fit:cover;object-position:top;border-radius:3mm")}{img("web/screenshots/index-mobile-390.png","max-height:160mm;object-fit:cover;object-position:top;border-radius:3mm")}</div>', "08 · APPLICATIONS")
    page("التطبيقات: المطبوعات", "Applications · Print", f"""<div class="g3 fill" style="align-items:center">{img("print/previews/business-card-90x50mm.png")}{img("print/previews/business-card-90x50mm-back.png")}{img("print/previews/letterhead-A4.png","max-height:70mm;margin:auto")}
{img("print/previews/rollup-banner-850x2000mm.png","max-height:80mm;margin:auto")}{img("print/previews/booth-backwall-3000x2400mm.png")}{img("email/email-signature-preview.png")}</div>""", "08 · APPLICATIONS")
    page("التطبيقات: الهدايا والتغليف", "Applications · Merch & packaging", f"""<div class="g3 fill">{img("packaging/mockups/box-and-cards.png","border-radius:3mm")}{img("packaging/mockups/tshirt-front-back.png","border-radius:3mm")}{img("packaging/mockups/tote.png","border-radius:3mm")}
{img("packaging/mockups/mug.png","border-radius:3mm")}{img("packaging/mockups/notebook-and-stickers.png","border-radius:3mm")}{img("packaging/previews/thank-you-card-A6.png","border-radius:3mm")}</div>""", "08 · APPLICATIONS")
    # 29 tests
    page("نتائج الاختبارات", "Tests", f"""<div class="g2 fill" style="grid-template-rows:1fr 1fr">{img("tests/02-color-mono-busy.png","max-height:78mm;object-fit:contain")}{img("tests/03-print-stamp-embroidery.png","max-height:78mm;object-fit:contain")}
{img("tests/05-silhouette-distinctiveness.png","max-height:70mm;object-fit:contain")}<div class="card"><h2>الأصالة</h2><p style="font-size:9.5pt">قورن الرمز بعلامات تحمل M أو عُقداً أو نقطة بعد الاسم: Xiaomi «Mi» (عولجت بحذف ساق الـi)، وMcDonald's وMotorola وGmail وMedium، وشعارات الرسوم البيانية (Neo4j)، والنقطة الملوّنة بعد الاسم (Deloitte). الفارق: «M» من عُقد ووصلات مستقيمة + انتقال «··» + عقدة منفصلة. هذا التركيب لم نجده عند المنافسين الثمانية. <b>هذا ليس بحثاً قانونياً.</b></p></div></div>""", "09 · TESTS")
    # 30 next steps
    page("خطواتك التالية", "Next steps", """<div class="g3 fill">
<div class="card"><h2>1 · تسجيل العلامة</h2><ul><li>بحث يدوي في SAIP وWIPO Brand DB (الرابطان في README).</li><li>الفئات المقترحة: 9، و41، و42.</li><li>محامٍ أو وكيل علامات مرخّص قبل الإيداع.</li></ul></div>
<div class="card"><h2>2 · النطاق والحسابات</h2><ul><li>artmimi.studio (يبدو متاحاً).</li><li>@artmimi.studio في إنستغرام وتيك توك، و@artmimi_studio في إكس وسناب.</li><li>artmimi.com معروض للبيع (اختياري).</li></ul></div>
<div class="card"><h2>3 · المطبعة</h2><ul><li>أرسل ملفات print/ وpackaging/ (CMYK، وهامش قص 3mm).</li><li>اطلب بروفة ورقية، وطابق الذهبي بدليل Pantone.</li><li>اطلب من المطبعة تطبيق ملف ICC الخاص بها (FOGRA39 أو GRACoL).</li></ul></div></div>""", "10 · NEXT")
    return PAGES

def render():
    pages = build(); total = len(pages); html = []
    cover = f"""<section class="pg dark" style="justify-content:space-between">{''.join([])}
<div class="k">BRAND BOOK · v1.0 · 2026</div>
<div style="display:flex;align-items:center;gap:14mm">{sv(B.lockup_svg("vertical","reverse","en"), h="70mm")}
<div><p style="font:700 28pt/1.4 'IBM Plex Sans Arabic'">دليل هوية آرت ميمي</p><p class="mut" style="font:500 14pt 'Inter Tight';direction:ltr;text-align:right">ARTmimi brand guidelines</p>
<p style="font:400 13pt 'IBM Plex Sans Arabic';margin-top:6mm;color:#D9AE4E">تطبيقات تصلك بما يهمّك.</p></div></div>
<div class="foot"><span>artmimi.studio</span><span>01 / {total + 1}</span></div></section>"""
    html.append(cover)
    toc = "".join(f'<li style="display:flex;justify-content:space-between;border-bottom:1px solid #E4E2DC;padding:1mm 0"><span>{p[0]}</span><span class="k">{i+3:02d}</span></li>' for i, p in enumerate(pages[1:]))
    html.append(f'<section class="pg"><div class="k">CONTENTS</div><h1>المحتويات<span class="en">Contents</span></h1><ul style="list-style:none;columns:2;column-gap:12mm">{toc}</ul><div class="foot"><span>ARTmimi · آرت ميمي</span><span>02 / {total + 1}</span></div></section>')
    for i, p in enumerate(pages[1:]):
        t_ar, t_en, body, key, dark = p
        html.append(f'<section class="pg{" dark" if dark else ""}"><div class="k">{key}</div><h1>{t_ar}<span class="en">{t_en}</span></h1>{body}'
                    f'<div class="foot"><span>ARTmimi · آرت ميمي</span><span>{i+3:02d} / {total + 1}</span></div></section>')
    doc = f'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>ARTmimi brand book</title><style>{CSS}</style></head><body>{"".join(html)}</body></html>'
    am.save(f"{G}/index.html", doc)
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://{G}/index.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
await p.pdf({{path:'{G}/artmimi-brand-book.pdf',preferCSSPageSize:true,printBackground:true}});await b.close();}})();"""
    am.save(f"{G}/_pdf.js", js); subprocess.run(["node", f"{G}/_pdf.js"], check=True, cwd=os.path.dirname(__file__)); os.remove(f"{G}/_pdf.js")
    print("pages:", total + 1)

if __name__ == "__main__":
    render()
