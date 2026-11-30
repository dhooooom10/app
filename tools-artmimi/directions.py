"""Three creative directions for ARTmimi: marks, wordmarks, patterns and quick mockups.
Writes SVGs to artmimi-brand/explorations/ and an HTML board per direction, then renders PNGs.
"""
import os, json, subprocess
import am

OUT = os.path.join(am.ROOT, "explorations")

# ───────────────────────── symbols (100×100 grid) ─────────────────────────
def sym_A(c, sw=9):
    """«ميم» — one continuous line writing two mim loops: Arabic «مم», Latin rhythm «mi mi»."""
    # right-to-left like the hand writes it: start → loop → loop → final-mim tail dropping on the left
    loop = lambda x: f"H{x} A11 11 0 0 0 {x} 34 A11 11 0 0 0 {x} 56"
    d = f"M88 56 {loop(66)} {loop(38)} H26 C19 56 16 60 16 67 V84"
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'

def sym_B(c, dot=None):
    """«أقواس» — two arches (m) and one dot (i): «mi». An arcade, a gallery, a door."""
    dot = dot or c
    arch = lambda x: f"M{x} 86 V54 A14 14 0 0 1 {x+28} 54 V86 Z"
    return (f'<path d="{arch(10)} {arch(44)}" fill="{c}"/>'
            f'<circle cx="84" cy="30" r="8" fill="{dot}"/>')

def sym_C(bg, fg, r=6):
    """«لصاقة» — a gallery label: a square holding an italic serif «mi»."""
    d, adv, bb = am.text("mi", "InstrumentSerif-400i", 64)
    w = bb[2] - bb[0]; h = bb[3] - bb[1]
    tx = 50 - (bb[0] + w / 2); ty = 50 - (bb[1] + h / 2) + 2
    return (f'<rect x="6" y="6" width="88" height="88" rx="{r}" fill="{bg}"/>'
            f'<path d="{d}" fill="{fg}" transform="translate({tx:.2f} {ty:.2f})"/>')

# ───────────────────────── wordmarks ─────────────────────────
def wordmark(parts, rtl=False, gap=0.0, size=100):
    """parts: [(text, font, color, tracking)] in reading order. Returns (svg_body, bbox)."""
    x = 0.0; bodies = []; bbs = []
    seq = list(reversed(parts)) if rtl else parts
    for i, (t, f, col, tr) in enumerate(seq):
        d, adv, bb = am.text(t, f, size, x0=x, tracking=tr)
        bodies.append(f'<path d="{d}" fill="{col}"/>'); bbs.append(bb)
        x = bb[2] + gap * size if i < len(seq) - 1 else x
        if gap == 0: x = x  # touching handled via bbox
    return "".join(bodies), am.union(*bbs)

def wm_svg(body, bb, pad=0.06, color_bg=None):
    w = bb[2] - bb[0]; h = bb[3] - bb[1]; p = h * pad * 4
    return am.svg(body, (bb[0] - p, bb[1] - p, w + 2 * p, h + 2 * p), bg=color_bg)

D = {
 "A": dict(
    key="A", name_ar="ميم", name_en="Mim", tag_ar="خطّ واحد، يكتب «مم».", tag_en="One line, two loops.",
    idea=("الاسم يخفي جسراً بين اللغتين: «mi» هو صوت حرف الميم العربي. الرمز خطّ واحد متصل يكتب «مم» بالعربية "
          "كما تكتبها اليد، وفي الوقت نفسه هو الإيقاع المكرر «mi mi». خطّ واحد بسماكة واحدة لا ينقطع: "
          "هكذا نصنع التطبيقات، بهدوء واستمرار. الفلسفة: الحِرفة تظهر في الخط الواحد المتقن، لا في الزخرفة."),
    primary="#0F3B3A", accent="#EE9E7C", light="#EEF2EC", ink="#0B1F1E", mid="#5E7D78",
    p_names=("حبر البحر", "مشمش ميمي"), font="Readex Pro (لاتيني وعربي من عائلة واحدة)",
    wm=lambda c, a: wordmark([("ART", "ReadexPro-600", c, 0.04), ("mimi", "ReadexPro-300", a, 0.0)], gap=0.02),
    wm_ar=lambda c, a: wordmark([("آرت", "ReadexPro-600", c, 0), ("ميمي", "ReadexPro-300", a, 0)], rtl=True, gap=0.26),
    sym=lambda c, bg=None: sym_A(c), css_font="'ReadexPro'",
 ),
 "B": dict(
    key="B", name_ar="أقواس", name_en="Arcade", tag_ar="لكل تطبيق باب.", tag_en="Every app, a doorway.",
    idea=("حرف m قوسان، وحرف i نقطة. الرمز «mi» مبني بالفرجار والمسطرة: قوسان ونقطة. والقوس في ذاكرتنا "
          "باب ورواق ومحراب وقاعة عرض. كل تطبيق من ARTmimi باب إلى عالم: ذِكر، ولعبة، ومال، وحياة. "
          "الفلسفة: هندسة هادئة، نظام صارم يحمل دفئاً، والنقش يولد من الرمز نفسه."),
    primary="#1D2142", accent="#E0A43A", light="#ECE9E2", ink="#12142A", mid="#6B6F8F",
    p_names=("ليل نيلي", "زعفران"), font="Alexandria (هندسي، لاتيني وعربي)",
    wm=lambda c, a: wordmark([("ART", "Alexandria-700", c, 0.02), ("mimi", "Alexandria-400", c, 0.0)], gap=0.02),
    wm_ar=lambda c, a: wordmark([("آرت", "Alexandria-700", c, 0), ("ميمي", "Alexandria-400", c, 0)], rtl=True, gap=0.26),
    sym=lambda c, a=None: sym_B(c, a), css_font="'Alexandria'",
 ),
 "C": dict(
    key="C", name_ar="لصاقة المعرض", name_en="Gallery Label", tag_ar="صُنع بعين فنان.", tag_en="Made with an artist's eye.",
    idea=("تباين الاسم هو الفكرة كلها: ART بخط جروتسك ثقيل مضغوط، صارم كالهندسة، وmimi بخط سيريف مائل رقيق "
          "كتوقيع فنان. وبالعربية «آرت» كوفي ثقيل و«ميمي» نسخ رشيق. الرمز لصاقة معرض مربعة تحمل «mi»، "
          "تُلصق على كل تطبيق كما تُلصق بطاقة الفنان بجانب اللوحة. الفلسفة: التطبيق عمل فني موقّع."),
    primary="#161616", accent="#2E43E0", light="#F5F5F2", ink="#161616", mid="#76767A",
    p_names=("جرافيت", "لازوردي"), font="Inter Tight + Instrument Serif / Noto Kufi + Noto Naskh Arabic",
    wm=lambda c, a: wordmark([("ART", "InterTight-800", c, -0.02), ("mimi", "InstrumentSerif-400i", c, 0.0)], gap=0.03),
    wm_ar=lambda c, a: wordmark([("آرت", "NotoKufiArabic-800", c, 0), ("ميمي", "NotoNaskhArabic-500", c, 0)], rtl=True, gap=0.26),
    sym=lambda c, a=None: sym_C(a or "#2E43E0", c), css_font="'InterTight'",
 ),
}

def sym_svg(k, fg, bg=None, accent=None, size=None):
    d = D[k]
    body = d["sym"](fg, accent) if k != "A" else d["sym"](fg)
    return am.svg(body, (0, 0, 100, 100), w=size, h=size, bg=bg)

def tile_svg(k, size=None, radius=22):
    """App-icon style tile of the symbol."""
    d = D[k]
    if k == "A": body = f'<rect width="100" height="100" rx="{radius}" fill="{d["primary"]}"/>' + f'<g transform="translate(12.9 7.9) scale(.72)">{sym_A(d["accent"], 10)}</g>'
    elif k == "B": body = f'<rect width="100" height="100" rx="{radius}" fill="{d["primary"]}"/>' + f'<g transform="translate(17 14) scale(.68)">{sym_B(d["light"], d["accent"])}</g>'
    else: body = f'<rect width="100" height="100" rx="{radius}" fill="{d["accent"]}"/>' + f'<g transform="translate(-10 -10) scale(1.2)">{sym_C("none", "#FFFFFF")}</g>'
    return am.svg(body, (0, 0, 100, 100), w=size, h=size)

# ───────────────────────── patterns (tile 100×100) ─────────────────────────
def pattern_svg(k, fg, bg, w=600, h=600, scale=60):
    if k == "A":
        tile = f'<g transform="translate(0 -12)">{sym_A(fg, 7)}</g><g transform="translate(50 38)">{sym_A(fg, 7)}</g><g transform="translate(-50 38)">{sym_A(fg, 7)}</g>'
    elif k == "B":
        tile = f'<g>{sym_B(fg, fg)}</g>'
    else:
        tile = f'<g transform="translate(18 18) scale(.64)">{sym_C("none", fg)}</g><rect x="4" y="4" width="92" height="92" fill="none" stroke="{fg}" stroke-width="1" opacity=".35"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<defs><pattern id="p{k}" width="{scale}" height="{scale}" patternUnits="userSpaceOnUse">'
            f'<g transform="scale({scale/100})">{tile}</g></pattern></defs>'
            f'<rect width="{w}" height="{h}" fill="{bg}"/><rect width="{w}" height="{h}" fill="url(#p{k})"/></svg>')

# ───────────────────────── board HTML ─────────────────────────
FONT_CSS = "".join(
    f"@font-face{{font-family:'{fam}';src:url('file://{am.F(f)}');font-weight:{wt};font-style:{st}}}"
    for fam, f, wt, st in [
        ("ReadexPro", "ReadexPro-300", 300, "normal"), ("ReadexPro", "ReadexPro-400", 400, "normal"),
        ("ReadexPro", "ReadexPro-600", 600, "normal"), ("Alexandria", "Alexandria-400", 400, "normal"),
        ("Alexandria", "Alexandria-700", 700, "normal"), ("InterTight", "InterTight-400", 400, "normal"),
        ("InterTight", "InterTight-800", 800, "normal"), ("Instrument", "InstrumentSerif-400i", 400, "italic"),
        ("Plex", "IBMPlexSansArabic-400", 400, "normal"), ("Plex", "IBMPlexSansArabic-600", 600, "normal"),
        ("Naskh", "NotoNaskhArabic-500", 500, "normal"), ("Kufi", "NotoKufiArabic-800", 800, "normal")])

def inline(svgtxt, w, h):
    return svgtxt.replace("<svg ", f'<svg width="{w}" height="{h}" ', 1) if ' width="' not in svgtxt.split(">")[0] else svgtxt

def app_icons(d):
    """Three sibling apps wearing the studio signature (Quran / game / finance)."""
    p, a, l = d["primary"], d["accent"], d["light"]
    glyphs = [  # simple placeholder app marks, deliberately generic so the signature carries the family look
        (l, f'<path d="M30 66 L50 36 L70 66 Z" fill="none" stroke="{p}" stroke-width="6" stroke-linejoin="round"/>', "ذِكر"),
        (a, f'<circle cx="50" cy="50" r="18" fill="none" stroke="{l}" stroke-width="7"/><circle cx="50" cy="50" r="5" fill="{l}"/>', "لعبة"),
        (p, f'<path d="M30 64 H70 M34 64 V48 M46 64 V38 M58 64 V44 M70 64" stroke="{l}" stroke-width="6" stroke-linecap="round"/>', "مالي"),
    ]
    out = []
    for bg, g, lab in glyphs:
        out.append(f'<div class="app"><svg viewBox="0 0 100 100" width="74" height="74"><rect width="100" height="100" rx="23" fill="{bg}"/>{g}'
                   f'<g transform="translate(80 80) scale(.11)">{sig_dot(d, bg)}</g></svg><span>{lab}</span></div>')
    return "".join(out)

def sig_dot(d, bg):
    """Tiny studio signature that sits in the corner of each app icon (drawn in a 0..100 box centred at origin)."""
    k = d["key"]; col = d["accent"] if bg != d["accent"] else d["light"]
    if k == "A": return f'<g transform="translate(-50 -51)">{sym_A(col, 12)}</g>'
    if k == "B": return f'<g transform="translate(-50 -50)">{sym_B(col, col)}</g>'
    return f'<g transform="translate(-50 -50)">{sym_C(col if bg != d["accent"] else "#fff", "#fff" if bg != d["accent"] else d["accent"])}</g>'

def insta(d, wm_body, wm_bb):
    p, a, l, ink = d["primary"], d["accent"], d["light"], d["ink"]
    k = d["key"]
    pat = pattern_svg(k, a if k != "C" else d["primary"], p if k != "C" else l, 300, 300, 50)
    pat2 = pattern_svg(k, p, l, 300, 300, 75)
    wmv = wm_svg(wm_body, wm_bb)
    tiles = [
        f'<div class="t" style="background:{p}">{inline(tile_svg(k), 150, 150).replace("rx=\"22\"", "rx=\"0\"")}</div>',
        f'<div class="t" style="background:{l};padding:22px">{wmv}</div>',
        f'<div class="t">{pat}</div>',
        f'<div class="t q" style="background:{a};color:{p if k!="C" else "#fff"}">{d["tag_ar"]}</div>',
        f'<div class="t apps" style="background:{l}">{app_icons(d)}</div>',
        f'<div class="t q en" style="background:{p};color:{l}">{d["tag_en"]}</div>',
        f'<div class="t">{pat2}</div>',
        f'<div class="t q sm" style="background:{l};color:{ink}"><b>جديد</b> تطبيق «وِرد»<br><small>من آرت ميمي</small></div>',
        f'<div class="t" style="background:{a};padding:34px">{sym_svg(k, p if k!="C" else "#fff", accent="#161616" if k=="C" else l)}</div>',
    ]
    hl = "".join(f'<div class="hl"><i style="background:{c}"></i><span>{t}</span></div>'
                 for c, t in [(p, "تطبيقاتنا"), (a, "خلف الكواليس"), (l, "فريقنا"), (p, "تواصل")])
    return f"""
<div class="phone"><div class="scr">
 <div class="bar"><b>artmimi</b><span>•••</span></div>
 <div class="prof"><div class="av">{inline(tile_svg(k, radius=50), 76, 76)}</div>
   <div class="st"><div><b>9</b><span>منشورات</span></div><div><b>12.4K</b><span>متابِع</span></div><div><b>38</b><span>يتابع</span></div></div></div>
 <div class="bio"><b>ARTmimi · آرت ميمي</b><br>استوديو تطبيقات سعودي. نصنع تطبيقات هادئة وجميلة.<br><span dir="ltr">Calm, crafted apps.</span> <a>artmimi.studio</a></div>
 <div class="hls">{hl}</div>
 <div class="grid">{''.join(tiles)}</div>
</div></div>"""

def box(d, wm_body, wm_bb):
    """Isometric gift box (studio merch / launch kit) with the mark on the lid and wordmark on the side."""
    p, a, l = d["primary"], d["accent"], d["light"]; k = d["key"]
    W, D_, H = 300, 200, 110
    import math
    c30, s30 = math.cos(math.radians(30)), math.sin(math.radians(30))
    # affine for faces in iso: top (x along +30°, y along -30°/150°)
    top = f"matrix({c30} {s30} {-c30} {s30} 0 0)"
    left = f"matrix({c30} {s30} 0 1 0 0)"
    right = f"matrix({c30} {-s30} 0 1 0 0)"
    lid_col = p; side_col = p if k != "C" else d["light"]
    side2 = "#00000022"
    wb = wm_bb; ww = wb[2]-wb[0]; wh = wb[3]-wb[1]; sc = (W*0.62)/ww
    wm_col_body = wm_body
    if k == "C":
        pass
    else:
        wm_col_body = wm_body.replace(f'fill="{d["primary"]}"', f'fill="{l}"')
    lid_sym = (f'<g transform="translate({W/2-45} {D_/2-45}) scale(.9)">'
               + (sym_A(a, 9) if k=="A" else sym_B(l, a) if k=="B" else sym_C(a, "#fff")) + '</g>')
    pat = pattern_svg(k, a, p, W, D_, 75).replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" width="300" height="200">', '').replace('</svg>', '') if k != "C" else f'<rect width="{W}" height="{D_}" fill="{l}"/>'
    return f"""<svg viewBox="-280 -40 560 470" width="520" height="436">
 <defs><linearGradient id="sh{k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
 <ellipse cx="0" cy="372" rx="215" ry="26" fill="#000" opacity=".08"/>
 <g transform="translate(0 0) {top}"><g>{pat}</g><rect width="{W}" height="{D_}" fill="{lid_col}" opacity="{0 if k!='C' else 0}"/>{lid_sym}</g>
 <g transform="translate({-c30*D_} {s30*D_}) {left}"><rect width="{W}" height="{H}" fill="{side_col}"/>
   <g transform="translate({W*0.19} {H/2 + wh*sc/2 - (wb[3])*sc}) scale({sc}) translate({-wb[0]} 0)">{wm_col_body if k!='C' else wm_body}</g>
   <rect width="{W}" height="{H}" fill="url(#sh{k})"/></g>
 <g transform="translate({c30*W - c30*D_} {s30*W + s30*D_}) {right}"><rect width="{D_}" height="{H}" fill="{side_col}"/><rect width="{D_}" height="{H}" fill="{side2}"/>
   <rect x="0" y="{H-14}" width="{D_}" height="14" fill="{a}"/></g>
</svg>"""

def board(k):
    d = D[k]
    wm_b, wm_bb = d["wm"](d["primary"] if k != "A" else d["primary"], d["accent"])
    ar_b, ar_bb = d["wm_ar"](d["primary"], d["accent"])
    am.save(f"{OUT}/dir{k}_wordmark.svg", wm_svg(wm_b, wm_bb))
    am.save(f"{OUT}/dir{k}_wordmark_ar.svg", wm_svg(ar_b, ar_bb))
    am.save(f"{OUT}/dir{k}_symbol.svg", sym_svg(k, d["primary"], accent=d["accent"]))
    am.save(f"{OUT}/dir{k}_tile.svg", tile_svg(k))
    am.save(f"{OUT}/dir{k}_pattern.svg", pattern_svg(k, d["accent"], d["primary"]))
    wm_light_b, _ = d["wm"](d["light"], d["accent"])
    html = f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
*{{box-sizing:border-box;margin:0}} body{{width:1800px;height:1100px;background:#E7E7E4;font-family:'Plex';color:#1b1b1b;padding:48px;display:grid;grid-template-columns:560px 1fr 1fr;gap:28px}}
.card{{background:#fff;border-radius:18px;padding:34px;overflow:hidden}}
.lab{{font:600 13px 'Plex';color:#8a8a8a;letter-spacing:0;margin-bottom:10px}}
h1{{font:600 44px 'Plex';line-height:1.1}} h1 small{{font:400 20px 'InterTight';color:#8a8a8a;display:block;margin-top:6px}}
p.idea{{font:400 16.5px/1.85 'Plex';color:#333;margin-top:18px}}
.wm{{height:74px;margin:26px 0 6px}} .wm svg{{height:100%;width:auto}}
.wm.ar{{height:80px;margin-top:12px}}
.row{{display:flex;gap:16px;align-items:center;margin-top:22px}}
.sym{{width:116px;height:116px;border-radius:14px;display:grid;place-items:center}} .sym svg{{width:76%;height:76%}}
.sw{{flex:1;height:116px;border-radius:14px;padding:12px;font:500 12px 'Plex';display:flex;flex-direction:column;justify-content:flex-end}}
.font{{font:400 14px 'Plex';color:#555;margin-top:18px}}
.mock{{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border-radius:18px}}
.phone{{width:404px;height:840px;background:#111;border-radius:56px;padding:12px;box-shadow:0 30px 60px #0002}}
.scr{{background:#fff;border-radius:46px;height:100%;overflow:hidden;padding:44px 0 0}}
.bar{{display:flex;justify-content:space-between;padding:0 18px 10px;font:600 17px 'InterTight';direction:ltr}}
.prof{{display:flex;align-items:center;gap:18px;padding:4px 16px}} .av{{width:80px;height:80px;border-radius:50%;padding:2px;border:2px solid #ddd;display:grid;place-items:center;overflow:hidden}}
.av svg{{border-radius:50%}} .st{{display:flex;flex:1;justify-content:space-around;text-align:center;font:400 12px 'Plex'}} .st b{{display:block;font:600 16px 'InterTight'}}
.bio{{padding:10px 16px;font:400 12.5px/1.6 'Plex'}} .bio a{{color:#2a4a8a}}
.hls{{display:flex;gap:14px;padding:6px 16px 12px}} .hl{{text-align:center;font:400 10.5px 'Plex'}} .hl i{{display:block;width:54px;height:54px;border-radius:50%;border:3px solid #fff;outline:1px solid #ccc;margin-bottom:4px}}
.grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}} .t{{aspect-ratio:1;overflow:hidden;display:grid;place-items:center}}
.t svg{{width:100%;height:100%;display:block}} .t.q{{font:600 18px/1.4 'Plex';padding:14px;text-align:center}} .t.q.en{{font:400 19px/1.25 {d['css_font']};direction:ltr}}
.t.q.sm{{font:400 14px/1.5 'Plex'}} .t.q small{{font-size:11px;opacity:.7}}
.apps{{display:flex!important;gap:4px;justify-content:center;align-items:center;flex-wrap:wrap;padding:8px}} .app{{display:flex;flex-direction:column;align-items:center;font:400 9px 'Plex'}} .app svg{{width:38px!important;height:38px!important}}
.cap{{font:500 14px 'Plex';color:#666}}
</style></head><body>
<div class="card">
 <div class="lab">الاتجاه {k} · DIRECTION {k}</div>
 <h1>{d['name_ar']}<small>{d['name_en']}</small></h1>
 <p class="idea">{d['idea']}</p>
 <div class="wm" dir="ltr">{wm_svg(wm_b, wm_bb)}</div>
 <div class="wm ar">{wm_svg(ar_b, ar_bb)}</div>
 <div class="row">
  <div class="sym" style="background:{d['light']}">{sym_svg(k, d['primary'], accent=d['accent'])}</div>
  <div class="sym" style="background:{d['primary'] if k!='C' else d['light']}">{tile_svg(k)}</div>
  <div class="sw" style="background:{d['primary']};color:#fff">{d['p_names'][0]}<br>{d['primary']}</div>
  <div class="sw" style="background:{d['accent']};color:{d['ink'] if k!='C' else '#fff'}">{d['p_names'][1]}<br>{d['accent']}</div>
 </div>
 <div class="font">الخط: {d['font']}</div>
</div>
<div class="mock" style="background:{d['light']}">{insta(d, wm_b, wm_bb)}<div class="cap">صفحة إنستغرام</div></div>
<div class="mock" style="background:#fff">{box(d, wm_b, wm_bb)}<div class="cap">علبة إطلاق / هدية الاستوديو</div>
  <div style="display:flex;gap:22px;margin-top:40px">{app_icons(d)}</div><div class="cap">توقيع الاستوديو على أيقونات التطبيقات</div></div>
</body></html>"""
    am.save(f"{OUT}/dir{k}_board.html", html)
    return dict(**{"in": f"{OUT}/dir{k}_board.html", "out": f"{OUT}/dir{k}_board.png", "w": 1800, "h": 1100})

if __name__ == "__main__":
    jobs = [board(k) for k in "ABC"]
    am.save(f"{OUT}/jobs.json", json.dumps(jobs))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render_batch.js"), f"{OUT}/jobs.json"], check=True)
    print("ok")
