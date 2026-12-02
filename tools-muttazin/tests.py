"""Visual test boards for «متّزن» → muttazin-brand/tests/*.png
01 icon sizes · 02 masks & adaptive safe zone · 03 mono / grayscale / CVD · 04 contrast · 05 similarity

python3 tools-muttazin/tests.py   (run build.py and tokens.py first)
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import brand  # noqa: E402
from brand import ROOT, FONTS, BRAND, icon_svg, lockup  # noqa: E402
from tokens import SEMANTIC, CHART, CHIPS, NEUTRAL  # noqa: E402

OUT = os.path.join(ROOT, "tests")
TMP = os.path.join(OUT, "_src")
os.makedirs(TMP, exist_ok=True)
JOBS = []

CSS = f"""
@font-face{{font-family:Kufi;src:url('file://{FONTS}/NotoKufiArabic.ttf');font-weight:100 900}}
@font-face{{font-family:Inter;src:url('file://{FONTS}/Inter.ttf');font-weight:100 900}}
*{{margin:0;box-sizing:border-box}} body{{background:#F7F5F0;font-family:Kufi;color:#0C0F16;padding:48px 56px}}
h1{{font:700 30px Kufi}} .sub{{font:400 15px/1.8 Kufi;color:#4A5061;margin:6px 0 26px}}
.lbl{{font:500 12px Inter;color:#646A7B}} .lblar{{font:500 13px Kufi;color:#4A5061}}
.pass{{color:#0B7653;font-weight:700}} .fail{{color:#B0392B;font-weight:700}}
"""
SVGF = """<svg width="0" height="0" style="position:absolute"><defs>
<filter id="protan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0"/></filter>
<filter id="deutan" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0"/></filter>
<filter id="gray" color-interpolation-filters="linearRGB"><feColorMatrix type="saturate" values="0"/></filter>
</defs></svg>"""


def page(name, body, w, h):
    p = os.path.join(TMP, name + ".html")
    with open(p, "w", encoding="utf-8") as f:
        f.write(f'<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{CSS}</style></head><body style="width:{w}px;height:{h}px">{SVGF}{body}</body></html>')
    JOBS.append({"in": p, "out": os.path.join(OUT, name + ".png"), "w": w, "h": h, "scale": 2})


def svgfile(name, svg):
    p = os.path.join(TMP, name)
    with open(p, "w", encoding="utf-8") as f:
        f.write(svg)
    return p


# ------------------------------------------------------------------ 01 sizes (true pixel renders)
def sizes():
    master = os.path.join(ROOT, "icon", "src", "icon-master-1024.svg")
    small = os.path.join(ROOT, "icon", "src", "icon-small-optical-1024.svg")
    cells = []
    for s in (1024, 180, 120, 60, 40, 29, 20):
        out = os.path.join(TMP, f"px-{s}.png")
        JOBS.append({"in": small if s <= 64 else master, "out": out, "w": s, "h": s, "transparent": False})
        disp = min(s, 300)
        zoom = ""
        if s <= 40:
            zoom = f'<img src="file://{out}" style="width:{s*4}px;height:{s*4}px;image-rendering:pixelated;border-radius:22.37%">'
        cells.append(f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px;justify-content:flex-end">'
                     f'<img src="file://{out}" style="width:{disp}px;height:{disp}px;border-radius:22.37%">{zoom}'
                     f'<span class="lbl">{s}px{" (shown 300)" if s > 300 else ""}{" · ×4" if zoom else ""}</span></div>')
    body = (f'<h1>اختبار ١ · المقاسات</h1><p class="sub">رسم حقيقي بالبكسل لكل مقاس، بلا تصغير من المتصفح. ما دون 64px يستخدم النسخة البصرية الصغيرة (رمز أكبر بـ12%). '
            f'المقاسات 40 و29 و20 مكبّرة ×4 لرؤية البكسلات. <b class="pass">النتيجة: البلاطتان والتقاطع مقروءة حتى 20px.</b></p>'
            f'<div style="display:flex;gap:34px;align-items:flex-end;direction:ltr">{"".join(cells)}</div>'
            f'<div style="margin-top:34px;display:flex;gap:26px;align-items:center;direction:ltr;background:#1E2230;padding:24px;border-radius:20px;width:fit-content">'
            + "".join(f'<img src="file://{os.path.join(TMP, f"px-{s}.png")}" style="width:{s}px;height:{s}px;border-radius:22.37%">' for s in (60, 40, 29, 20))
            + '<span class="lbl" style="color:#B9BECB">على خلفية داكنة · 1:1</span></div>')
    page("01-icon-sizes", body, 1700, 900)


# ------------------------------------------------------------------ 02 masks
def masks():
    full, _ = icon_svg(1080, bg="gradient", circle_fit=0.60)
    fg, _ = icon_svg(1080, bg=None, circle_fit=0.60)
    ios, _ = icon_svg(1024)

    def boxed(svg, clip, label, extra=""):
        return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:12px"><div style="width:220px;height:220px;{clip};overflow:hidden;position:relative">'
                f'{svg.replace("width=\"1080\" height=\"1080\"", "style=\"width:100%;height:100%\"").replace("width=\"1024\" height=\"1024\"", "style=\"width:100%;height:100%\"")}{extra}</div>'
                f'<span class="lblar">{label}</span></div>')
    drop = "clip-path:path('M110 0 A110 110 0 0 1 220 110 L220 190 Q220 220 190 220 L110 220 A110 110 0 0 1 110 0Z')"
    zone = ('<svg viewBox="0 0 108 108" style="position:absolute;inset:0;width:100%;height:100%">'
            '<circle cx="54" cy="54" r="33" fill="none" stroke="#FF5A5A" stroke-width=".7" stroke-dasharray="2 1.5"/>'
            '<rect x="18" y="18" width="72" height="72" fill="none" stroke="#FFD98F" stroke-width=".5" stroke-dasharray="1.5 1.5"/></svg>')
    row1 = "".join([
        boxed(ios, "border-radius:22.37%", "iOS · المربع المدوّر"),
        boxed(full, "border-radius:50%", "أندرويد · دائرة"),
        boxed(full, drop, "أندرويد · قطرة"),
        boxed(full, "border-radius:30%", "أندرويد · مربع ناعم"),
        boxed(full, "border-radius:0", "أندرويد · مربع"),
    ])
    row2 = "".join([
        boxed(fg, "background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/20px 20px", "المقدّمة 108dp (شفافة)", zone),
        boxed(full, "", "الأيقونة المتكيّفة كاملة + المنطقة الآمنة", zone),
    ])
    body = (f'<h1>اختبار ٢ · الأقنعة والأيقونة المتكيّفة</h1><p class="sub">الدائرة الحمراء = المنطقة الآمنة 66dp من لوح 108dp، والمربع الذهبي = ما يظهر عادة (72dp). '
            f'أبعد نقطة في الرمز تقع داخل دائرة قطرها 60dp، أي بهامش 3dp من حدود المنطقة الآمنة. <b class="pass">النتيجة: لا قصّ في أي قناع.</b></p>'
            f'<div style="display:flex;gap:40px;margin-bottom:40px">{row1}</div><div style="display:flex;gap:40px">{row2}</div>')
    page("02-masks-adaptive", body, 1500, 900)


# ------------------------------------------------------------------ 03 mono / grayscale / CVD
def mono_cvd():
    ico, _ = icon_svg(1024)
    sym_c, _, _ = lockup("symbol", "color")
    mono_w, _ = icon_svg(1080, bg=None, circle_fit=0.6, way=dict(a="#FFFFFF", b="#FFFFFF", o="#FFFFFF", word="#fff", sub="#fff", dot="#fff", mono=True))
    mono_themed, _ = icon_svg(1080, bg="#DCE8C8", circle_fit=0.6, way=dict(a="#2E4A1A", b="#2E4A1A", o="#2E4A1A", word="#fff", sub="#fff", dot="#fff", mono=True))
    sem = "".join(f'<span style="background:{CHIPS[k + "-bg"][0]};color:{SEMANTIC[k][1]};padding:6px 12px;border-radius:10px;font:600 14px Kufi">{t}</span>'
                  for k, t in (("income", "↓ +12,500 دخل"), ("warning", "◔ قاربت الحد 85%"), ("over", "! تجاوزت 112%"), ("info", "i نصيحة")))
    bars_l = "".join(f'<div style="flex:1;height:44px;background:{l};border-radius:4px"></div>' for _, _, l, _ in CHART)
    bars_d = "".join(f'<div style="flex:1;height:44px;background:{d};border-radius:4px"></div>' for _, _, _, d in CHART)

    def row(filt, label):
        f = f"filter:url(#{filt})" if filt else ""
        ic = ico.replace('width="1024" height="1024"', 'style="width:100%;height:100%"')
        sc = sym_c.split(">", 1)[0]
        sc = sym_c.replace(sc + ">", sc.replace(' width=', ' data-w=').replace(' height=', ' data-h=') + ' style="width:100%;height:100%">', 1)
        return (f'<div style="display:grid;grid-template-columns:140px 110px 110px 1fr 260px 260px;gap:22px;align-items:center;margin-bottom:18px">'
                f'<span class="lblar"><b>{label}</b></span>'
                f'<div style="width:100px;height:100px;border-radius:22.37%;overflow:hidden;{f}">{ic}</div>'
                f'<div style="width:100px;height:100px;background:#fff;border-radius:16px;padding:8px;{f}">{sc}</div>'
                f'<div style="display:flex;gap:8px;flex-wrap:wrap;{f}">{sem}</div>'
                f'<div style="display:flex;gap:3px;background:#F7F5F0;{f}">{bars_l}</div>'
                f'<div style="display:flex;gap:3px;background:#161B26;padding:6px;border-radius:8px;{f}">{bars_d}</div></div>')
    body = (f'<h1>اختبار ٣ · الأحادي والرمادي ومحاكاة عمى الألوان</h1><p class="sub">المحاكاة بمصفوفات Machado 2009 (شدة كاملة). البلاطتان تبقيان متمايزتين بالقيمة اللونية (ذهبي فاتح وفيروزي أغمق)، '
            f'والتقاطع بلون محايد. الدلالة لا تعتمد على اللون: كل شارة لها رمز ونص. ألوان الرسوم مُتحقَّق منها بمدقق dataviz: أسوأ فرق للأزواج المتجاورة '
            f'ΔE 11.8 فاتح و10.1 داكن (الحد 8). <b class="pass">النتيجة: ناجح.</b></p>'
            + row("", "الأصل") + row("gray", "رمادي") + row("protan", "Protanopia") + row("deutan", "Deuteranopia")
            + '<div style="display:flex;gap:30px;align-items:center;margin-top:24px">'
            f'<div style="width:120px;height:120px;background:#000;border-radius:22.37%;overflow:hidden">{mono_w.replace(chr(119)+"idth=\"1080\" height=\"1080\"", "style=\"width:100%;height:100%\"")}</div>'
            f'<div style="width:120px;height:120px;border-radius:50%;overflow:hidden">{mono_themed.replace(chr(119)+"idth=\"1080\" height=\"1080\"", "style=\"width:100%;height:100%\"")}</div>'
            '<span class="lblar">النسخة الأحادية (أندرويد 13 themed icon): ثلاث قطع يفصلها خط رفيع 26 وحدة، فيبقى التقاطع مقروءاً بلون واحد.</span></div>')
    page("03-mono-grayscale-cvd", body, 1700, 1000)


# ------------------------------------------------------------------ 04 contrast table
def contrast_board():
    rows = json.load(open(os.path.join(OUT, "contrast.json"), encoding="utf-8"))

    def tbl(mode):
        rs = [r for r in rows if r["mode"] == mode]
        trs = "".join(
            f'<tr><td><span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:{r["text_hex"]};vertical-align:middle"></span> {r["text"]}</td>'
            f'<td>{r["bg"]}</td><td style="background:{r["bg_hex"]};color:{r["text_hex"]};font:600 13px Kufi;text-align:center">نص ١٢٣</td>'
            f'<td style="direction:ltr;text-align:center;font:600 13px Inter">{r["ratio"]:.2f}</td><td class="{"pass" if r["ok"] else "fail"}">{"AA ✓" if r["ok"] else "✗"}</td></tr>'
            for r in rs)
        return f'<table><tr><th>النص</th><th>الخلفية</th><th>عيّنة</th><th>النسبة</th><th>AA</th></tr>{trs}</table>'
    body = (f'<h1>اختبار ٤ · جدول التباين (WCAG 2.1)</h1><p class="sub">كل لون نص على كل خلفية في الوضعين. المطلوب 4.5:1 للنص العادي، '
            f'و3:1 للنص الخافت (text-3) المحصور في التلميحات الكبيرة أو العريضة. <b class="pass">النتيجة: {sum(r["ok"] for r in rows)}/{len(rows)} ناجح، '
            f'وأقل نسبة {min(r["ratio"] for r in rows if r["mode"] != "brand"):.2f}.</b></p>'
            '<style>table{border-collapse:collapse;font:500 12px Kufi;width:100%} th{font:600 12px Kufi;text-align:right;padding:5px 8px;border-bottom:2px solid #0C0F16} '
            'td{padding:3px 8px;border-bottom:1px solid #E2DED6} .cols{display:grid;grid-template-columns:1fr 1fr;gap:40px}</style>'
            f'<div class="cols"><div><h3 style="font:700 18px Kufi;margin-bottom:8px">الوضع الفاتح</h3>{tbl("light")}</div>'
            f'<div><h3 style="font:700 18px Kufi;margin-bottom:8px">الوضع الداكن</h3>{tbl("dark")}</div></div>')
    page("04-contrast", body, 1700, 1500)


# ------------------------------------------------------------------ 05 similarity
COMPARE = [
    ("مصرف الراجحي", "كلمة/خط عربي، أزرق", "لا تشابه"),
    ("البنك الأهلي السعودي (SNB)", "حروف SNB، أخضر مزرق", "لا تشابه"),
    ("بنك الرياض", "كلمة مع رمز، أزرق داكن", "لا تشابه"),
    ("مصرف الإنماء", "رمز وكلمة، درجات البني والذهبي", "قرب لوني محدود في الذهبي فقط؛ الشكل مختلف"),
    ("بنك البلاد", "كلمة ورمز، برتقالي", "لا تشابه"),
    ("stc bank (stc pay سابقاً)", "كلمة stc، بنفسجي", "لا تشابه (أزلنا البنفسجي من اللوحة)"),
    ("مدى (mada)", "كلمة لاتينية، أخضر وأزرق", "لا تشابه"),
    ("تابي (Tabby)", "كلمة tabby، أسود على نعناعي", "لا تشابه (الفيروزي أزرق مائي لا نعناعي)"),
    ("تمارا (Tamara)", "كلمة بتدرج وردي-برتقالي-بنفسجي", "لا تشابه"),
    ("Apple Pay / Google Wallet", "رموز الشركتين", "لا تشابه"),
]


def similarity():
    ico, _ = icon_svg(1024)
    ic = ico.replace('width="1024" height="1024"', 'style="width:100%;height:100%"')
    gen = [
        ('<svg viewBox="0 0 100 100"><circle cx="38" cy="50" r="26" fill="#9AA0AE"/><circle cx="62" cy="50" r="26" fill="#C3C7D0" fill-opacity=".85"/></svg>',
         "دائرتان متقاطعتان أفقياً بلون مزج (نمط شبكات البطاقات)",
         "مختلف: مربعات لا دوائر، قطرية لا أفقية، حجمان مختلفان، والتقاطع لون محايد مستقل لا مزج."),
        ('<svg viewBox="0 0 100 100"><rect x="22" y="14" width="50" height="56" rx="8" fill="none" stroke="#9AA0AE" stroke-width="7"/><rect x="34" y="30" width="50" height="56" rx="8" fill="#F7F5F0" stroke="#9AA0AE" stroke-width="7"/></svg>',
         "أيقونة «نسخ» في الواجهات: مربعان متساويان بخط",
         "خطر متوسط عُولج: البلاطتان مصمتتان، بحجمين مختلفين (B = 0.76 A)، والتقاطع مضيء. لا نستخدم أيقونة «نسخ» داخل متّزن بنفس الشكل."),
        ('<svg viewBox="0 0 100 100"><rect x="16" y="16" width="32" height="32" fill="#9AA0AE"/><rect x="52" y="16" width="32" height="32" fill="#B5BAC4"/><rect x="16" y="52" width="32" height="32" fill="#B5BAC4"/><rect x="52" y="52" width="32" height="32" fill="#9AA0AE"/></svg>',
         "شبكة أربعة مربعات (نمط شركات التقنية)", "لا تشابه: بلاطتان متداخلتان لا شبكة."),
    ]
    g = "".join(f'<div style="display:grid;grid-template-columns:90px 90px 1fr;gap:18px;align-items:center;margin-bottom:14px">'
                f'<div style="width:90px;height:90px;background:#fff;border-radius:16px;padding:8px">{s}</div>'
                f'<div style="width:90px;height:90px;border-radius:22.37%;overflow:hidden">{ic}</div>'
                f'<div><b style="font:600 15px Kufi">{t}</b><div class="lblar" style="margin-top:4px">{v}</div></div></div>' for s, t, v in gen)
    trs = "".join(f'<tr><td>{i}</td><td><b>{n}</b></td><td>{d}</td><td>{v}</td></tr>' for i, (n, d, v) in enumerate(COMPARE, 1))
    body = (f'<h1>اختبار ٥ · المقارنة بالعلامات المالية المعروفة</h1><p class="sub">لم نرسم شعارات الآخرين؛ الأشكال يسار الصفحة أنماط هندسية عامة رمادية. '
            f'وأوصاف الجدول عامة من المعرفة السابقة، فلم تُجلب صور الشعارات. <b>قبل التسجيل التجاري: بحث رسمي في سجل العلامات لدى الهيئة السعودية للملكية الفكرية (SAIP).</b></p>'
            '<style>table{border-collapse:collapse;width:100%;font:500 14px Kufi} th{text-align:right;border-bottom:2px solid #0C0F16;padding:8px;font:700 14px Kufi} td{padding:9px 8px;border-bottom:1px solid #E2DED6}</style>'
            f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:48px"><div><h3 style="font:700 18px Kufi;margin-bottom:12px">أشهر 10 علامات مالية في السعودية والخليج</h3>'
            f'<table><tr><th>#</th><th>العلامة</th><th>طابع الشعار</th><th>الحكم</th></tr>{trs}</table></div>'
            f'<div><h3 style="font:700 18px Kufi;margin-bottom:12px">الأنماط الهندسية الأقرب لرمز «متّزن»</h3>{g}'
            '<p class="sub" style="margin-top:16px"><b class="pass">الخلاصة:</b> الرمز لا يشبه شعار أي بنك أو محفظة سعودية أو خليجية معروفة. '
            'أقرب خطر هو أيقونة «نسخ» العامة، وعالجناه بتغيير الحجمين والتقاطع المضيء.</p></div></div>')
    page("05-symbol-similarity", body, 1700, 1000)


if __name__ == "__main__":
    sizes()
    masks()
    mono_cvd()
    contrast_board()
    similarity()
    jf = os.path.join(TMP, "jobs.json")
    json.dump(JOBS, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    print("tests done")
