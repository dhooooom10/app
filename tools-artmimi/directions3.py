"""Round 3 — explicit technology cues (feedback: «عطني إيحاءات تقنية مثل تكنولوجيا تطبيقات»).
G · Chip (circuit traces write «mi»), H · Nodes (a network draws «M» + a new node), I · Tap (an app icon being tapped).
Reuses the round-2 board/mockup engine.
"""
import os, json, subprocess
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
import am, directions2 as R
from textpath import _load, glyph_runs

R.OUT = os.path.join(am.ROOT, "explorations", "round3")

def sym_G(fg, acc, body=None):
    """Chip: a die with pins; inside, circuit traces write «mi», the i-dot is a copper via."""
    pins = ""
    for p in (32, 44, 56, 68):
        pins += f'<path d="M{p} 10 V20 M{p} 80 V90 M10 {p} H20 M80 {p} H90" stroke="{fg}" stroke-width="4" stroke-linecap="round"/>'
    die = f'<rect x="20" y="20" width="60" height="60" rx="9" fill="none" stroke="{fg}" stroke-width="5"/>'
    tr = f'<path d="M31 66 V39 H55 V66 M43 39 V66" fill="none" stroke="{acc}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
    tr += f'<path d="M67 66 V50" stroke="{acc}" stroke-width="5" stroke-linecap="round"/>'
    tr += f'<circle cx="67" cy="39" r="4.5" fill="{acc}"/>'
    return pins + die + tr

H_NODES = [(16, 80), (16, 24), (42, 56), (68, 24), (68, 80)]
def sym_H(fg, acc):
    """Network: five nodes draw an «M»; a sixth node (the i) is a new connection being made."""
    pts = " ".join(f"{x} {y}" for x, y in H_NODES)
    out = f'<polyline points="{pts}" fill="none" stroke="{fg}" stroke-width="4.5" stroke-linejoin="round"/>'
    out += f'<path d="M68 24 L88 24" stroke="{acc}" stroke-width="4.5" stroke-dasharray="4 4"/>'
    out += f'<path d="M88 40 V80" stroke="{fg}" stroke-width="4.5" stroke-linecap="round"/>'
    out += "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="{fg}"/>' for x, y in H_NODES)
    out += f'<circle cx="88" cy="24" r="8" fill="{acc}"/>'
    return out

def sym_I(fg, acc, bg="#fff"):
    """Tap: an app icon with «m»; a fingertip tap (with ripple) lands where the i-dot would be."""
    d, adv, bb = am.text("m", "SpaceGrotesk-700", 62)
    w = bb[2] - bb[0]; h = bb[3] - bb[1]
    tx = 44 - (bb[0] + w / 2); ty = 58 - (bb[1] + h / 2)
    return (f'<rect x="10" y="22" width="68" height="68" rx="19" fill="{fg}"/>'
            f'<path d="{d}" fill="{bg}" transform="translate({tx:.2f} {ty:.2f})"/>'
            f'<circle cx="78" cy="22" r="19" fill="none" stroke="{acc}" stroke-width="2.5" opacity=".35"/>'
            f'<circle cx="78" cy="22" r="13" fill="none" stroke="{acc}" stroke-width="2.5" opacity=".7"/>'
            f'<circle cx="78" cy="22" r="7.5" fill="{acc}"/>')

def glyph_boxes(s, font, size, x0=0):
    fnt, tt, gs, upem = _load(am.F(font))
    runs, adv = glyph_runs(s, am.F(font), size)
    out = []
    for name, gx, gy, sc in runs:
        bp = BoundsPen(gs); gs[name].draw(TransformPen(bp, (sc, 0, 0, -sc, x0 + gx, gy))); out.append(bp.bounds)
    return out

def wm_dots(c, a, art_font, mimi_font, style, gap=0.03, size=100):
    """ARTmimi where the two i-dots become tech elements: 'via' (copper pads), 'link' (two nodes joined), 'tap' (touch)."""
    d1, adv1, bb1 = am.text("ART", art_font, size)
    x0 = bb1[2] + gap * size
    d2, adv2, bb2 = am.text("mımı", mimi_font, size, x0=x0)
    boxes = glyph_boxes("mımı", mimi_font, size, x0)
    ib = [boxes[1], boxes[3]]
    stem_w = ib[0][2] - ib[0][0]
    cy = bb2[1] - size * 0.13 if bb2[1] > -size * 0.6 else bb2[1] - size * 0.13
    xh = -max(abs(b[1]) for b in ib)  # x-height top (negative)
    cy = xh - size * 0.135
    cxs = [(b[0] + b[2]) / 2 for b in ib]
    r = stem_w * 0.78
    extra = ""
    if style == "via":
        extra = "".join(f'<rect x="{x - r:.2f}" y="{cy - r:.2f}" width="{2*r:.2f}" height="{2*r:.2f}" rx="{r*0.3:.2f}" fill="{a}"/>' for x in cxs)
    elif style == "link":
        extra = f'<line x1="{cxs[0]:.2f}" y1="{cy:.2f}" x2="{cxs[1]:.2f}" y2="{cy:.2f}" stroke="{a}" stroke-width="{stem_w*0.32:.2f}"/>'
        extra += "".join(f'<circle cx="{x:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{a}"/>' for x in cxs)
    elif style == "tap":
        extra = f'<circle cx="{cxs[0]:.2f}" cy="{cy:.2f}" r="{r*0.95:.2f}" fill="{c}"/>'
        extra += f'<circle cx="{cxs[1]:.2f}" cy="{cy:.2f}" r="{r*2:.2f}" fill="none" stroke="{a}" stroke-width="{stem_w*0.16:.2f}" opacity=".55"/><circle cx="{cxs[1]:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{a}"/>'
    body = f'<path d="{d1}" fill="{c}"/><path d="{d2}" fill="{c}"/>{extra}'
    top = cy - r * (2.1 if style == "tap" else 1.1)
    return body, (bb1[0], min(bb1[1], top), bb2[2] + (r if style == "tap" else 0), max(bb1[3], bb2[3]))

R.D.clear()
R.D.update({
 "G": dict(key="G", name_ar="الشريحة", name_en="Chip",
    tag_ar="عقل التطبيق، بتصميم فنان.", tag_en="Engineered inside. Beautiful outside.",
    idea=("المعالج هو قلب كل جهاز وكل تطبيق. الرمز شريحة إلكترونية بأطرافها، وفي داخلها مسارات دارة كهربائية تكتب «mi»، "
          "ونقطة الـi وصلة ذهبية (via). وفي الشعار النصي تتحول نقطتا الـi إلى وصلتين ذهبيتين. "
          "الفلسفة: هندسة دقيقة في الداخل (ART)، وتجربة دافئة في الخارج (mimi). الذهب هو معدن الوصلات الحقيقية في الشرائح."),
    primary="#0E1116", accent="#D9AE4E", light="#F1EFEA", ink="#0E1116", mid="#6E7378", tile_bg="#0E1116",
    p_names=("سيليكون", "ذهب الوصلات"), font="IBM Plex Sans + IBM Plex Sans Arabic",
    sym=lambda fg, acc: sym_G(fg, acc),
    wm=lambda c, a: wm_dots(c, a, "IBMPlexSans-600", "IBMPlexSans-500", "via"),
    wm_ar=lambda c, a: R.wordmark([("آرت", "IBMPlexSansArabic-700", c, 0), ("ميمي", "IBMPlexSansArabic-400", c, 0)], rtl=True, gap=0.24),
    css_font="'InterTight'"),
 "H": dict(key="H", name_ar="الشبكة", name_en="Network",
    tag_ar="تطبيقات تصلك بما يهمّك.", tag_en="Apps that connect you to what matters.",
    idea=("التطبيقات اليوم شبكة متصلة: مستخدمون وبيانات وسحابة وذكاء اصطناعي. الرمز خمس عُقد متصلة ترسم حرف «M»، "
          "وعقدة سادسة ملوّنة (نقطة الـi) تتصل الآن بخط متقطع: تطبيق جديد ينضم إلى الشبكة. وفي الشعار النصي نقطتا الـi عقدتان بينهما وصلة. "
          "الفلسفة: نبني ما يربط الناس بإيمانهم ومالهم ومتعتهم. ويصلح الرمز للحركة: العقد تتصل واحدة بعد الأخرى."),
    primary="#111418", accent="#19C3F0", light="#EEF2F5", ink="#111418", mid="#6D7780", tile_bg="#111418",
    p_names=("ليل الخادم", "إشارة سماوية"), font="Inter Tight + IBM Plex Sans Arabic",
    sym=lambda fg, acc: sym_H(fg, acc),
    wm=lambda c, a: wm_dots(c, a, "InterTight-700", "InterTight-500", "link"),
    wm_ar=lambda c, a: R.wordmark([("آرت", "IBMPlexSansArabic-700", c, 0), ("ميمي", "IBMPlexSansArabic-400", c, 0)], rtl=True, gap=0.24),
    css_font="'InterTight'"),
 "I": dict(key="I", name_ar="اللمسة", name_en="Tap",
    tag_ar="كل شيء يبدأ بلمسة.", tag_en="It all starts with a tap.",
    idea=("أقرب لحظة بين الإنسان والتطبيق هي اللمسة. الرمز أيقونة تطبيق تحمل حرف «m»، وعلى زاويتها لمسة إصبع بتموّجها، "
          "وهي نفسها نقطة الـi. وفي الشعار النصي نقطة الـi الثانية لمسة ملوّنة. "
          "الفلسفة: نصنع تطبيقات تستحق أن تُلمس كل يوم. وهو الأوضح دلالة على «شركة تطبيقات» من أول نظرة، ويتحرك بطبيعته (نبضة اللمس)."),
    primary="#141414", accent="#FF4D5E", light="#F6F6F7", ink="#141414", mid="#707078", tile_bg="#F6F6F7",
    p_names=("الشاشة", "أحمر اللمس"), font="Space Grotesk + Readex Pro",
    sym=lambda fg, acc: sym_I(fg, acc),
    wm=lambda c, a: wm_dots(c, a, "SpaceGrotesk-700", "SpaceGrotesk-500", "tap"),
    wm_ar=lambda c, a: R.wordmark([("آرت", "ReadexPro-600", c, 0), ("ميمي", "ReadexPro-300", c, 0)], rtl=True, gap=0.24),
    css_font="'Space'"),
})

_old_pattern = R.pattern_svg
def pattern_svg(k, w=300, h=300, scale=60, dark=True):
    d = R.D[k]; bg = d["primary"] if dark else d["light"]; fg = d["light"] if dark else d["primary"]; a = d["accent"]
    if k == "G":  # PCB traces
        paths = ["M0 40 H80 L110 70 H300", "M0 120 H40 L70 90 H160 L190 120 H300", "M60 300 V200 L90 170 H200",
                 "M150 0 V50 L180 80 H240", "M0 230 H30 L60 260 H140", "M220 300 V230 L250 200 H300"]
        s = "".join(f'<path d="{p}" fill="none" stroke="{fg}" stroke-opacity=".28" stroke-width="3"/>' for p in paths)
        pads = [(80, 40), (160, 90), (200, 170), (240, 80), (140, 260), (250, 200)]
        s += "".join(f'<circle cx="{x}" cy="{y}" r="6" fill="{bg}" stroke="{a}" stroke-width="3"/>' for x, y in pads)
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{s}</svg>'
    if k == "H":  # node mesh
        import random; rnd = random.Random(7)
        pts = [(rnd.randint(15, 285), rnd.randint(15, 285)) for _ in range(16)]
        s = ""
        for i, p in enumerate(pts):
            near = sorted(pts, key=lambda q: (q[0]-p[0])**2 + (q[1]-p[1])**2)[1:3]
            s += "".join(f'<line x1="{p[0]}" y1="{p[1]}" x2="{q[0]}" y2="{q[1]}" stroke="{fg}" stroke-opacity=".25" stroke-width="2"/>' for q in near)
        s += "".join(f'<circle cx="{x}" cy="{y}" r="{5 if i % 5 else 7}" fill="{a if i % 5 == 0 else fg}" fill-opacity="{1 if i % 5 == 0 else .6}"/>' for i, (x, y) in enumerate(pts))
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{s}</svg>'
    # I: grid of app tiles, one being tapped
    s = ""
    for r in range(4):
        for c in range(4):
            x, y = 18 + c * 70, 18 + r * 70
            s += f'<rect x="{x}" y="{y}" width="52" height="52" rx="14" fill="{fg}" fill-opacity="{.16 if (r, c) != (1, 2) else 1}"/>'
    s += f'<circle cx="{18+2*70+44}" cy="{18+70+8}" r="16" fill="none" stroke="{a}" stroke-width="3" opacity=".5"/><circle cx="{18+2*70+44}" cy="{18+70+8}" r="8" fill="{a}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="{bg}"/>{s}</svg>'
R.pattern_svg = pattern_svg

if __name__ == "__main__":
    jobs = [R.board(k) for k in "GHI"]
    for j in jobs:  # relabel round
        html = open(j["in"], encoding="utf-8").read().replace("الجولة الثانية", "الجولة الثالثة")
        am.save(j["in"], html)
    am.save(f"{R.OUT}/jobs.json", json.dumps(jobs))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render_batch.js"), f"{R.OUT}/jobs.json"], check=True)
    print("ok")
