"""MIND RESET illustration style: neural networks and geometric shapes drawn like the mark.

Language (the mark's, at illustration scale):
  - open strokes with round caps; every line stops short of what it meets, leaving a small gap;
  - nodes are small solid dots; links never touch them;
  - the five category shapes are the only "objects";
  - flat colour, no glow, no gradients, no circuit-board right angles, no neon.

    python3 tools-mindreset/illustration.py  ->  mind-reset-brand/illustration/{welcome,daily-challenge,breathing}[-light].{svg,png}, style.png
"""
import json
import math
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "mind-reset-brand", "illustration")
SRC = os.path.join(HERE, "sketches", ".src_ui")
FONTS = os.path.join(HERE, "fonts")

# palette.generated.ts
SCHEMES = {
    "dark": dict(bg="#0E1624", line="#BCB7A9", faint="#323D51", text="#F5F2E9", amber="#FCBE54",
                 skill=dict(focus="#37D8C9", memory="#BF9BFE", logic="#71BFFF", speed="#FC9382", deep="#E7DDC8"),
                 wbg="#081A21", mist=("#B0DEE6", "#6CB1BE", "#2C7E8B", "#03464F"), wnode="#91D4E0"),
    "light": dict(bg="#F9F7F1", line="#505866", faint="#DAD7CF", text="#161F30", amber="#995B03",
                  skill=dict(focus="#02736E", memory="#7444B4", logic="#1666AA", speed="#A1523E", deep="#6A5742"),
                  wbg="#EBF6F8", mist=("#0D636F", "#2C7E8B", "#6CB1BE", "#B0DEE6"), wnode="#246876"),
}

AR = {"focus": "التركيز", "memory": "الذاكرة", "logic": "المنطق", "speed": "سرعة المعالجة", "deep": "التركيز العميق"}

# Weights at the 360-unit artboard (an illustration's natural width on a phone). Scale with the artboard.
W_MAIN, W_LINK, W_TEXTURE = 3.0, 2.0, 1.5
R_NODE, R_NODE_S = 4.0, 3.0
GAP = 2.0        # gap between a line end and what it meets = GAP x its stroke width (after the round cap)


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def P(d, col, w, extra=""):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round"{extra}/>'


def node(p, r, col):
    x, y = p
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{col}"/>'


def link_pts(p, q, w=W_LINK, rp=R_NODE, rq=R_NODE, gap=GAP):
    L = math.dist(p, q)
    ux, uy = (q[0] - p[0]) / L, (q[1] - p[1]) / L
    tp, tq = rp + gap * w + w / 2, rq + gap * w + w / 2
    return (p[0] + ux * tp, p[1] + uy * tp), (q[0] - ux * tq, q[1] - uy * tq)


def link(p, q, col, w=W_LINK, rp=R_NODE, rq=R_NODE, gap=GAP):
    """A link between two nodes (or shapes of radius rp / rq) that stops short of both."""
    a, b = link_pts(p, q, w, rp, rq, gap)
    return P(f"M{f(a[0])} {f(a[1])}L{f(b[0])} {f(b[1])}", col, w)


def crossings(c, r, segs):
    """Angles (deg) where straight segments cross the circle (c, r)."""
    out = []
    for (ax, ay), (bx, by) in segs:
        dx, dy = bx - ax, by - ay
        fx, fy = ax - c[0], ay - c[1]
        A = dx * dx + dy * dy; B = 2 * (fx * dx + fy * dy); C = fx * fx + fy * fy - r * r
        disc = B * B - 4 * A * C
        if disc < 0:
            continue
        for t in ((-B - disc ** 0.5) / (2 * A), (-B + disc ** 0.5) / (2 * A)):
            if 0 <= t <= 1:
                out.append(math.degrees(math.atan2(ay + t * dy - c[1], ax + t * dx - c[0])) % 360)
    return out


def open_ring(c, r, col, w, gaps, gap=None):
    """A circle left open at each angle in gaps; each opening is GAP x stroke clear (or `gap` units)."""
    cut = math.degrees(((gap if gap is not None else GAP * w) + w) / r)
    gaps = sorted(a % 360 for a in gaps)
    out = ""
    for i, g in enumerate(gaps):
        nxt = gaps[(i + 1) % len(gaps)] + (360 if i == len(gaps) - 1 else 0)
        a0, a1 = math.radians(g + cut / 2), math.radians(nxt - cut / 2)
        p0 = (c[0] + r * math.cos(a0), c[1] + r * math.sin(a0))
        p1 = (c[0] + r * math.cos(a1), c[1] + r * math.sin(a1))
        large = 1 if math.degrees(a1 - a0) > 180 else 0
        out += P(f"M{f(p0[0])} {f(p0[1])}A{f(r)} {f(r)} 0 {large} 1 {f(p1[0])} {f(p1[1])}", col, w)
    return out


def arc(c, r, a0, a1, col, w):
    p0 = (c[0] + r * math.cos(math.radians(a0)), c[1] + r * math.sin(math.radians(a0)))
    p1 = (c[0] + r * math.cos(math.radians(a1)), c[1] + r * math.sin(math.radians(a1)))
    large = 1 if (a1 - a0) % 360 > 180 else 0
    return P(f"M{f(p0[0])} {f(p0[1])}A{f(r)} {f(r)} 0 {large} 1 {f(p1[0])} {f(p1[1])}", col, w)


def shape(kind, c, s, col, w=W_MAIN):
    """The five category shapes, s = radius of the shape's footprint, drawn open like the UI icons."""
    x, y = c
    if kind == "focus":
        return open_ring(c, s, col, w, [-45]) + open_ring(c, s * 0.5, col, w, [135]) + node(c, w * 0.9, col)
    if kind == "memory":
        q = s * 0.78; r = q * 0.3
        sq = lambda x0, y0: (f"M{f(x0 + r)} {f(y0)}H{f(x0 + q - r)}A{f(r)} {f(r)} 0 0 1 {f(x0 + q)} {f(y0 + r)}V{f(y0 + q - r)}"
                             f"A{f(r)} {f(r)} 0 0 1 {f(x0 + q - r)} {f(y0 + q)}H{f(x0 + r)}A{f(r)} {f(r)} 0 0 1 {f(x0)} {f(y0 + q - r)}"
                             f"V{f(y0 + r)}A{f(r)} {f(r)} 0 0 1 {f(x0 + r)} {f(y0)}Z")
        g = s * 0.22
        return (P(sq(x - q - g / 2, y - q - g / 2), col, w) + P(sq(x + g / 2, y + g / 2), col, w)
                + node((x + g / 2 + q / 2, y - g / 2 - q / 2), w * 1.0, col) + node((x - g / 2 - q / 2, y + g / 2 + q / 2), w * 1.0, col))
    if kind == "logic":
        pts = [(x + s * math.cos(math.radians(a)), y + s * 1.05 * math.sin(math.radians(a)) + s * 0.12) for a in (-90, 30, 150)]
        return "".join(link(pts[i], pts[(i + 1) % 3], col, w * 0.9, w, w, gap=0.9) for i in range(3)) + "".join(node(p, w, col) for p in pts)
    if kind == "speed":
        h = s * 0.9
        return (P(f"M{f(x - s * 0.85)} {f(y - h)}L{f(x - s * 0.05)} {f(y)}L{f(x - s * 0.85)} {f(y + h)}", col, w)
                + P(f"M{f(x + s * 0.05)} {f(y - h)}L{f(x + s * 0.85)} {f(y)}L{f(x + s * 0.05)} {f(y + h)}", col, w))
    # deep: moon over waves
    return (node((x, y - s * 0.5), s * 0.26, col)
            + P(f"M{f(x - s * 0.85)} {f(y + s * 0.25)}Q{f(x - s * 0.42)} {f(y)} {f(x)} {f(y + s * 0.25)}T{f(x + s * 0.85)} {f(y + s * 0.25)}", col, w)
            + P(f"M{f(x - s * 0.5)} {f(y + s * 0.72)}Q{f(x - s * 0.25)} {f(y + s * 0.55)} {f(x)} {f(y + s * 0.72)}T{f(x + s * 0.5)} {f(y + s * 0.72)}", col, w))


def hexagon(c, r, col, w):
    pts = [(c[0] + r * math.cos(math.radians(-90 + 60 * i)), c[1] + r * math.sin(math.radians(-90 + 60 * i))) for i in range(6)]
    # open at the top-right edge, like the achievement icon
    d = "M" + " L".join(f"{f(p[0])} {f(p[1])}" for p in pts[1:] + [pts[0]])
    mid = ((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2)
    ux, uy = (pts[1][0] - pts[0][0]) / r, (pts[1][1] - pts[0][1]) / r
    t = (GAP * w + w) / 2
    a = (mid[0] + ux * t, mid[1] + uy * t); b = (mid[0] - ux * t, mid[1] - uy * t)
    d = f"M{f(a[0])} {f(a[1])}L" + " L".join(f"{f(p[0])} {f(p[1])}" for p in pts[1:] + [pts[0]]) + f" L{f(b[0])} {f(b[1])}"
    return P(d, col, w)


def svg(w, h, body, bg, extra_css=""):
    css = f"<style>{extra_css}</style>" if extra_css else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{css}'
            f'<rect width="{w}" height="{h}" fill="{bg}"/>{body}</svg>\n')


# ── (a) welcome / empty state ─────────────────────────────────────────────────────────────────────────────────────
def welcome(S):
    W, H = 360, 260
    c, R = (180, 132), 112
    # the five categories sit on a loose network; plain nodes in between
    shapes = {"focus": (180, 70), "memory": (262, 116), "logic": (226, 195), "speed": (128, 200), "deep": (98, 116)}
    sizes = {"focus": 17, "memory": 16, "logic": 18, "speed": 13, "deep": 16}
    plain = {"a": (180, 132), "b": (220, 92), "c": (140, 92), "d": (180, 176), "e": (318, 64), "f": (46, 186), "g": (318, 204)}
    edges = [("a", "b"), ("a", "c"), ("a", "d"), ("b", "focus"), ("c", "focus"), ("b", "memory"), ("c", "deep"),
             ("d", "logic"), ("d", "speed"), ("memory", "e"), ("deep", "f"), ("logic", "g")]
    pos = {**shapes, **plain}
    rad = {**{k: sizes[k] + 2 for k in shapes}, **{k: R_NODE for k in plain}}
    segs = [link_pts(pos[p], pos[q], W_LINK, rad[p], rad[q]) for p, q in edges]
    # the faint ring (the app's plan ring) is broken into arcs; it also opens wherever a link passes through it,
    # so no two lines ever touch
    passes = crossings(c, R, segs)
    base = [256, 324, 24, 92, 179]
    opening = {a: (W_LINK + 2 * GAP * W_LINK + W_MAIN) / R for a in passes}
    opening.update({a: (GAP * W_MAIN * 3 + W_MAIN) / R for a in base})
    cuts = sorted((a, math.degrees(o)) for a, o in opening.items())
    body = ""
    for i, (a, o) in enumerate(cuts):
        b, ob = cuts[(i + 1) % len(cuts)]
        b = b + 360 if i == len(cuts) - 1 else b
        if (b - ob / 2) - (a + o / 2) > 14:   # drop slivers: a wider opening reads calmer than a stub
            body += arc(c, R, a + o / 2, b - ob / 2, S["faint"], W_MAIN)
    body += "".join(P(f"M{f(a[0])} {f(a[1])}L{f(b[0])} {f(b[1])}", S["line"], W_LINK) for a, b in segs)
    body += "".join(node(pos[k], R_NODE if k in "abcd" else R_NODE_S, S["line"]) for k in plain)
    body += "".join(shape(k, shapes[k], sizes[k], S["skill"][k], W_MAIN) for k in shapes)
    return svg(W, H, body, S["bg"])


# ── (b) daily challenge header ────────────────────────────────────────────────────────────────────────────────────
def challenge(S):
    W, H = 360, 140
    # Arabic reads right to left, so the day's path starts at the right and ends at the left, at the reward.
    start, stops, goal = (330, 96), [("focus", (252, 74)), ("memory", (180, 92)), ("logic", (108, 66))], (40, 78)
    # two faint ring fragments in the corners, clear of the path
    body = arc((40, -90), 120, 40, 74, S["faint"], W_MAIN) + arc((40, -90), 120, 82, 118, S["faint"], W_MAIN)
    body += arc((322, 196), 76, 222, 262, S["faint"], W_MAIN) + arc((322, 196), 76, 270, 318, S["faint"], W_MAIN)
    pts = [("n", start)] + stops + [("goal", goal)]
    for (k0, p0), (k1, p1) in zip(pts, pts[1:]):
        r0 = R_NODE if k0 == "n" else 18
        r1 = 15 if k1 == "goal" else 18
        body += link(p0, p1, S["line"], W_LINK, r0, r1)
    body += node(start, R_NODE, S["line"])
    body += "".join(shape(k, p, 14, S["skill"][k], W_MAIN) for k, p in stops)
    body += hexagon(goal, 14, S["amber"], W_MAIN) + node(goal, 3.6, S["amber"])
    # texture: a few small nodes off the path, the only scattered detail
    body += "".join(node(p, 2.2, S["line"]) for p in [(300, 40), (214, 120), (146, 30), (76, 118)])
    return svg(W, H, body, S["bg"])


# ── (c) wellness / breathing ─────────────────────────────────────────────────────────────────────────────────────
BREATHE_CSS = """
.breath{transform-origin:180px 124px;animation:breathe 10s cubic-bezier(.37,0,.63,1) infinite}
@keyframes breathe{0%{transform:scale(.92)}40%{transform:scale(1)}50%{transform:scale(1)}100%{transform:scale(.92)}}
@media (prefers-reduced-motion:reduce){.breath{animation:none}}"""


def breathing(S):
    W, H = 360, 280
    c = (180, 124)
    m = S["mist"]
    rings = (open_ring(c, 34, m[0], W_LINK, [-60], 10) + open_ring(c, 64, m[1], W_LINK, [120], 14)
             + open_ring(c, 94, m[2], W_TEXTURE, [-150, 30], 18))
    body = f'<g class="breath">{rings}</g>' + node(c, R_NODE, S["wnode"])
    body += P("M24 246 Q102 230 180 246 T336 246", m[2], W_TEXTURE) + P("M84 262 Q132 252 180 262 T276 262", m[3], W_TEXTURE)
    return svg(W, H, body, S["wbg"], BREATHE_CSS)


EXAMPLES = {"welcome": (welcome, 360, 260), "daily-challenge": (challenge, 360, 140), "breathing": (breathing, 360, 280)}

# ── style board ──────────────────────────────────────────────────────────────────────────────────────────────────
FONT_CSS = "".join(f"@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-{w}.ttf);font-weight:{w}}}" for w in (400, 500, 600, 700))


def cell(inner, cap, bg="#0E1624", w=340, h=200, bad=False):
    mark = ('<svg class="x" width="26" height="26" viewBox="0 0 24 24">'
            + P("M6 6L18 18M18 6L6 18", "#DEA9C1", 2.4) + "</svg>") if bad else \
           ('<svg class="x" width="26" height="26" viewBox="0 0 24 24">' + P("M5 12.5L10 17.5L19 7", "#6FDEA7", 2.4) + "</svg>")
    return (f'<div class="cell"><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" rx="16" fill="{bg}"/>'
            f'{inner}</svg>{mark}<p>{cap}</p></div>')


def board():
    D = SCHEMES["dark"]
    do = "".join([
        cell(open_ring((170, 100), 58, D["line"], W_MAIN, [-40]) + open_ring((170, 100), 30, D["line"], W_MAIN, [140]),
             "خطوط مفتوحة بنهايات مستديرة. كل شكل كبير يترك فجوة صغيرة واحدة، كما في الشعار."),
        cell("".join(link(p, q, D["line"]) for p, q in [((90, 140), (170, 60)), ((170, 60), (250, 130)), ((90, 140), (250, 130))])
             + "".join(node(p, R_NODE, D["line"]) for p in [(90, 140), (170, 60), (250, 130)]),
             "العُقد نقاط مصمتة صغيرة. الوصلات تتوقف قبل العقدة بفجوة تساوي ضعف سُمك الخط."),
        cell("".join(shape(k, (50 + 60 * i, 100), 18, D["skill"][k]) for i, k in enumerate(["focus", "memory", "logic", "speed", "deep"])),
             "الأشياء الوحيدة في الرسم هي أشكال الفئات الخمس، كل منها بلون فئته."),
        cell("".join(link(p, q, D["line"], W_LINK, R_NODE, 20 if q == (170, 100) else R_NODE) for p, q in
                     [((70, 60), (170, 100)), ((70, 150), (170, 100)), ((270, 60), (170, 100)), ((270, 150), (170, 100))])
             + "".join(node(p, R_NODE, D["line"]) for p in [(70, 60), (70, 150), (270, 60), (270, 150)])
             + shape("memory", (170, 100), 18, D["skill"]["memory"]),
             "خطوط محايدة ولون واحد بارز في المشهد، أو ألوان الفئات الخمس معاً فقط حين يكون الموضوع كل الفئات."),
    ])
    glow = ('<defs><filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>'
            '<linearGradient id="gr" x1="0" x2="1"><stop offset="0" stop-color="#FF4FD8"/><stop offset="1" stop-color="#3AF2FF"/></linearGradient></defs>')
    dont = "".join([
        cell(glow + '<g filter="url(#gl)">' + open_ring((170, 100), 50, "#3AF2FF", 6, [-40]) + "</g>"
             + open_ring((170, 100), 50, "#C9FBFF", 2, [-40]), "لا توهّج ولا نيون ولا ظلال ملوّنة.", bad=True),
        cell(P("M40 60H120V140H220V80H300", D["line"], 2) + P("M40 150H90V100H160", D["line"], 2)
             + "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="none" stroke="{D["line"]}" stroke-width="2"/>' for x, y in
                       [(40, 60), (300, 80), (40, 150), (160, 100), (220, 140)]),
             "لا شكل لوحة دوائر: لا زوايا قائمة ولا وسادات ولا مسارات متوازية.", bad=True),
        cell("".join(P(f"M{p[0]} {p[1]}L{q[0]} {q[1]}", D["line"], 3) for p, q in [((90, 140), (170, 60)), ((170, 60), (250, 130)), ((90, 140), (250, 130))])
             + "".join(f'<circle cx="{x}" cy="{y}" r="10" fill="{D["bg"]}" stroke="{D["line"]}" stroke-width="3"/>' for x, y in [(90, 140), (170, 60), (250, 130)]),
             "لا وصلات تلمس العقد، ولا عقد مفرغة كبيرة: الشكل يصبح مخططاً تقنياً.", bad=True),
        cell(glow + '<circle cx="170" cy="100" r="60" fill="url(#gr)"/>' + "".join(
            node((60 + 50 * i, 170), 8, c) for i, c in enumerate(["#FF4FD8", "#FFE14F", "#4FFF7A", "#3AF2FF", "#FF6A3A"])),
            "لا تدرّجات ولا ألوان خارج اللوحة ولا أكثر من لون بارز بلا سبب.", bad=True),
    ])
    # weights
    wt = ""
    for i, (w, lab) in enumerate([(W_MAIN, "3 · الأشكال والحلقات"), (W_LINK, "2 · الوصلات"), (W_TEXTURE, "1.5 · الخلفية والأنسجة")]):
        y = 50 + 52 * i
        wt += P(f"M40 {y}H240", D["line"], w) + f'<text x="490" y="{y + 6}" fill="#cfd6e4" font-family="Plex" font-size="16" direction="rtl" text-anchor="start">{lab}</text>'
    wt += '<text x="490" y="216" fill="#cfd6e4" font-family="Plex" font-size="16" direction="rtl" text-anchor="start">العُقد</text>'
    wt += "".join(node((70 + 60 * i, 210), r, D["line"]) + f'<text x="{70 + 60 * i}" y="240" fill="#9AA6BA" font-family="Plex" font-size="14" text-anchor="middle">r {f(r)}</text>'
                  for i, r in enumerate((R_NODE, R_NODE_S, 2.2)))
    weights = (f'<svg width="520" height="260" viewBox="0 0 520 260"><rect width="520" height="260" rx="16" fill="{D["bg"]}"/>{wt}</svg>')
    # colours
    def sw(col, lab):
        return f'<div class="sw"><i style="background:{col}"></i><span>{lab}<br><b>{col}</b></span></div>'
    cols = ""
    for name in ("dark", "light"):
        S = SCHEMES[name]
        cols += (f'<div class="pal" style="background:{S["bg"]};color:{S["text"]}"><h4>{"داكن" if name == "dark" else "فاتح"}</h4>'
                 + sw(S["line"], "الخط") + sw(S["faint"], "الخلفية الخافتة")
                 + "".join(sw(S["skill"][k], AR[k]) for k in S["skill"]) + sw(S["amber"], "الكهرماني: للمكافأة فقط")
                 + sw(S["mist"][1], "الضباب: للعافية فقط") + "</div>")
    ex = "".join(f'<div class="ex"><img src="{n}.png" width="{w}" height="{h}"><p>{n}.svg</p></div>'
                 for n, (_, w, h) in EXAMPLES.items())
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;background:#070B12;color:#E6EAF2;font-family:Plex;padding:36px 40px;width:1520px}}
h1{{font-size:30px;margin:0 0 6px}} h2{{font-size:21px;margin:26px 0 12px}} .sub{{color:#9AA6BA;margin:0 0 8px;font-size:17px}}
.row{{display:flex;gap:20px}} .cell{{position:relative;width:355px}} .cell p{{margin:8px 2px 0;font-size:15px;color:#cfd6e4;line-height:1.55}}
.x{{position:absolute;top:10px;left:12px}}
.two{{display:flex;gap:24px;align-items:flex-start}} .note{{font-size:15px;color:#cfd6e4;line-height:1.7;max-width:940px}}
.pal{{border-radius:16px;padding:14px 18px;display:flex;flex-wrap:wrap;gap:10px 18px;width:440px}} .pal h4{{width:100%;margin:0 0 4px}}
.sw{{display:flex;align-items:center;gap:8px;font-size:13px;width:200px}} .sw i{{width:30px;height:30px;border-radius:8px;flex:none}} .sw b{{font-weight:400;direction:ltr;unicode-bidi:isolate;display:inline-block;opacity:.7}}
.ex img{{border-radius:16px;display:block}} .ex p{{margin:6px 0 0;color:#9AA6BA;font-size:14px}}
</style></head><body dir="rtl"><h1>أسلوب الرسوم · الشبكة العصبية والأشكال الهندسية</h1>
<p class="sub">الرسم يتكلم لغة الشعار: خطوط مفتوحة بنهايات مستديرة، فجوات صغيرة، عُقد نقاط مصمتة، وأشكال الفئات. مسطّح وهادئ.</p>
<h2>افعل</h2><div class="row">{do}</div>
<h2>لا تفعل</h2><div class="row">{dont}</div>
<div class="two"><div><h2>سُمك الخطوط (على لوح عرضه 360)</h2>{weights}</div>
<div><h2>قواعد</h2><p class="note">· السُمك يتغير مع اللوح: على عرض 720 يصبح 6 و4 و3.<br>· الفجوة بين نهاية خط وما يلاقيه = ضعف سُمك الخط بعد النهاية المستديرة.<br>
· الحلقات الكبيرة: فجوة واحدة أو اثنتان، لا خطوط متقطعة.<br>· حلقة الخلفية الخافتة تُرسم من أقواس منفصلة كحلقة الخطة في التطبيق.<br>
· الاتجاه من اليمين إلى اليسار: المسار يبدأ يميناً وينتهي يساراً في العربية، ويُعكس في الإنجليزية.<br>· الحركة في العافية بطيئة (دورة 10 ثوانٍ) وتتوقف مع «تقليل الحركة».</p></div></div>
<h2>الألوان</h2><div class="row">{cols}</div>
<h2>الأمثلة الثلاثة</h2><div class="row" style="align-items:flex-start">{ex}</div>
</body></html>"""
    p = os.path.join(OUT, ".style.html")
    open(p, "w").write(html)
    return p


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); os.makedirs(SRC, exist_ok=True)
    jobs = []
    for name, (fn, w, h) in EXAMPLES.items():
        for scheme in ("dark", "light"):
            suffix = "" if scheme == "dark" else "-light"
            p = os.path.join(OUT, f"{name}{suffix}.svg")
            open(p, "w").write(fn(SCHEMES[scheme]))
            jobs.append({"in": p, "out": os.path.join(OUT, f"{name}{suffix}.png"), "w": w, "h": h, "scale": 2})
    jf = os.path.join(SRC, "jobs-illustration.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    sp = board()
    json.dump([{"in": sp, "out": os.path.join(OUT, "style.png"), "w": 1600, "h": 1880, "scale": 1}], open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    os.remove(sp)
    print("ok")
