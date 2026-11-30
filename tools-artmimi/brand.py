"""ARTmimi — final identity core (Direction «الشبكة / Network» in «الشريحة / Chip» colours).
Everything is drawn as SVG paths (type converted to outlines with HarfBuzz) so no file depends on installed fonts.
"""
import math
import am
from textpath import _load, glyph_runs
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

# ───────────────────────── colour ─────────────────────────
C = {
    "silicon": "#0E1116",   # primary dark
    "gold": "#D9AE4E",      # primary accent (contact gold) — on dark only
    "gold_deep": "#7D601A", # accent for text / small marks on light
    "graphite": "#262B33",
    "signal": "#4FB3D9",    # info / links on dark only
    "paper": "#F1EFEA",
    "mist": "#E4E2DC",
    "slate": "#5B626C",
    "ash": "#A3A9B1",
    "white": "#FFFFFF",
}
# logo colourways: (background, ink, accent)
WAYS = {
    "color":   (C["paper"],   C["silicon"], C["gold_deep"]),  # on light
    "reverse": (C["silicon"], C["paper"],   C["gold"]),       # on dark (hero version)
    "white":   (None,         C["white"],   C["white"]),
    "black":   (None,         C["silicon"], C["silicon"]),
}

# ───────────────────────── symbol ─────────────────────────
# Grid: unit u = 4. Nodes sit on a 6u × 7u lattice; stroke = 5 (1.25u); node r = 7; accent node r = 8.
NODES = [(14, 80), (14, 22), (43, 55), (72, 22), (72, 80)]
NEW = (103, 22)
SW, NR, AR = 5.0, 7.0, 8.0
SYM_BOX = (14 - NR - 1, 22 - AR - 1, (103 + AR + 1) - (14 - NR - 1), (80 + NR + 1) - (22 - AR - 1))  # tight box

def symbol_body(ink, acc, dash=True, small=False):
    """small=True: optical version for ≤32px — thicker lines, solid link."""
    sw = 7.0 if small else SW; nr = 8.5 if small else NR; ar = 9.5 if small else AR
    pts = " ".join(f"{x} {y}" for x, y in NODES)
    s = f'<polyline points="{pts}" fill="none" stroke="{ink}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'
    if dash and not small:
        s += f'<path d="M{72+NR+4.2} 22 H{NEW[0]-AR-4}" stroke="{acc}" stroke-width="{sw*0.9}" stroke-linecap="round" stroke-dasharray="0.01 6.2"/>'
    else:
        s += f'<path d="M72 22 H{NEW[0]}" stroke="{acc}" stroke-width="{sw*0.7}"/>'
    s += "".join(f'<circle cx="{x}" cy="{y}" r="{nr}" fill="{ink}"/>' for x, y in NODES)
    s += f'<circle cx="{NEW[0]}" cy="{NEW[1]}" r="{ar}" fill="{acc}"/>'
    return s

def symbol_svg(way="color", bg=False, small=False, pad=0.0):
    b, ink, acc = WAYS[way]
    x, y, w, h = SYM_BOX
    p = max(w, h) * pad
    side = max(w, h) + 2 * p
    vb = (x + w / 2 - side / 2, y + h / 2 - side / 2, side, side)
    return am.svg(symbol_body(ink, acc, small=small), vb, bg=b if bg else None)

def tile_body(way="reverse", radius=22, small=False):
    """App-icon/avatar tile 100×100 with the symbol optically centred."""
    b, ink, acc = WAYS[way]
    x, y, w, h = SYM_BOX
    s = 0.62 if not small else 0.70
    cx, cy = x + w / 2, y + h / 2 + 1.5  # optical: nudge down a touch (the accent node is light)
    tr = f"translate({50 - cx*s:.2f} {50 - cy*s:.2f}) scale({s})"
    return f'<rect width="100" height="100" rx="{radius}" fill="{b}"/><g transform="{tr}">{symbol_body(ink, acc, small=small)}</g>'

def tile_svg(way="reverse", radius=22, small=False, size=None):
    return am.svg(tile_body(way, radius, small), (0, 0, 100, 100), w=size, h=size)

# ───────────────────────── wordmarks ─────────────────────────
EN_ART, EN_MIMI = "InterTight-700", "InterTight-500"
AR_ART, AR_MIMI = "IBMPlexSansArabic-700", "IBMPlexSansArabic-500"

def _boxes(s, font, size, x0=0.0):
    fnt, tt, gs, upem = _load(am.F(font))
    runs, adv = glyph_runs(s, am.F(font), size)
    out = []
    for name, gx, gy, sc in runs:
        bp = BoundsPen(gs); gs[name].draw(TransformPen(bp, (sc, 0, 0, -sc, x0 + gx, gy))); out.append((name, bp.bounds))
    return out

def link(x1, x2, y, r, sw, col):
    return (f'<line x1="{x1:.2f}" y1="{y:.2f}" x2="{x2:.2f}" y2="{y:.2f}" stroke="{col}" stroke-width="{sw:.2f}"/>'
            f'<circle cx="{x1:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="{col}"/><circle cx="{x2:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="{col}"/>')

def wordmark_en(ink, acc, size=100):
    """«ARTmimi»: ART bold, mimi medium; the two i-dots are two linked nodes (a connection)."""
    d1, _, bb1 = am.text("ART", EN_ART, size, tracking=-0.01)
    x0 = bb1[2] + 0.035 * size
    d2, _, bb2 = am.text("mımı", EN_MIMI, size, x0=x0, tracking=0.005)
    bx = _boxes("mımı", EN_MIMI, size, x0)
    # recompute with tracking applied: shift i boxes by tracking*index
    ib = [bx[1][1], bx[3][1]]
    tr = 0.005 * size
    ib = [(b[0] + tr * i, b[1], b[2] + tr * i, b[3]) for b, i in zip(ib, (1, 3))]
    stem = ib[0][2] - ib[0][0]
    xh = ib[0][1]
    cy = xh - 0.145 * size
    r = stem * 0.72
    cxs = [(b[0] + b[2]) / 2 for b in ib]
    body = f'<path d="{d1}" fill="{ink}"/><path d="{d2}" fill="{ink}"/>' + link(cxs[0], cxs[1], cy, r, stem * 0.34, acc)
    return body, (bb1[0], min(bb1[1], cy - r), bb2[2], max(bb1[3], bb2[3]))

def wordmark_ar(ink, acc, size=100):
    """«آرت ميمي» drawn to match: dotless letters + linked node pairs replace the dots of ت and of both ي."""
    gap = 0.30 * size
    d2, _, bb2 = am.text("مىمى", AR_MIMI, size, x0=0)
    bx2 = _boxes("مىمى", AR_MIMI, size, 0)
    x1 = bb2[2] + gap
    d1, _, bb1 = am.text("آرٮ", AR_ART, size, x0=x1)
    bx1 = _boxes("آرٮ", AR_ART, size, x1)
    stem = 0.105 * size
    r = stem * 0.62; sw = stem * 0.30; sp = 0.085 * size
    nodes = ""
    # ت (bold): pair above the bowl
    tb = [b for n, b in bx1 if n == "uni066E"][0]
    cx = (tb[0] + tb[2]) / 2; cy_t = tb[1] - 0.15 * size
    nodes += link(cx - sp, cx + sp, cy_t, r * 1.12, sw * 1.15, acc)
    # ي ×2 (medium): pairs under the letters
    low = 0
    for n, b in bx2:
        if n in ("uniFEF0", "uniFBE9"):
            cx = (b[0] + b[2]) / 2 if n == "uniFBE9" else b[0] + (b[2] - b[0]) * 0.60
            cy = 0.24 * size
            nodes += link(cx - sp * 0.9, cx + sp * 0.9, cy, r, sw, acc); low = max(low, cy + r)
    body = f'<path d="{d2}" fill="{ink}"/><path d="{d1}" fill="{ink}"/>' + nodes
    return body, (bb2[0], min(bb1[1], cy_t - r * 1.2), bb1[2], max(bb1[3], bb2[3], low))

# ───────────────────────── lockups ─────────────────────────
def _place(body, bb, x, y, s):
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.4f}) translate({-bb[0]:.2f} {-bb[1]:.2f})">{body}</g>', (bb[2]-bb[0])*s, (bb[3]-bb[1])*s

def cap_h(font=EN_ART, size=100):
    return -am.text("H", font, size)[2][1]

def lockup(kind, way="color", lang="en"):
    """kind: horizontal | vertical | wordmark | bilingual. Returns (svg_body, vb)."""
    b, ink, acc = WAYS[way]
    sx, sy, sw_, sh = SYM_BOX
    symb = (symbol_body(ink, acc), (sx, sy, sx + sw_, sy + sh))
    wm = wordmark_en(ink, acc) if lang == "en" else wordmark_ar(ink, acc)
    parts = []
    if kind == "wordmark":
        g, w, h = _place(*wm, 0, 0, 1); parts.append(g); W, H = w, h
    elif kind == "horizontal":
        ch = cap_h()
        Hs = ch * 1.45  # symbol height relative to cap height
        s = Hs / sh
        g1, w1, h1 = _place(*symb, 0, 0, s)
        wb = wm[1]; ws = 1.0
        # align wordmark baseline-centre to symbol optical centre
        wy = h1 / 2 - ((0 - wb[1]) - ch / 2) if lang == "en" else h1 / 2 - (0 - wb[1]) + 0.36 * 100 * ws
        g2, w2, h2 = _place(*wm, w1 + ch * 0.55, wy, ws)
        # Arabic reads RTL: symbol goes on the right
        if lang == "ar":
            g2, w2, h2 = _place(*wm, 0, wy, ws)
            g1, w1, h1 = _place(*symb, w2 + ch * 0.55, 0, s)
        parts = [g1, g2]
        W = w1 + ch * 0.55 + w2; top = min(0, wy); bot = max(h1, wy + h2)
        return "".join(parts), (0, top, W, bot - top)
    elif kind == "vertical":
        ch = cap_h(); s = (ch * 2.6) / sh
        g2tmp = wm[1]; ww = g2tmp[2] - g2tmp[0]
        g1, w1, h1 = _place(*symb, 0, 0, s)
        g2, w2, h2 = _place(*wm, 0, h1 + ch * 0.75, 1)
        W = max(w1, w2)
        g1, _, _ = _place(*symb, (W - w1) / 2, 0, s)
        g2, _, _ = _place(*wm, (W - w2) / 2, h1 + ch * 0.75, 1)
        return g1 + g2, (0, 0, W, h1 + ch * 0.75 + h2)
    elif kind == "bilingual":
        ch = cap_h(); s = (ch * 2.4) / sh
        en = wordmark_en(ink, acc); ar = wordmark_ar(ink, acc)
        g1, w1, h1 = _place(*symb, 0, 0, s)
        ge, we, he = _place(*en, 0, 0, 1); ga, wa, ha = _place(*ar, 0, 0, 1)
        sa = we / wa  # Arabic set to the same width as Latin → visual parity
        x0 = w1 + ch * 0.7
        ge, we, he = _place(*en, x0, 0, 1)
        rule_y = he + ch * 0.32
        ga, wa, ha = _place(*ar, x0, rule_y + ch * 0.32, sa)
        rule = f'<rect x="{x0:.2f}" y="{rule_y:.2f}" width="{we:.2f}" height="{ch*0.04:.2f}" fill="{ink}" opacity=".25"/>'
        Ht = rule_y + ch * 0.32 + ha
        g1, _, _ = _place(*symb, 0, (Ht - h1) / 2, s)
        return g1 + ge + rule + ga, (0, 0, x0 + we, Ht)
    return "".join(parts), (0, 0, W, H)

def lockup_svg(kind, way="color", lang="en", pad=0.0, bg=False, size_w=None):
    body, (x, y, w, h) = lockup(kind, way, lang)
    p = h * pad
    b = WAYS[way][0]
    return am.svg(body, (x - p, y - p, w + 2 * p, h + 2 * p), bg=b if bg else None)

# ───────────────────────── seal ─────────────────────────
def _glyphs_on_arc(text, font, size, radius, cx, cy, start_deg, col, inside=False, rtl=False):
    """Place shaped glyphs along a circle (clockwise on top). Keeps the shaping (joins) by using advances."""
    fnt, tt, gs, upem = _load(am.F(font))
    runs, adv = glyph_runs(text, am.F(font), size)
    total_ang = adv / radius
    a0 = math.radians(start_deg) - total_ang / 2
    out = []
    for name, gx, gy, sc in runs:
        # glyph centre along arc
        ang = a0 + gx / radius
        x = cx + radius * math.sin(ang); y = cy - radius * math.cos(ang)
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (sc, 0, 0, -sc, 0, gy)))
        out.append(f'<path d="{pen.getCommands()}" fill="{col}" transform="translate({x:.2f} {y:.2f}) rotate({math.degrees(ang):.2f})"/>')
    return "".join(out)

def _glyphs_on_arc_bottom(text, font, size, radius, cx, cy, col):
    """Bottom arc, reading left→right, letters upright (baseline on the outside)."""
    fnt, tt, gs, upem = _load(am.F(font))
    runs, adv = glyph_runs(text, am.F(font), size)
    asc = size * 0.72
    r = radius + asc * 0.0
    total_ang = adv / r
    a0 = math.pi + total_ang / 2  # start on the left of the bottom
    out = []
    for name, gx, gy, sc in runs:
        ang = a0 - gx / r
        x = cx + r * math.sin(ang); y = cy - r * math.cos(ang)
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (sc, 0, 0, -sc, 0, gy + asc)))
        out.append(f'<path d="{pen.getCommands()}" fill="{col}" transform="translate({x:.2f} {y:.2f}) rotate({math.degrees(ang) - 180:.2f})"/>')
    return "".join(out)

def seal_body(way="reverse"):
    b, ink, acc = WAYS[way]
    bgc = b or "none"
    s = f'<circle cx="100" cy="100" r="98" fill="{bgc}"/>'
    s += f'<circle cx="100" cy="100" r="92" fill="none" stroke="{ink}" stroke-width="1.6"/>'
    s += f'<circle cx="100" cy="100" r="62" fill="none" stroke="{ink}" stroke-width="1.2" opacity=".5"/>'
    s += _glyphs_on_arc("ARTmimi STUDIO", "InterTight-600", 14.5, 74, 100, 100, 0, ink)
    s += _glyphs_on_arc_bottom("آرت ميمي · الرياض", "IBMPlexSansArabic-600", 15, 74, 100, 100, ink)
    for a in (90, 270):  # separator nodes
        x = 100 + 74 * math.sin(math.radians(a)) + 0; y = 100 - 74 * math.cos(math.radians(a))
        s += f'<circle cx="{x:.2f}" cy="{y - 4:.2f}" r="3" fill="{acc}"/>'
    sx, sy, sw_, sh = SYM_BOX
    sc = 70 / sw_
    s += f'<g transform="translate({100 - (sx + sw_/2)*sc:.2f} {100 - (sy + sh/2)*sc:.2f}) scale({sc:.4f})">{symbol_body(ink, acc)}</g>'
    return s

def seal_svg(way="reverse"):
    return am.svg(seal_body(way), (0, 0, 200, 200))
