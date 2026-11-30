"""Round 2 — three tech-rooted directions for ARTmimi (after round-1 feedback: «the work is built on technology»).
Three foundations of digital making: the pixel (raster), the cursor (code), the Bézier curve (vector).
"""
import os, json, subprocess
import am
from directions import FONT_CSS as FONT_CSS1

OUT = os.path.join(am.ROOT, "explorations", "round2")

FONT_CSS = FONT_CSS1 + "".join(
    f"@font-face{{font-family:'{fam}';src:url('file://{am.F(f)}');font-weight:{wt}}}"
    for fam, f, wt in [("Space", "SpaceGrotesk-400", 400), ("Space", "SpaceGrotesk-700", 700),
                       ("JB", "JetBrainsMono-400", 400), ("JB", "JetBrainsMono-700", 700),
                       ("PlexMono", "IBMPlexMono-400", 400), ("PlexMono", "IBMPlexMono-500", 500),
                       ("Plex", "IBMPlexSansArabic-700", 700), ("Plex", "IBMPlexSansArabic-500", 500),
                       ("InterTight", "InterTight-600", 600), ("InterTight", "InterTight-700", 700)])

# ───────── D · Pixel ─────────
PIX_M = [(c, 1) for c in range(5)] + [(c, r) for c in (0, 2, 4) for r in (2, 3, 4)]
PIX_I = [(6, r) for r in (2, 3, 4)]
def sym_D(fg, acc, cell=12, gap=2, ox=2, oy=16, rad=2.5):
    s = cell + gap
    sq = lambda c, r, col: f'<rect x="{ox+c*s}" y="{oy+r*s}" width="{cell}" height="{cell}" rx="{rad}" fill="{col}"/>'
    return "".join(sq(c, r, fg) for c, r in PIX_M + PIX_I) + sq(6, 0, acc)

# ───────── E · Cursor ─────────
def sym_E(fg, acc):
    d, adv, bb = am.text("m", "JetBrainsMono-700", 92)
    w = bb[2] - bb[0]; h = bb[3] - bb[1]
    tx = 8 - bb[0]; ty = 50 + h / 2 - bb[3] + 0
    return (f'<path d="{d}" fill="{fg}" transform="translate({tx:.2f} {ty:.2f})"/>'
            f'<rect x="{8 + w + 7:.2f}" y="{50 - h/2:.2f}" width="12" height="{h:.2f}" rx="1.5" fill="{acc}"/>')

# ───────── F · Bézier ─────────
def sym_F(fg, acc, sw=8.5, handles=True):
    # an «m» drawn as one vector path: two arches; anchors + handles on the hump tops, like a pen tool
    d = "M16 80 V52 A14 14 0 0 1 44 52 V80 M44 52 A14 14 0 0 1 72 52 V80"
    out = f'<path d="{d}" fill="none" stroke="{fg}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
    if handles:
        for x in (30, 58):
            out += f'<line x1="{x-13}" y1="38" x2="{x+13}" y2="38" stroke="{acc}" stroke-width="2.2"/>'
            out += f'<circle cx="{x-13}" cy="38" r="3.2" fill="{acc}"/><circle cx="{x+13}" cy="38" r="3.2" fill="{acc}"/>'
            out += f'<rect x="{x-5}" y="33" width="10" height="10" fill="#fff" stroke="{acc}" stroke-width="2.4"/>'
    out += f'<rect x="80" y="40" width="9" height="40" rx="4.5" fill="{fg}"/><rect x="78.5" y="20" width="12" height="12" fill="{acc}"/>'
    return out

def wordmark(parts, rtl=False, gap=0.0, size=100, extra=None):
    x = 0.0; bodies = []; bbs = []
    seq = list(reversed(parts)) if rtl else parts
    for i, (t, f, col, tr) in enumerate(seq):
        d, adv, bb = am.text(t, f, size, x0=x, tracking=tr)
        bodies.append(f'<path d="{d}" fill="{col}"/>'); bbs.append(bb)
        x = bb[2] + gap * size
    bb = am.union(*bbs)
    if extra:  # cursor bar after the word (LTR: right end; RTL: left end)
        col, w = extra
        h = (bbs[0][3] - bbs[0][1]) if not rtl else 0.62 * size
        if rtl:
            bodies.insert(0, f'<rect x="{bb[0] - 0.22*size:.2f}" y="{-0.62*size:.2f}" width="{w*size:.2f}" height="{0.62*size:.2f}" rx="2" fill="{col}"/>')
            bb = (bb[0] - 0.22 * size, bb[1], bb[2], bb[3])
        else:
            capb = am.text("A", parts[0][1], size)[2]
            bodies.append(f'<rect x="{bb[2] + 0.08*size:.2f}" y="{capb[1]:.2f}" width="{w*size:.2f}" height="{capb[3]-capb[1]:.2f}" rx="2" fill="{col}"/>')
            bb = (bb[0], bb[1], bb[2] + (0.08 + w) * size, bb[3])
    return "".join(bodies), bb

def wm_svg(body, bb, pad=0.06):
    w = bb[2] - bb[0]; h = bb[3] - bb[1]; p = h * pad * 4
    return am.svg(body, (bb[0] - p, bb[1] - p, w + 2 * p, h + 2 * p))

D = {
 "D": dict(key="D", name_ar="بكسل", name_en="Pixel",
    tag_ar="كل شاشة تبدأ ببكسل.", tag_en="Every screen starts with a pixel.",
    idea=("البكسل هو الذرّة التي تُبنى منها كل شاشة وكل تطبيق. الرمز «mi» مبني على شبكة 7×5 من البكسلات المستديرة الحواف، "
          "وبكسل واحد فقط ملوّن: نقطة الـi، وهي «لمسة الفنان» فوق النظام. الهندسة (ART) دقيقة وصارمة، والبكسل الملون (mimi) دافئ. "
          "الفلسفة: التقنية مادتنا الخام، والدقة أسلوبنا. نقش الهوية يتولد من الشبكة نفسها."),
    primary="#111418", accent="#FF5A1F", light="#F2F2EE", ink="#111418", mid="#6E7378", tile_bg="#111418",
    p_names=("حبر الشاشة", "البكسل البرتقالي"), font="Space Grotesk + IBM Plex Sans Arabic",
    sym=lambda fg, acc: sym_D(fg, acc),
    wm=lambda c, a: wordmark([("ART", "SpaceGrotesk-700", c, 0.0), ("mimi", "SpaceGrotesk-400", c, 0.0)], gap=0.03),
    wm_ar=lambda c, a: wordmark([("آرت", "IBMPlexSansArabic-700", c, 0), ("ميمي", "IBMPlexSansArabic-400", c, 0)], rtl=True, gap=0.24),
    css_font="'Space'"),
 "E": dict(key="E", name_ar="المؤشر", name_en="Cursor",
    tag_ar="نكتب الكود كما يُكتب الشعر.", tag_en="We write code like poetry.",
    idea=("كل تطبيق يبدأ بمؤشر يومض في محرر فارغ. الشعار يُكتب بخط برمجي (monospace)، وينتهي بمؤشر ملوّن كأنه يُكتب الآن: "
          "استوديو في حالة صنع دائمة. الرمز حرف «m» برمجي ومؤشر، ويصلح للحركة تلقائياً (المؤشر يومض). "
          "الفلسفة: الكود حِرفتنا وأداة الفن عندنا. هدوء الشاشة الداكنة، ودقة السطر البرمجي."),
    primary="#0D1117", accent="#5EE6C8", light="#E9EEF0", ink="#0D1117", mid="#7D8790", tile_bg="#0D1117",
    p_names=("الشاشة الداكنة", "مؤشر النعناع"), font="JetBrains Mono + IBM Plex Sans Arabic",
    sym=lambda fg, acc: sym_E(fg, acc),
    wm=lambda c, a: wordmark([("ART", "JetBrainsMono-700", c, 0.0), ("mimi", "JetBrainsMono-400", c, 0.0)], gap=0.0, extra=(a, 0.13)),
    wm_ar=lambda c, a: wordmark([("آرت", "IBMPlexSansArabic-700", c, 0), ("ميمي", "IBMPlexSansArabic-400", c, 0)], rtl=True, gap=0.24, extra=(a, 0.08)),
    css_font="'JB'"),
 "F": dict(key="F", name_ar="المنحنى", name_en="Vector",
    tag_ar="نرسم بالرياضيات.", tag_en="We draw with math.",
    idea=("أداة القلم (Pen tool) في برامج التصميم هي أصدق صورة لتلاقي الفن والتقنية: رسمٌ تحكمه معادلة. "
          "الرمز حرف «m» مرسوم كمسار متجهي، وعلى قمّتيه نقطتا ارتكاز بمقابضهما، والـi نقطة ارتكاز مربعة. "
          "ART هي الرياضيات الدقيقة، وmimi هي اليد التي تحرك المقبض. الفلسفة: نصمم بالأرقام، ونُتقن حتى آخر بكسل."),
    primary="#15171C", accent="#3366FF", light="#F5F6F8", ink="#15171C", mid="#6F7480", tile_bg="#F5F6F8",
    p_names=("الجرافيت", "أزرق التحديد"), font="Inter Tight + IBM Plex Sans Arabic",
    sym=lambda fg, acc: sym_F(fg, acc),
    wm=lambda c, a: wordmark([("ART", "InterTight-700", c, 0.0), ("mimi", "InterTight-400", c, 0.0)], gap=0.03),
    wm_ar=lambda c, a: wordmark([("آرت", "IBMPlexSansArabic-700", c, 0), ("ميمي", "IBMPlexSansArabic-400", c, 0)], rtl=True, gap=0.24),
    css_font="'InterTight'"),
}

def sym_svg(k, fg=None, acc=None, size=None, bg=None):
    d = D[k]; return am.svg(d["sym"](fg or d["primary"], acc or d["accent"]), (0, 0, 100, 100), w=size, h=size, bg=bg)

def tile_svg(k, radius=22, size=None):
    d = D[k]
    fg = d["light"] if d["tile_bg"] == d["primary"] else d["primary"]
    body = f'<rect width="100" height="100" rx="{radius}" fill="{d["tile_bg"]}"/><g transform="translate(16 16) scale(.68)">{d["sym"](fg, d["accent"])}</g>'
    return am.svg(body, (0, 0, 100, 100), w=size, h=size)

def pattern_svg(k, w=300, h=300, scale=60, dark=True):
    d = D[k]; bg = d["primary"] if dark else d["light"]; fg = d["light"] if dark else d["primary"]
    if k == "D":
        cell = f'<rect x="3" y="3" width="10" height="10" rx="2" fill="{fg}" opacity=".14"/>'
        tile = cell + f'<rect x="3" y="3" width="10" height="10" rx="2" fill="{d["accent"]}" opacity="0"/>'
        pid = f"pd{dark}"
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs><pattern id="{pid}" width="16" height="16" patternUnits="userSpaceOnUse">{cell}</pattern></defs>'
                f'<rect width="{w}" height="{h}" fill="{bg}"/><rect width="{w}" height="{h}" fill="url(#{pid})"/>'
                + "".join(f'<rect x="{3+16*c}" y="{3+16*r}" width="10" height="10" rx="2" fill="{d["accent"]}"/>' for c, r in [(3, 2), (11, 6), (6, 12), (15, 15), (1, 17)]) + '</svg>')
    if k == "E":
        lines = ["const studio = 'ARTmimi';", "function make(app) {", "  return calm(beautiful(app));", "}", "", "// صُنع بهدوء", "make('wird');"]
        txt = "".join(f'<text x="16" y="{34+i*22}" font-family="JB" font-size="13" fill="{fg}" opacity="{0.9 if i!=5 else 0.5}" direction="ltr">{l}</text>' for i, l in enumerate(lines))
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{txt}<rect x="96" y="{34+6*22-12}" width="8" height="15" fill="{d["accent"]}"/></svg>'
    # F: blueprint grid + bézier curve
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs><pattern id="pf{dark}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="{fg}" stroke-opacity=".12"/></pattern></defs>'
            f'<rect width="{w}" height="{h}" fill="{bg}"/><rect width="{w}" height="{h}" fill="url(#pf{dark})"/>'
            f'<path d="M20 240 C 90 40, 200 40, 280 200" fill="none" stroke="{fg}" stroke-width="3"/>'
            f'<line x1="20" y1="240" x2="90" y2="40" stroke="{d["accent"]}" stroke-width="1.5"/><line x1="280" y1="200" x2="200" y2="40" stroke="{d["accent"]}" stroke-width="1.5"/>'
            f'<circle cx="90" cy="40" r="5" fill="{d["accent"]}"/><circle cx="200" cy="40" r="5" fill="{d["accent"]}"/>'
            f'<rect x="14" y="234" width="12" height="12" fill="{bg}" stroke="{d["accent"]}" stroke-width="2"/><rect x="274" y="194" width="12" height="12" fill="{bg}" stroke="{d["accent"]}" stroke-width="2"/></svg>')

def inl(s, w, h): return s.replace("<svg ", f'<svg width="{w}" height="{h}" ', 1)

def app_icons(d):
    p, a, l = d["primary"], d["accent"], d["light"]
    gl = [(l, f'<path d="M30 66 L50 36 L70 66 Z" fill="none" stroke="{p}" stroke-width="6" stroke-linejoin="round"/>', "ذِكر"),
          (a, f'<circle cx="50" cy="50" r="18" fill="none" stroke="{p}" stroke-width="7"/><circle cx="50" cy="50" r="5" fill="{p}"/>', "لعبة"),
          (p, f'<path d="M30 64 H70 M34 64 V48 M46 64 V38 M58 64 V44" stroke="{l}" stroke-width="6" stroke-linecap="round"/>', "مالي")]
    out = []
    for bg, g, lab in gl:
        fg = p if bg != p else l; ac = a if bg != a else (p)
        sig = f'<g transform="translate(76 76) scale(.17)">{d["sym"](fg, ac)}</g>'
        out.append(f'<div class="app"><svg viewBox="0 0 100 100" width="74" height="74"><rect width="100" height="100" rx="23" fill="{bg}"/>{g}{sig}</svg><span>{lab}</span></div>')
    return "".join(out)

def insta(d, wm_b, wm_bb):
    p, a, l, k = d["primary"], d["accent"], d["light"], d["key"]
    tiles = [
        f'<div class="t">{inl(tile_svg(k, 0), "100%", "100%")}</div>',
        f'<div class="t" style="background:{l};padding:22px">{wm_svg(wm_b, wm_bb)}</div>',
        f'<div class="t">{pattern_svg(k)}</div>',
        f'<div class="t q" style="background:{a};color:{p}">{d["tag_ar"]}</div>',
        f'<div class="t apps" style="background:{l}">{app_icons(d)}</div>',
        f'<div class="t q en" style="background:{p};color:{l}">{d["tag_en"]}</div>',
        f'<div class="t">{pattern_svg(k, dark=False)}</div>',
        f'<div class="t q sm" style="background:{l};color:{p}"><b>جديد</b> تطبيق «وِرد»<br><small>من آرت ميمي</small></div>',
        f'<div class="t" style="background:{a};padding:30px">{sym_svg(k, p, l)}</div>',
    ]
    hl = "".join(f'<div class="hl"><i style="background:{c}"></i><span>{t}</span></div>' for c, t in [(p, "تطبيقاتنا"), (a, "خلف الكود"), (l, "الفريق"), (p, "وظائف")])
    return f"""<div class="phone"><div class="scr">
 <div class="bar"><b>artmimi.studio</b><span>•••</span></div>
 <div class="prof"><div class="av">{inl(tile_svg(k, 50), 76, 76)}</div>
   <div class="st"><div><b>9</b><span>منشورات</span></div><div><b>12.4K</b><span>متابِع</span></div><div><b>38</b><span>يتابع</span></div></div></div>
 <div class="bio"><b>ARTmimi · آرت ميمي</b><br>استوديو تقنية سعودي. نصمم ونبني تطبيقات هادئة ودقيقة.<br><span dir="ltr">Calm, precise apps.</span> <a>artmimi.studio</a></div>
 <div class="hls">{hl}</div><div class="grid">{''.join(tiles)}</div></div></div>"""

def browser(d, wm_b, wm_bb):
    p, a, l, k = d["primary"], d["accent"], d["light"], d["key"]
    wm_l, _ = d["wm"](l, a)
    return f"""<div class="br"><div class="chrome"><i></i><i></i><i></i><span>artmimi.studio</span></div>
 <div class="hero" style="background:{p};color:{l}">
  <div class="nav"><div style="height:22px">{wm_svg(wm_l, wm_bb)}</div><span>التطبيقات</span><span>الاستوديو</span><span>تواصل</span></div>
  <div class="hgrid"><div><h2>{d['tag_ar']}</h2><p>استوديو سعودي يصمم ويبني تطبيقات للحياة والإيمان واللعب والمال.</p>
   <b class="btn" style="background:{a};color:{p}">شاهد تطبيقاتنا</b></div>
   <div class="big">{sym_svg(k, l, a)}</div></div></div></div>"""

def board(k):
    d = D[k]
    wm_b, wm_bb = d["wm"](d["primary"], d["accent"])
    ar_b, ar_bb = d["wm_ar"](d["primary"], d["accent"])
    for n, s in [("wordmark", wm_svg(wm_b, wm_bb)), ("wordmark_ar", wm_svg(ar_b, ar_bb)), ("symbol", sym_svg(k)), ("tile", tile_svg(k))]:
        am.save(f"{OUT}/dir{k}_{n}.svg", s)
    html = f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
*{{box-sizing:border-box;margin:0}} body{{width:1800px;height:1100px;background:#E5E6E8;font-family:'Plex';color:#1b1b1b;padding:48px;display:grid;grid-template-columns:560px 470px 1fr;gap:28px}}
.card{{background:#fff;border-radius:18px;padding:34px}} .lab{{font:600 13px 'Plex';color:#8a8a8a;margin-bottom:10px}}
h1{{font:700 44px 'Plex';line-height:1.1}} h1 small{{font:400 20px 'InterTight';color:#8a8a8a;display:block;margin-top:6px}}
p.idea{{font:400 16px/1.85 'Plex';color:#333;margin-top:16px}} .wm{{height:70px;margin:24px 0 6px}} .wm svg{{height:100%;width:auto}} .wm.ar{{height:78px;margin-top:14px}}
.row{{display:flex;gap:14px;align-items:center;margin-top:22px}} .sym{{width:112px;height:112px;border-radius:14px;display:grid;place-items:center}} .sym svg{{width:78%;height:78%}}
.sw{{flex:1;height:112px;border-radius:14px;padding:12px;font:500 12px 'Plex';display:flex;flex-direction:column;justify-content:flex-end}} .font{{font:400 14px 'Plex';color:#555;margin-top:16px}}
.mock{{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;border-radius:18px}}
.phone{{width:392px;height:816px;background:#111;border-radius:54px;padding:11px;box-shadow:0 30px 60px #0002}} .scr{{background:#fff;border-radius:44px;height:100%;overflow:hidden;padding:42px 0 0}}
.bar{{display:flex;justify-content:space-between;padding:0 18px 10px;font:600 16px 'InterTight';direction:ltr}} .prof{{display:flex;align-items:center;gap:16px;padding:4px 16px}}
.av{{width:80px;height:80px;border-radius:50%;border:2px solid #ddd;display:grid;place-items:center;overflow:hidden}} .st{{display:flex;flex:1;justify-content:space-around;text-align:center;font:400 12px 'Plex'}} .st b{{display:block;font:600 16px 'InterTight'}}
.bio{{padding:10px 16px;font:400 12.5px/1.6 'Plex'}} .bio a{{color:#2a4a8a}} .hls{{display:flex;gap:14px;padding:6px 16px 12px}} .hl{{text-align:center;font:400 10.5px 'Plex'}} .hl i{{display:block;width:52px;height:52px;border-radius:50%;border:3px solid #fff;outline:1px solid #ccc;margin-bottom:4px}}
.grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}} .t{{aspect-ratio:1;overflow:hidden;display:grid;place-items:center}} .t svg{{width:100%;height:100%;display:block}}
.t.q{{font:700 18px/1.4 'Plex';padding:14px;text-align:center}} .t.q.en{{font:400 17px/1.3 {d['css_font']};direction:ltr}} .t.q.sm{{font:400 14px/1.5 'Plex'}} .t.q small{{font-size:11px;opacity:.7}}
.apps{{display:flex!important;gap:4px;justify-content:center;align-items:center;flex-wrap:wrap;padding:8px}} .app{{display:flex;flex-direction:column;align-items:center;font:400 10px 'Plex'}} .apps .app svg{{width:38px!important;height:38px!important}}
.cap{{font:500 14px 'Plex';color:#666}}
.br{{width:640px;border-radius:14px;overflow:hidden;box-shadow:0 24px 50px #0002;background:#fff}} .chrome{{height:38px;background:#F1F1F3;display:flex;align-items:center;gap:7px;padding:0 14px;direction:ltr}}
.chrome i{{width:11px;height:11px;border-radius:50%;background:#D5D5D9}} .chrome span{{margin-left:16px;background:#fff;border-radius:7px;padding:4px 14px;font:400 12px 'InterTight';color:#555;flex:1;text-align:center}}
.hero{{padding:22px 34px 40px;height:380px}} .nav{{display:flex;gap:26px;align-items:center;font:400 13px 'Plex';opacity:.95}} .nav div{{margin-inline-end:auto}} .nav svg{{height:100%;width:auto}}
.hgrid{{display:grid;grid-template-columns:1.2fr 1fr;gap:20px;align-items:center;margin-top:44px}} h2{{font:700 34px/1.3 'Plex'}} .hgrid p{{font:400 14px/1.7 'Plex';opacity:.75;margin:12px 0 22px}}
.btn{{display:inline-block;padding:10px 20px;border-radius:10px;font:600 14px 'Plex'}} .big svg{{width:200px;height:200px}}
</style></head><body>
<div class="card"><div class="lab">الجولة الثانية · الاتجاه {k}</div><h1>{d['name_ar']}<small>{d['name_en']}</small></h1><p class="idea">{d['idea']}</p>
 <div class="wm" dir="ltr">{wm_svg(wm_b, wm_bb)}</div><div class="wm ar">{wm_svg(ar_b, ar_bb)}</div>
 <div class="row"><div class="sym" style="background:{d['light']}">{sym_svg(k)}</div><div class="sym" style="background:#fff;border:1px solid #eee">{tile_svg(k)}</div>
  <div class="sw" style="background:{d['primary']};color:#fff">{d['p_names'][0]}<br>{d['primary']}</div><div class="sw" style="background:{d['accent']};color:{d['primary']}">{d['p_names'][1]}<br>{d['accent']}</div></div>
 <div class="font">الخط: {d['font']}</div></div>
<div class="mock" style="background:{d['light']}">{insta(d, wm_b, wm_bb)}<div class="cap">صفحة إنستغرام</div></div>
<div class="mock" style="background:#fff">{browser(d, wm_b, wm_bb)}<div class="cap">موقع الاستوديو</div>
 <div style="display:flex;gap:22px;margin-top:34px">{app_icons(d)}</div><div class="cap">توقيع الاستوديو على أيقونات التطبيقات</div></div>
</body></html>"""
    am.save(f"{OUT}/dir{k}_board.html", html)
    return {"in": f"{OUT}/dir{k}_board.html", "out": f"{OUT}/dir{k}_board.png", "w": 1800, "h": 1100}

if __name__ == "__main__":
    jobs = [board(k) for k in "DEF"]
    am.save(f"{OUT}/jobs.json", json.dumps(jobs))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render_batch.js"), f"{OUT}/jobs.json"], check=True)
    print("ok")
