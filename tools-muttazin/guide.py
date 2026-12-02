"""Brand guidelines PDF for «متّزن» (A4 landscape) → muttazin-brand/guide/muttazin-brand-guidelines.pdf

python3 tools-muttazin/guide.py   (after build, tokens, icons_ui, currency, tests, mockups)
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from brand import ROOT, FONTS, BRAND, lockup, icon_svg  # noqa: E402
from tokens import NEUTRAL, BRANDROLE, SEMANTIC, CHART, TYPE  # noqa: E402

OUT = os.path.join(ROOT, "guide")
os.makedirs(OUT, exist_ok=True)

TONE = [
    ("ترحيب أول مرة", "أهلاً فيك في متّزن. خلّنا نعرف وين تروح فلوسك، بدون تعقيد."),
    ("تذكير بتسجيل الصرف", "صرفت شي اليوم؟ سجّله بثانيتين، ونرتّبه لك."),
    ("قارب حد الفئة", "باقي لك 120 ريال في «مطاعم ومقاهي» لآخر الشهر. على راحتك."),
    ("رسالة خطأ", "ما قدرنا نحفظ العملية الحين، الاتصال ضعيف. بياناتك بأمان، وبنحاول مرة ثانية تلقائياً."),
    ("تهنئة بتحقيق هدف", "وصلت! جمعت 9,000 ريال لسفر الصيف قبل موعدك بشهر. تعبك يستاهل."),
]
TONE_RULES = [
    ("هادئ لا قلق", "نصف ما حدث بالأرقام ولا نهوّل. لا «تحذير!» ولا علامات تعجب متتالية."),
    ("صديق لا محاسب", "لا لوم ولا «لقد تجاوزت». نقول «تعدّيت شوي» ونقترح خطوة."),
    ("واضح لا تقني", "«بقي لك» بدل «الرصيد المتبقي من المخصّص»."),
    ("محلي معتدل", "بيضاء سعودية خفيفة في التنبيهات، وفصحى بسيطة في الإعدادات والقانونيات."),
    ("صادق", "لا وعود بالثراء ولا «ضاعف أموالك». نحن نرتّب ونوضح فقط."),
]


def fill(svg):
    head, rest = svg.split(">", 1)
    head = re.sub(r'\s(width|height)="[^"]*"', "", head)
    return head + ' style="width:100%;height:100%;display:block">' + rest


def img(rel, style=""):
    return f'<img src="file://{os.path.join(ROOT, rel)}" style="{style}">'


CSS = f"""
@font-face{{font-family:Kufi;src:url('file://{FONTS}/NotoKufiArabic.ttf');font-weight:100 900}}
@font-face{{font-family:Inter;src:url('file://{FONTS}/Inter.ttf');font-weight:100 900}}
@page{{size:297mm 210mm;margin:0}}
*{{margin:0;box-sizing:border-box}} html,body{{font-family:Kufi;color:#0C0F16}}
.pg{{width:297mm;height:210mm;page-break-after:always;position:relative;overflow:hidden;background:#F7F5F0;padding:16mm 18mm}}
.pg.dark{{background:linear-gradient(180deg,#1B2130,#0C0F16);color:#F3F1EC}}
.n{{position:absolute;bottom:8mm;left:18mm;font:500 9pt Inter;color:#8E94A4}} .sec{{position:absolute;bottom:8mm;right:18mm;font:500 9pt Kufi;color:#8E94A4}}
h1{{font:700 26pt Kufi;margin-bottom:3mm}} h2{{font:700 13pt Kufi;margin:4mm 0 2mm}} p,li{{font:400 10.5pt/1.9 Kufi;color:#4A5061}} .dark p{{color:#B9BECB}}
.grid{{display:grid;gap:6mm}} .card{{background:#fff;border-radius:5mm;padding:6mm;position:relative}}
.k{{font:500 8.5pt Inter;color:#646A7B;direction:ltr;text-align:right}}
.sw{{border-radius:4mm;padding:4mm;height:34mm;display:flex;flex-direction:column;justify-content:flex-end;font:600 10pt Kufi}}
.sw small{{font:500 8.5pt Inter;direction:ltr;text-align:right;opacity:.85}}
table{{border-collapse:collapse;width:100%}} td,th{{font:500 9pt Kufi;padding:1.6mm 2mm;border-bottom:1px solid #E2DED6;text-align:right}} th{{font-weight:700;border-bottom:1.5px solid #0C0F16}}
.x{{position:absolute;top:3mm;left:3mm;width:6mm;height:6mm;border-radius:50%;background:#B0392B;color:#fff;font:700 9pt Inter;display:flex;align-items:center;justify-content:center}}
"""


def P(sec, n, body, dark=False, style=""):
    return f'<section class="pg{" dark" if dark else ""}" style="{style}">{body}<span class="sec">{sec}</span><span class="n">متّزن · دليل الهوية · {n:02d}</span></section>'


def pages():
    H_C, H_R = fill(lockup("horizontal", "color")[0]), fill(lockup("horizontal", "reverse")[0])
    V_C = fill(lockup("vertical", "color")[0])
    S_C, S_R, S_W, S_B = (fill(lockup("symbol", w)[0]) for w in ("color", "reverse", "white", "black"))
    ICON = fill(icon_svg(1024)[0])
    out = []
    # 1 cover
    out.append(P("", 1, f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12mm">'
                        f'<div style="height:34mm">{H_R}</div><div style="font:500 14pt Kufi;color:#B9BECB">دليل الهوية البصرية · الإصدار 1.0 · 2026</div></div>', dark=True))
    # 2 idea
    out.append(P("الفكرة", 2, f'''<div style="display:grid;grid-template-columns:1.1fr 1fr;gap:14mm;height:100%;align-items:center">
<div><h1>دخلك وصرفك… في صورة واحدة.</h1>
<p>«متّزن» مستشار مالي هادئ وأمين، لا محاسب يلوم، ولا تطبيق استثمار صاخب. والرمز يقول ذلك ببساطة: بلاطتان من زجاج.</p>
<p><b style="color:#B26F0E">الذهبية الكبرى</b> هي ما يدخل. <b style="color:#0A6580">الفيروزية الأصغر</b> هي ما يخرج، وهي دائماً أصغر من الدخل.
وحيث تتقاطعان يضيء <b>الجزء الذي تتحكم فيه</b>: قراراتك.</p>
<h2>الشخصية</h2><p>هادئ · واضح · أمين · محلي معاصر · مشجّع</p>
<h2>الألوان من المكان</h2><p>ذهب الرمل من صحراء نجد، وفيروز البحر الأحمر، وحبر ليل الجزيرة. ألوان دافئة وموثوقة، بعيدة عن أخضر البنوك وأزرقها المعتادين.</p></div>
<div style="height:120mm;border-radius:8mm;overflow:hidden">{ICON}</div></div>'''))
    # 3 construction
    out.append(P("الرمز", 3, f'''<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:10mm;align-items:center;height:100%">
<div><h1>البناء</h1><p>مربعان بزوايا مدوّرة بنصف قطر = ربع الضلع. البلاطة A (الدخل) = 500 وحدة، والبلاطة B (الصرف) = 380 وحدة، أي 0.76 من A.
تتداخلان 210 وحدات على المحورين، والتقاطع شكل مستقل بزاويتين مدوّرتين.</p>
<p>المساحة الحرة <b>x = B/2</b> من كل جانب. في النسخ أحادية اللون تُفصل القطع الثلاث بخط رفيع (26 وحدة) ليبقى التقاطع مقروءاً.</p>
<div style="display:flex;gap:5mm;margin-top:6mm">{''.join(f'<div style="width:28mm;height:28mm;border-radius:4mm;background:{bg};padding:3mm">{s}</div>' for s, bg in ((S_C, "#fff"), (S_R, "#0C0F16"), (S_B, "#fff"), (S_W, "#0C0F16")))}</div></div>
<div class="card" style="padding:2mm">{img("logo/construction/muttazin-symbol-construction-grid.png", "width:100%;display:block;border-radius:4mm")}</div></div>'''))
    # 4 logos
    out.append(P("الشعار", 4, f'''<h1>الشعار ونسخه</h1><p>الأفقي هو الأساس في الواجهات والمواقع، والرأسي للمساحات المربعة. الرمز يكون أولاً من اليمين، ثم «متّزن»، ثم فاصل رفيع، ثم «Muttazin». ونقطة النون بلاطة صغيرة بذهبي الرمل.</p>
<div class="grid" style="grid-template-columns:1fr 1fr;margin-top:6mm">
<div class="card" style="height:42mm;display:flex;align-items:center;justify-content:center"><div style="height:24mm">{H_C}</div></div>
<div class="card" style="height:42mm;display:flex;align-items:center;justify-content:center;background:#0C0F16"><div style="height:24mm">{H_R}</div></div>
<div class="card" style="height:62mm;display:flex;align-items:center;justify-content:center"><div style="height:48mm">{V_C}</div></div>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:4mm">
<div class="card" style="display:flex;align-items:center;justify-content:center;background:#000"><div style="height:13mm">{fill(lockup("horizontal", "white")[0])}</div></div>
<div class="card" style="display:flex;align-items:center;justify-content:center"><div style="height:13mm">{fill(lockup("horizontal", "black")[0])}</div></div>
<div class="card" style="display:flex;align-items:center;justify-content:center;background:#2AA3C2"><div style="height:13mm">{fill(lockup("horizontal", "white")[0])}</div></div>
<div class="card" style="display:flex;align-items:center;justify-content:center;background:#EFAA3F"><div style="height:13mm">{fill(lockup("horizontal", "black")[0])}</div></div></div></div>'''))
    # 5 icon
    out.append(P("الأيقونة", 5, f'''<h1>أيقونة التطبيق</h1><p>الأرضية حبر الليل بتدرج خفيف وضوء دافئ من الأعلى. ما دون 64px تستخدم نسخة بصرية أكبر بـ12%. وفي أندرويد تقع أبعد نقطة من الرمز داخل دائرة 60dp من المنطقة الآمنة 66dp.</p>
{img("tests/01-icon-sizes.png", "width:100%;margin-top:3mm;border-radius:4mm")}'''))
    # 6 colors brand + neutral
    def sw(c, name, txt="#0C0F16", hexv=None):
        return f'<div class="sw" style="background:{c};color:{txt}">{name}<small>{hexv or c}</small></div>'
    neu = "".join(f'<tr><td>{v[0]}</td><td class="k">--muttazin-{k}</td><td><span style="display:inline-block;width:10mm;height:4mm;border-radius:1mm;background:{v[1]};border:1px solid #ddd"></span> <span class="k">{v[1]}</span></td>'
                  f'<td><span style="display:inline-block;width:10mm;height:4mm;border-radius:1mm;background:{v[2]};border:1px solid #444"></span> <span class="k">{v[2]}</span></td><td style="font-size:8pt;color:#646A7B">{v[3]}</td></tr>'
                  for k, v in NEUTRAL.items())
    out.append(P("الألوان", 6, f'''<h1>ألوان العلامة</h1>
<div class="grid" style="grid-template-columns:repeat(5,1fr);margin:4mm 0 6mm">
{sw("linear-gradient(135deg,#FFD98F,#E59A2F)", "ذهب الرمل · الدخل", hexv="#FFD98F → #E59A2F")}
{sw("linear-gradient(135deg,#6FDCE3,#1C86A8)", "فيروز البحر الأحمر · الصرف", hexv="#6FDCE3 → #1C86A8")}
{sw("#0C0F16", "حبر الليل", "#F3F1EC")}{sw("#FFF8EC", "عاجي · التقاطع")}{sw("#F7F5F0", "ورقي · خلفية فاتحة")}</div>
<p style="font-size:9.5pt">التدرّجان للرمز والأسطح البطولية فقط. للنص بلون العلامة: ذهبي النص <span class="k">#8A5300</span> وفيروزي النص <span class="k">#0A6580</span> (فاتح)، و<span class="k">#FFC864 / #6FDCE3</span> (داكن).</p>
<h2>المحايدات · الوضعان</h2><table><tr><th>الدور</th><th>الرمز</th><th>فاتح</th><th>داكن</th><th>الاستخدام</th></tr>{neu}</table>'''))
    # 7 semantic + chart
    sem = "".join(f'<tr><td><b>{v[0]}</b></td><td><span style="display:inline-block;width:10mm;height:4mm;border-radius:1mm;background:{v[1]}"></span> <span class="k">{v[1]}</span></td>'
                  f'<td><span style="display:inline-block;width:10mm;height:4mm;border-radius:1mm;background:{v[2]}"></span> <span class="k">{v[2]}</span></td><td style="font-size:8pt;color:#646A7B">{v[3]}</td></tr>' for v in SEMANTIC.values())
    ch = "".join(f'<div style="display:flex;flex-direction:column;gap:1.5mm"><div style="height:14mm;border-radius:2mm;background:{l}"></div><div style="height:14mm;border-radius:2mm;background:{d}"></div>'
                 f'<span style="font:600 8.5pt Kufi">{i}. {ar}</span><span class="k" style="text-align:right">{l} · {d}</span></div>' for i, (k, ar, l, d) in enumerate(CHART, 1))
    out.append(P("الألوان", 7, f'''<div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm"><div><h1 style="font-size:20pt">الألوان الدلالية</h1>
<p style="font-size:9.5pt">الدخل والصرف لا يعتمدان على الأحمر والأخضر: الصرف بلون النص مع «−»، والدخل أخضر مزرق مع «+» وسهم. والتجاوز مرجاني هادئ مع «!» ونص.</p>
<table><tr><th>الدور</th><th>فاتح</th><th>داكن</th><th>القاعدة</th></tr>{sem}</table></div>
<div><h1 style="font-size:20pt">ألوان الرسوم البيانية</h1><p style="font-size:9.5pt">8 فئات بترتيب ثابت لا يتغيّر، والفئة التاسعة تُضم إلى «أخرى». تحقق منها مدقّق dataviz في الوضعين لعمى الألوان: أسوأ فرق للأزواج المتجاورة ΔE 11.8 فاتح و10.1 داكن (الحد 8).
الصف العلوي فاتح والسفلي داكن. كل لون يظهر مع اسمه ومبلغه دائماً.</p>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;margin-top:3mm">{ch}</div></div></div>'''))
    # 8 type
    rows = "".join(f'<tr><td class="k">{t["name"]}</td><td style="font:{t["weight"]} {min(t["size"], 28)}px/{min(t["line"], 36)}px Kufi">صرف الشهر 1,250</td><td class="k">{t["size"]}/{t["line"]} · {t["weight"]}</td><td style="font-size:8pt;color:#646A7B">{t["use"]}</td></tr>' for t in TYPE["scale"])
    out.append(P("الخطوط", 8, f'''<div style="display:grid;grid-template-columns:1fr 1.3fr;gap:10mm"><div><h1>الخطوط</h1>
<div class="card" style="margin:3mm 0"><div style="font:700 30pt Kufi">نوتو كوفي</div><div class="k">Noto Kufi Arabic · SIL OFL 1.1</div><p style="font-size:9.5pt">خط الواجهة العربي. أرقامه العربية 0123 والهندية ٠١٢٣ مجدولة افتراضياً، فتصطف المبالغ في الأعمدة.</p></div>
<div class="card"><div style="font:600 28pt Inter;direction:ltr;text-align:right">Inter</div><div class="k">Inter · SIL OFL 1.1 · tnum</div><p style="font-size:9.5pt">الخط اللاتيني المرافق، وخط المبالغ. فعّل <span class="k">font-feature-settings: 'tnum'</span> دائماً.</p></div>
<p style="font-size:9pt;margin-top:3mm">الشعار مرسوم من Readex Pro (عربي) وInter (لاتيني)، وكلاهما برخصة OFL، ثم حُوّل إلى مسارات وعُدّلت نقطة النون.</p></div>
<div><h2>السلّم</h2><table><tr><th>الاسم</th><th>عيّنة</th><th>px</th><th>الاستخدام</th></tr>{rows}</table></div></div>'''))
    # 9 numbers
    out.append(P("الأرقام والعملة", 9, f'{img("currency/amount-examples.png", "width:100%;max-height:178mm;object-fit:contain;object-position:top")}'))
    # 10 icons
    icons = ""
    d = os.path.join(ROOT, "icons-ui")
    for i, f in enumerate(sorted(x for x in os.listdir(d) if x.endswith(".svg"))):
        s = open(os.path.join(d, f), encoding="utf-8").read()
        col = CHART[i % 8][2]
        title = re.search(r"<title>(.*?)</title>", s).group(1)
        s = s.replace('class="accent"', f'class="accent" style="fill:{col}"').replace('width="24" height="24"', 'width="34" height="34"')
        icons += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:2.5mm"><div style="width:20mm;height:20mm;border-radius:5mm;background:{col}1f;display:flex;align-items:center;justify-content:center">{s}</div>'
                  f'<span style="font:500 9pt Kufi">{title}</span></div>')
    out.append(P("أيقونات الواجهة", 10, f'''<h1>أيقونات الفئات</h1><p>شبكة 24 وحدة، وخط 1.75، وأطراف ونهايات مدوّرة، وزوايا بنصف قطر ربع الشكل كبلاطتي الرمز. لكل أيقونة «بلاطة» واحدة مصمتة تأخذ لون الفئة، والباقي بلون النص.</p>
<div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8mm 4mm;margin-top:10mm">{icons}</div>'''))
    # 11 usage rules
    bad = [
        ("transform:scaleX(1.45)", "لا تمطّه"), ("transform:rotate(18deg)", "لا تدوّره"), ("filter:hue-rotate(120deg)", "لا تغيّر ألوانه"),
        ("transform:scaleX(-1)", "لا تعكس البلاطتين"), ("filter:drop-shadow(0 0 4mm #FF00AA)", "لا ظلال ولا توهج"), ("opacity:.35", "لا شفافية"),
    ]
    bads = "".join(f'<div class="card" style="height:34mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2mm"><span class="x">✕</span>'
                   f'<div style="width:18mm;height:18mm;{st}">{S_C}</div><span style="font:500 8.5pt Kufi">{t}</span></div>' for st, t in bad)
    bads += (f'<div class="card" style="height:34mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2mm;background:linear-gradient(90deg,#E59A2F,#2AA3C2)"><span class="x">✕</span>'
             f'<div style="width:18mm;height:18mm">{S_C}</div><span style="font:500 8.5pt Kufi">لا خلفية مزدحمة</span></div>'
             f'<div class="card" style="height:34mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2mm"><span class="x">✕</span>'
             f'<div style="font:700 13pt Inter;display:flex;gap:2mm;align-items:center"><div style="width:10mm;height:10mm">{S_C}</div>Muttazin App</div><span style="font:500 8.5pt Kufi">لا تكتب الاسم بخط آخر</span></div>')
    out.append(P("الاستخدام", 11, f'''<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:10mm"><div><h1>قواعد الاستخدام</h1>
<h2>المساحة الحرة</h2><p>x = نصف ضلع البلاطة الصغرى، من كل جانب، في كل النسخ.</p>
<h2>أصغر حجم</h2><p>الرمز: 16px رقمياً، و6mm طباعةً.<br>الشعار الأفقي: عرض 96px، و25mm طباعةً.<br>الشعار الرأسي: ارتفاع 64px، و18mm.</p>
<h2>الخلفيات</h2><p>الملوّن على الفاتح، والمعكوس (تقاطع عاجي) على الداكن. على الصور والألوان استخدم الأبيض أو الأسود.</p></div>
<div><h2>الاستخدامات الممنوعة</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4mm">{bads}</div></div></div>'''))
    # 12 tone
    tr = "".join(f'<div class="card" style="padding:4.5mm 6mm"><div style="font:600 9pt Kufi;color:#646A7B">{a}</div><div style="font:500 12pt/1.8 Kufi;margin-top:1mm">«{b}»</div></div>' for a, b in TONE)
    rl = "".join(f'<li><b style="color:#0C0F16">{a}:</b> {b}</li>' for a, b in TONE_RULES)
    out.append(P("نبرة الكتابة", 12, f'''<div style="display:grid;grid-template-columns:1fr 1.25fr;gap:10mm"><div><h1>نبرة الكتابة</h1>
<p>«متّزن» يتكلم كصديق يفهم في المال: يطمّن ويوضّح ويقترح، ولا يحاضر.</p><ul style="padding-right:5mm;margin-top:3mm">{rl}</ul></div>
<div style="display:flex;flex-direction:column;gap:3.5mm">{tr}</div></div>'''))
    # 13-14 mockups
    out.append(P("النماذج", 13, f'''<h1>النماذج التطبيقية</h1><div class="grid" style="grid-template-columns:1fr 1fr;gap:4mm;margin-top:3mm">
{img("mockups/03-app-home.png", "width:100%;border-radius:3mm")}{img("mockups/04-savings-goal.png", "width:100%;border-radius:3mm")}
{img("mockups/05-over-budget-alert.png", "width:100%;border-radius:3mm")}{img("mockups/01-home-screen-icon.png", "width:100%;border-radius:3mm")}</div>'''))
    out.append(P("النماذج", 14, f'''<div class="grid" style="grid-template-columns:1fr 1fr;gap:4mm">
{img("mockups/02-splash-screen.png", "width:100%;border-radius:3mm")}{img("mockups/07-app-card.png", "width:100%;border-radius:3mm")}
{img("mockups/06-social-profile.png", "width:100%;border-radius:3mm")}{img("mockups/08-wallpaper.png", "width:100%;border-radius:3mm")}</div>'''))
    # 15 files & licences
    out.append(P("الملفات", 15, '''<h1>الملفات والرخص</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm"><div><table>
<tr><th>المجلد</th><th>المحتوى</th></tr><tr><td class="k">logo/</td><td>أفقي، رأسي، رمز، كلمة × ملوّن، معكوس، أبيض، أسود × SVG + PNG 4096</td></tr>
<tr><td class="k">icon/ios/</td><td>AppIcon.appiconset (1024 + داكن + ملوّن بالنظام) وكل المقاسات القديمة</td></tr>
<tr><td class="k">icon/android/</td><td>mipmap لكل الكثافات، وadaptive، وmonochrome، وVector Drawables</td></tr>
<tr><td class="k">icon/web/</td><td>favicon.ico/svg، و192، و512، وmaskable، وapple-touch-icon، وmanifest</td></tr>
<tr><td class="k">icons-ui/</td><td>12 أيقونة فئات SVG</td></tr><tr><td class="k">currency/</td><td>رمز الريال SVG، ودالة التنسيق JS، وأمثلة</td></tr>
<tr><td class="k">tokens/</td><td>colors.json، وtokens.css، وtypography.json، وchart-palette.json، والخطوط</td></tr>
<tr><td class="k">tests/</td><td>المقاسات، والأقنعة، والأحادي وعمى الألوان، والتباين، والتشابه</td></tr>
<tr><td class="k">mockups/</td><td>8 نماذج وملفات التواصل الجاهزة</td></tr></table></div>
<div><h2>الرخص</h2><p>Noto Kufi Arabic وReadex Pro وInter: SIL Open Font License 1.1 (ملفات الرخصة في tokens/fonts).<br>
رمز الريال السعودي: الشكل الرسمي الصادر عن البنك المركزي السعودي (ساما)، وأُخذ ملف SVG من Wikimedia Commons.<br>
كل الرموز والشعارات مرسومة بالكود في tools-muttazin/، ويُعاد توليدها بأمر واحد.</p>
<h2>قبل الإطلاق</h2><p>بحث رسمي في سجل العلامات التجارية لدى الهيئة السعودية للملكية الفكرية (SAIP)، وتأكيد قواعد موضع رمز الريال من دليل ساما الرسمي.</p></div></div>'''))
    return out


def build():
    html = f'<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{"".join(pages())}</body></html>'
    src = os.path.join(OUT, ".guide.html")
    with open(src, "w", encoding="utf-8") as f:
        f.write(html)
    jf = os.path.join(OUT, ".jobs.json")
    json.dump([{"in": src, "out": os.path.join(OUT, "muttazin-brand-guidelines.pdf"), "w": 1123, "h": 794, "pdf": {"width": "297mm", "height": "210mm"}}], open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    os.remove(jf)
    os.remove(src)
    with open(os.path.join(OUT, "tone-of-voice.md"), "w", encoding="utf-8") as f:
        f.write("# نبرة الكتابة في «متّزن»\n\n«متّزن» يتكلم كصديق يفهم في المال: يطمّن ويوضّح ويقترح، ولا يحاضر.\n\n## القواعد\n"
                + "".join(f"- **{a}:** {b}\n" for a, b in TONE_RULES) + "\n## أمثلة من الواجهة\n"
                + "".join(f"{i}. **{a}:** «{b}»\n" for i, (a, b) in enumerate(TONE, 1)))


if __name__ == "__main__":
    build()
    print("guide done")
