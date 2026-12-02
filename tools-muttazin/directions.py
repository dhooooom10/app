"""Stage 1 · three directions for «صرفي». Writes SVG sources + one presentation sheet (PNG) per
direction and an overview, into sarfi-brand/explorations/.

python3 tools-sarfi/directions.py && node tools-sarfi/render_batch.js sarfi-brand/explorations/.jobs.json
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from geom import fit, text_outline, to_d, transform, union  # noqa: E402
from marks import MARKS  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, "..", "muttazin-brand"))
OUT = os.path.join(ROOT, "explorations")
FONTS = os.path.join(HERE, "fonts-explore")  # exploration fonts (finals are symlinked here)
os.makedirs(OUT, exist_ok=True)

DIRS = {
    "D": dict(
        label="د", name="المعادلة", latin="The Equation",
        primary=("#1E2229", "جرافيت"), accent=("#F5A524", "كهرماني"),
        ground="#F4F2EE", ink="#1E2229", acc_on_primary="#F5A524", on_accent="#1E2229",
        ar_font=("NotoKufiArabic.ttf", 700), la_font=("Inter.ttf", 600),
        idea=("أبسط حساب في المال: الميزانية فوق، والصرف تحتها. «يساوي» صادقة لا تخفي الفرق؛ "
              "شريط الصرف أقصر، والفرق ليس فراغاً بل نقطة: الريالات التي ما زالت لك. "
              "الرمز هو نفسه عنصر الواجهة الأهم: الميزانية مقابل الصرف."),
        tagline="الميزانية − الصرف = راحة بال.",
    ),
    "E": dict(
        label="هـ", name="خريطة الصرف", latin="Spend Map",
        primary=("#2A2F6B", "نيلي حبري"), accent=("#F4A582", "خوخي"),
        ground="#F3F1F6", ink="#1C1F45", acc_on_primary="#F4A582", on_accent="#1C1F45",
        ar_font=("Rubik.ttf", 600), la_font=("Rubik.ttf", 500),
        idea=("مربع واحد هو مال الشهر، مقسوم إلى فئات بأحجامها الحقيقية: السكن أكبر، ثم الطعام، ثم الباقي. "
              "إنها «الخريطة الشجرية» (treemap) التي يرى بها المحاسبون أين يذهب المال، مختصرة في رمز. "
              "الكتلة الخوخية هي الفئة التي تراقبها هذا الشهر."),
        tagline="شوف وين تروح فلوسك.",
    ),
    "F": dict(
        label="و", name="أطوار الشهر", latin="Phases of the Month",
        primary=("#3A2318", "بُنّي التمر"), accent=("#D9A441", "ذهبي الرطب"),
        ground="#F6F0E6", ink="#2A1810", acc_on_primary="#E9C27A", on_accent="#2A1810",
        ar_font=("ReadexPro.ttf", 600), la_font=("ReadexPro.ttf", 500),
        idea=("الحلقة ميزانية الشهر كاملة، وما بداخلها هو المتبقي: يبدأ بدراً يوم الراتب ويتناقص مع الصرف كأطوار القمر. "
              "فكرة محلية قديمة، الشهر القمري، تصبح أداة حساب حديثة. "
              "والهدف واحد: ألا يظلم القمر قبل نهاية الشهر."),
        tagline="خلّ القمر منوّر لآخر الشهر.",
    ),
}


def mark_paths(k, size=700, box=1000, oy=0.0):
    L = MARKS[k]()
    _, (s, dx, dy) = fit(union(L["main"], L["accent"]), box, size, oy=oy)
    return transform(L["main"], s, dx, dy), transform(L["accent"], s, dx, dy)


def svg_mark(k, main_c, acc_c, bg=None, size=700, rx=0):
    m, a = mark_paths(k, size)
    bgr = f'<rect width="1000" height="1000" rx="{rx}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">{bgr}'
            f'<path d="{to_d(m)}" fill="{main_c}"/><path d="{to_d(a)}" fill="{acc_c}"/></svg>')


def wordmarks(d):
    af, aw = d["ar_font"]
    lf, lw = d["la_font"]
    ar, _ = text_outline("صرفي", os.path.join(FONTS, af), 300, aw)
    la, _ = text_outline("Sarfi", os.path.join(FONTS, lf), 300, lw, tracking=-0.01)
    return ar, la


def lockup_svg(k, d, main_c, acc_c, word_c, sub_c, bg=None):
    """Horizontal RTL lockup: [Sarfi | صرفي  ◉] — symbol on the right, Arabic first."""
    m, a = mark_paths(k, 1000)
    sym = union(m, a)
    sb = sym.bounds
    H = 300.0
    s = H / (sb[3] - sb[1])
    ar, la = wordmarks(d)
    ab, lb = ar.bounds, la.bounds
    sa = H * 0.62 / (ab[3] - ab[1])
    sl = H * 0.36 / (lb[3] - lb[1])
    gap, div_gap = 0.26 * H, 0.16 * H
    la_w, ar_w, sym_w = (lb[2] - lb[0]) * sl, (ab[2] - ab[0]) * sa, (sb[2] - sb[0]) * s
    total = la_w + div_gap * 2 + 6 + ar_w + gap + sym_w
    pad = 60
    W = total + 2 * pad
    cy = pad + H / 2
    x = pad
    parts = []
    la_t = transform(la, sl, x - lb[0] * sl, cy - (lb[1] + lb[3]) / 2 * sl)
    parts.append(f'<path d="{to_d(la_t)}" fill="{sub_c}"/>')
    x += la_w + div_gap
    parts.append(f'<rect x="{x:.1f}" y="{cy - H * 0.28:.1f}" width="6" height="{H * 0.56:.1f}" rx="3" fill="{sub_c}" opacity=".45"/>')
    x += 6 + div_gap
    ar_t = transform(ar, sa, x - ab[0] * sa, cy - (ab[1] + ab[3]) / 2 * sa + H * 0.04)
    parts.append(f'<path d="{to_d(ar_t)}" fill="{word_c}"/>')
    x += ar_w + gap
    mt = transform(m, s, x - sb[0] * s, pad - sb[1] * s)
    at = transform(a, s, x - sb[0] * s, pad - sb[1] * s)
    parts.append(f'<path d="{to_d(mt)}" fill="{main_c}"/><path d="{to_d(at)}" fill="{acc_c}"/>')
    bgr = f'<rect width="100%" height="100%" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H + 2 * pad:.0f}">{bgr}{"".join(parts)}</svg>'), W / (H + 2 * pad)


def write(name, text):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write(text)


FONT_CSS = f"""
@font-face{{font-family:Kufi;src:url('file://{FONTS}/NotoKufiArabic.ttf');font-weight:100 900}}
@font-face{{font-family:Inter;src:url('file://{FONTS}/Inter.ttf');font-weight:100 900}}
"""


def sheet(k, d):
    p, a = d["primary"][0], d["accent"][0]
    ground, ink = d["ground"], d["ink"]
    on_p = ground  # mark colour on primary
    acc_on_p = d["acc_on_primary"]
    main_on_light, acc_on_light = p, a
    big = svg_mark(k, on_p, acc_on_p)
    icon = svg_mark(k, on_p, acc_on_p, bg=p, size=600)
    lk_light, ratio = lockup_svg(k, d, main_on_light, acc_on_light, ink, ink)
    lk_dark, _ = lockup_svg(k, d, on_p, acc_on_p, ground, ground)
    write(f"dir{k}_symbol.svg", svg_mark(k, main_on_light, acc_on_light))
    write(f"dir{k}_icon.svg", icon)
    write(f"dir{k}_lockup.svg", lk_light)
    sq = "border-radius:22.37%"
    html = f"""<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
*{{box-sizing:border-box;margin:0}}
body{{width:1600px;height:1000px;background:#151515;font-family:Kufi,Inter;color:{ink};padding:28px;display:grid;
grid-template-columns:560px 1fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:16px}}
.p{{border-radius:18px;overflow:hidden;position:relative}}
.lbl{{position:absolute;top:18px;right:22px;font:500 13px Kufi;letter-spacing:0;opacity:.7}}
.num{{position:absolute;bottom:16px;left:20px;font:500 12px Inter;opacity:.5}}
.hero{{grid-row:1/4;background:{p};display:flex;align-items:center;justify-content:center;color:{ground}}}
.hero svg{{width:420px;height:420px}}
.hero .t{{position:absolute;bottom:34px;right:36px;left:36px;display:flex;justify-content:space-between;align-items:flex-end}}
.hero h1{{font:700 44px Kufi;line-height:1.2}} .hero .en{{font:500 16px Inter;opacity:.7;direction:ltr}}
.light{{background:{ground};display:flex;align-items:center;justify-content:center}}
.dark{{background:#111;display:flex;align-items:center;justify-content:center}}
.lk svg{{width:420px;height:auto;display:block}}
.icons{{background:#E9E6E1;display:flex;align-items:flex-end;justify-content:center;gap:34px;padding-bottom:44px}}
.ic{{display:flex;flex-direction:column;align-items:center;gap:10px;font:500 11px Inter;color:#555}}
.ic div{{{sq};overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.15)}} .ic svg{{display:block;width:100%;height:100%}}
.sw{{display:grid;grid-template-columns:1fr 1fr;gap:0}}
.sw div{{padding:22px;display:flex;flex-direction:column;justify-content:flex-end;font:600 15px Kufi}}
.sw small{{font:500 13px Inter;opacity:.8;direction:ltr;text-align:right}}
.idea{{background:{ground};padding:54px 30px 26px;font:400 15.5px/1.95 Kufi;color:{ink}}}
.idea b{{display:block;font:700 26px Kufi;margin-bottom:10px;color:{p}}}
.ui{{background:{ground};display:flex;align-items:center;justify-content:center}}
.card{{width:330px;background:#fff;border-radius:20px;padding:18px 20px;box-shadow:0 8px 30px rgba(0,0,0,.08)}}
.row{{display:flex;justify-content:space-between;align-items:center}}
.bal{{font:700 34px Inter;direction:ltr;font-feature-settings:'tnum';color:{ink};margin:6px 0 10px}}
.bar{{height:10px;border-radius:5px;background:#E8E4DD;overflow:hidden}} .bar i{{display:block;height:100%;width:62%;background:{p}}}
.tg{{font:700 34px Kufi;color:{ground}}}
</style></head><body>
<div class="p hero"><span class="lbl" style="color:{ground}">الاتجاه {d['label']}</span>{big}
 <div class="t"><h1>{d['name']}</h1><span class="en">Direction {k} · {d['latin']}</span></div></div>
<div class="p light lk"><span class="lbl">الشعار الأفقي</span>{lk_light}</div>
<div class="p dark lk"><span class="lbl" style="color:#bbb">على الداكن</span>{lk_dark}</div>
<div class="p icons"><span class="lbl">أيقونة التطبيق</span>
 <div class="ic"><div style="width:180px;height:180px">{icon}</div>180</div>
 <div class="ic"><div style="width:60px;height:60px">{icon}</div>60</div>
 <div class="ic"><div style="width:29px;height:29px">{icon}</div>29</div></div>
<div class="p sw"><div style="background:{p};color:{ground}">{d['primary'][1]}<small>{p}</small></div>
 <div style="background:{a};color:{d['on_accent']}">{d['accent'][1]}<small>{a}</small></div></div>
<div class="p idea" style="grid-row:3;grid-column:3"><span class="lbl">الفكرة</span><b>{d['tagline']}</b>{d['idea']}</div>
<div class="p ui" style="grid-row:3;grid-column:2"><span class="lbl">داخل الواجهة · مثال</span>
 <div class="card"><div class="row"><span style="font:600 14px Kufi">صرف نوفمبر</span><span style="width:26px;height:26px;display:block">{svg_mark(k, p, a)}</span></div>
 <div class="bal">4,960.50 <span style="font:500 14px Kufi;color:#777">ر.س</span></div>
 <div class="bar"><i></i></div><div class="row" style="margin-top:8px;font:500 12px Kufi;color:#666"><span>62% من الميزانية</span><span style="direction:ltr">8,000</span></div></div></div>
</body></html>"""
    write(f"dir{k}_sheet.html", html)


def overview():
    cols = []
    for k, d in DIRS.items():
        p, a, g = d["primary"][0], d["accent"][0], d["ground"]
        acc_on_p = d["acc_on_primary"]
        lk, _ = lockup_svg(k, d, p, a, d["ink"], d["ink"])
        cols.append(f"""<div class="c"><div class="top" style="background:{p}">{svg_mark(k, g, acc_on_p)}</div>
<div class="bot" style="background:{g}">{lk}<h2 style="color:{p}">{d['label']} · {d['name']}</h2>
<p>{d['tagline']}</p><div class="sw"><i style="background:{p}"></i><i style="background:{a}"></i><i style="background:{g};outline:1px solid #ccc"></i></div></div></div>""")
    html = f"""<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
*{{margin:0;box-sizing:border-box}} body{{width:1800px;height:1000px;background:#151515;padding:28px;display:flex;gap:18px;font-family:Kufi}}
.c{{flex:1;border-radius:18px;overflow:hidden;display:flex;flex-direction:column}}
.top{{height:520px;display:flex;align-items:center;justify-content:center}} .top svg{{width:360px;height:360px}}
.bot{{flex:1;padding:30px 34px;display:flex;flex-direction:column;gap:12px}} .bot svg{{width:330px;height:auto}}
h2{{font:700 26px Kufi}} p{{font:500 17px Kufi;color:#444}} .sw{{display:flex;gap:8px}} .sw i{{width:36px;height:36px;border-radius:50%}}
</style></head><body>{''.join(cols)}</body></html>"""
    write("overview2.html", html)


if __name__ == "__main__":
    jobs = []
    for k, d in DIRS.items():
        sheet(k, d)
        jobs.append({"in": os.path.join(OUT, f"dir{k}_sheet.html"), "out": os.path.join(OUT, f"dir{k}_sheet.png"), "w": 1600, "h": 1000, "scale": 2})
    overview()
    jobs.append({"in": os.path.join(OUT, "overview2.html"), "out": os.path.join(OUT, "overview2.png"), "w": 1800, "h": 1000, "scale": 2})
    with open(os.path.join(OUT, ".jobs.json"), "w") as f:
        json.dump(jobs, f)
    print(len(jobs), "jobs")
