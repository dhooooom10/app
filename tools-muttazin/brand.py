"""Single source of truth for the «متّزن | Muttazin» identity (approved direction: ط · الزجاج المتقاطع).

Palette, symbol, wordmark, lockups and icon art. Everything is emitted as SVG fill paths
(no strokes, no live text) so exported files render identically everywhere.
"""
import os
import sys

import pathops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from geom import fit, to_d, transform, union, diff, inter  # noqa: E402
from marks import mark_I, _rrect  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, "..", "muttazin-brand"))
FONTS = os.path.join(ROOT, "tokens", "fonts")
F_AR = ("ReadexPro.ttf", 600)     # wordmark «متّزن»
F_LA = ("Inter.ttf", 560)         # wordmark «Muttazin»

# ------------------------------------------------------------------ palette
BRAND = {
    "night":        "#0C0F16",   # حبر الليل — primary ground, ink
    "night-2":      "#1B2130",   # top of the icon gradient / dark surfaces
    "gold":         "#EFAA3F",   # ذهب الرمل — income tile (solid reference)
    "gold-hi":      "#FFD98F",
    "gold-lo":      "#E59A2F",
    "turq":         "#2AA3C2",   # فيروز البحر الأحمر — spending tile (solid reference)
    "turq-hi":      "#6FDCE3",
    "turq-lo":      "#1C86A8",
    "ivory":        "#FFF8EC",   # the overlap on dark; warm white
    "paper":        "#F7F5F0",   # light ground
    "white":        "#FFFFFF",
    "black":        "#000000",
}

# colourways for the symbol: (tile A fill, tile B fill, overlap fill, wordmark, latin/sub, ن-dot)
GRAD_A = ("gold-hi", "gold-lo")
GRAD_B = ("turq-hi", "turq-lo")
WAYS = {
    "color":   dict(a=GRAD_A, b=GRAD_B, o=BRAND["night"], word=BRAND["night"], sub="#4A5061", dot=GRAD_A, mono=False),
    "reverse": dict(a=GRAD_A, b=GRAD_B, o=BRAND["ivory"], word=BRAND["ivory"], sub="#B9BECB", dot=GRAD_A, mono=False),
    "white":   dict(a=BRAND["white"], b=BRAND["white"], o=BRAND["white"], word=BRAND["white"], sub=BRAND["white"], dot=BRAND["white"], mono=True),
    "black":   dict(a=BRAND["black"], b=BRAND["black"], o=BRAND["black"], word=BRAND["black"], sub=BRAND["black"], dot=BRAND["black"], mono=True),
}

MONO_GAP = 26     # in symbol units: the hairline that keeps the three pieces apart in one-colour versions


# ------------------------------------------------------------------ symbol
def symbol_raw():
    """Tiles in native 1000-unit coordinates: A (income, top-right), B (spending, bottom-left), O (overlap)."""
    L = mark_I()
    return L["a"], L["b"], L["ov"]


def _dilate(p, g):
    q = pathops.Path()
    p.draw(q.getPen())
    q.stroke(2 * g, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    q.convertConicsToQuads()
    return union(q, p)


def symbol_pieces(mono=False, gap=MONO_GAP):
    a, b, o = symbol_raw()
    if not mono:
        # colour: B is drawn over A; the overlap is painted on top
        return a, b, o
    big = _dilate(o, gap)
    return diff(a, big), diff(b, big), o


GEOM = dict(sa=500, sb=380, ov=210)   # mirrors mark_I defaults (used by the construction drawing)


# ------------------------------------------------------------------ svg helpers
_UID = [0]


def _uid():
    _UID[0] += 1
    return f"s{_UID[0]}"


def paint(fill, uid, name, x0, y0, x1, y1):
    """Return (defs, fill_attr). `fill` is a hex or a (hi, lo) palette-key pair = diagonal gradient."""
    if isinstance(fill, tuple):
        hi, lo = BRAND[fill[0]], BRAND[fill[1]]
        gid = f"{uid}{name}"
        return (f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}">'
                f'<stop offset="0" stop-color="{hi}"/><stop offset="1" stop-color="{lo}"/></linearGradient>', f"url(#{gid})")
    return "", fill


def symbol_svg_body(way, s=1.0, dx=0.0, dy=0.0, uid=None):
    """SVG defs + paths of the symbol placed with scale s and offset (dx, dy)."""
    w = WAYS[way] if isinstance(way, str) else way
    uid = uid or _uid()
    a, b, o = (transform(p, s, dx, dy) for p in symbol_pieces(w["mono"]))
    defs, body = [], []
    for name, p, f in (("a", a, w["a"]), ("b", b, w["b"]), ("o", o, w["o"])):
        bx = p.bounds
        d, attr = paint(f, uid, name, bx[0], bx[1], bx[2], bx[3])
        defs.append(d)
        body.append(f'<path d="{to_d(p)}" fill="{attr}"/>')
    return "".join(defs), "".join(body)


# ------------------------------------------------------------------ wordmark
def _shape(text, font, wght):
    import uharfbuzz as hb
    from fontTools.ttLib import TTFont
    path = os.path.join(FONTS, font)
    f = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    tt = TTFont(path)
    loc = {"wght": wght} if "fvar" in tt else {}
    if loc:
        f.set_variations(loc)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(f, buf, {"kern": True, "liga": True})
    gs = tt.getGlyphSet(location=loc) if loc else tt.getGlyphSet()
    return buf, tt, gs, tt["head"].unitsPerEm


def wordmark_ar(size=300):
    """«متّزن» with the dot of ن redrawn as a small rounded tile (an echo of the symbol).
    Returns (body path, dot path, advance width). Baseline y=0, origin x=0."""
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.recordingPen import RecordingPen
    buf, tt, gs, upem = _shape("متّزن", *F_AR)
    order = tt.getGlyphOrder()
    s = size / upem
    x = 0.0
    body = pathops.Path()
    dot = pathops.Path()
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        m = (s, 0, 0, -s, x + pos.x_offset * s, -pos.y_offset * s)
        if name.startswith("uni0646"):
            rp = RecordingPen()
            gs[name].draw(rp)
            comps = [(args[0], args[1]) for op, args in rp.value if op == "addComponent"]
            parts = []
            for cname, ct in comps:
                p = pathops.Path()
                gs[cname].draw(TransformPen(TransformPen(p.getPen(glyphSet=gs), m), ct))
                parts.append(p)
            parts.sort(key=lambda p: (p.bounds[2] - p.bounds[0]) * (p.bounds[3] - p.bounds[1]))
            d0 = parts[0].bounds
            cx, cy = (d0[0] + d0[2]) / 2, (d0[1] + d0[3]) / 2
            side = max(d0[2] - d0[0], d0[3] - d0[1]) * 1.04
            dot = _rrect(cx - side / 2, cy - side / 2, side, side, side * 0.28)
            for p in parts[1:]:
                p.draw(body.getPen())
        else:
            gs[name].draw(TransformPen(body.getPen(glyphSet=gs), m))
        x += pos.x_advance * s
    body.simplify(fix_winding=True)
    return body, dot, x


def wordmark_la(size=300):
    from geom import text_outline
    p, w = text_outline("Muttazin", os.path.join(FONTS, F_LA[0]), size, F_LA[1], tracking=-0.012)
    return p, w


# ------------------------------------------------------------------ lockups
def lockup(kind, way, pad=None):
    """kind: horizontal | vertical | symbol | wordmark.  Returns (svg, W, H).
    Units: the symbol is drawn 1000 tall; clear space x = half the spending tile (190 units)."""
    w = WAYS[way]
    uid = _uid()
    a, b, o = symbol_raw()
    sb = union(a, b).bounds
    S = 1000.0 / (sb[3] - sb[1])                       # symbol scaled to 1000 tall
    X = GEOM["sb"] / 2 * S                              # clear-space unit
    pad = X if pad is None else pad
    defs, body = [], []

    ar, dot, _ = wordmark_ar(1000)
    la, _ = wordmark_la(1000)
    arb, lab = union(ar, dot).bounds, la.bounds

    def place_word(path, dpath, sc, x, y):
        bp = transform(path, sc, x, y)
        body.append(f'<path d="{to_d(bp)}" fill="{w["word"]}"/>')
        if dpath is not None:
            dp = transform(dpath, sc, x, y)
            bx = dp.bounds
            d, attr = paint(w["dot"], uid, "dot", bx[0], bx[1], bx[2], bx[3])
            defs.append(d)
            body.append(f'<path d="{to_d(dp)}" fill="{attr}"/>')

    def place_la(sc, x, y):
        bp = transform(la, sc, x, y)
        body.append(f'<path d="{to_d(bp)}" fill="{w["sub"]}"/>')

    if kind == "symbol":
        W = H = 1000 + 2 * pad
        d, bd = symbol_svg_body(w, S, pad - sb[0] * S, pad - sb[1] * S, uid)
        defs.append(d)
        body.append(bd)
    elif kind == "wordmark":
        sa = 1000 * 0.62 / (arb[3] - arb[1])
        W = (arb[2] - arb[0]) * sa + 2 * pad
        H = (arb[3] - arb[1]) * sa + 2 * pad
        place_word(ar, dot, sa, pad - arb[0] * sa, pad - arb[1] * sa)
    elif kind == "horizontal":
        # RTL: symbol on the right, then «متّزن», a hairline divider, «Muttazin».
        Hs = 1000.0
        sa = Hs * 0.56 / (arb[3] - arb[1])             # Arabic word ≈ 56% of symbol height (ascender→descender)
        sl = Hs * 0.30 / (lab[3] - lab[1])
        gap, dg, dvw = 0.30 * Hs, 0.13 * Hs, 0.012 * Hs
        aw, lw, sw = (arb[2] - arb[0]) * sa, (lab[2] - lab[0]) * sl, (sb[2] - sb[0]) * S
        W = pad * 2 + lw + dg * 2 + dvw + aw + gap + sw
        H = Hs + 2 * pad
        cy = pad + Hs / 2
        x = pad
        place_la(sl, x - lab[0] * sl, cy - (lab[1] + lab[3]) / 2 * sl)
        x += lw + dg
        body.append(f'<rect x="{x:.1f}" y="{cy - Hs * 0.24:.1f}" width="{dvw:.1f}" height="{Hs * 0.48:.1f}" rx="{dvw / 2:.1f}" fill="{w["sub"]}" fill-opacity="{1 if w["mono"] else 0.45}"/>')
        x += dvw + dg
        place_word(ar, dot, sa, x - arb[0] * sa, cy - (arb[1] + arb[3]) / 2 * sa)
        x += aw + gap
        d, bd = symbol_svg_body(w, S, x - sb[0] * S, pad - sb[1] * S, uid)
        defs.append(d)
        body.append(bd)
    elif kind == "vertical":
        Hs = 1000.0
        sa = Hs * 0.62 / (arb[3] - arb[1])
        sl = Hs * 0.20 / (lab[3] - lab[1])
        aw, lw, sw = (arb[2] - arb[0]) * sa, (lab[2] - lab[0]) * sl, (sb[2] - sb[0]) * S
        W = max(aw, sw, lw) + 2 * pad
        g1, g2 = 0.26 * Hs, 0.14 * Hs
        H = pad * 2 + Hs + g1 + (arb[3] - arb[1]) * sa + g2 + (lab[3] - lab[1]) * sl
        d, bd = symbol_svg_body(w, S, (W - sw) / 2 - sb[0] * S, pad - sb[1] * S, uid)
        defs.append(d)
        body.append(bd)
        y = pad + Hs + g1
        place_word(ar, dot, sa, (W - aw) / 2 - arb[0] * sa, y - arb[1] * sa)
        y += (arb[3] - arb[1]) * sa + g2
        place_la(sl, (W - lw) / 2 - lab[0] * sl, y - lab[1] * sl)
    else:
        raise ValueError(kind)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} {H:.1f}" width="{W:.0f}" height="{H:.0f}">'
           f'<title>متّزن | Muttazin</title><defs>{"".join(defs)}</defs>{"".join(body)}</svg>')
    return svg, W, H


# ------------------------------------------------------------------ app icon art
def icon_svg(size=1024, frac=0.62, bg="gradient", way="reverse", radius=0.0, circle_fit=None, small=False):
    """App icon art on a square canvas.
    frac: symbol's larger side as a fraction of the canvas. circle_fit: fit the symbol's farthest
    point inside a circle of this diameter fraction (Android safe zone). small: optical version
    for ≤64 px — larger symbol, wider mono gap is not needed (colour), so only the scale changes."""
    uid = _uid()
    a, b, o = symbol_raw()
    allp = union(a, b)
    bx = allp.bounds
    cx0, cy0 = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2
    if small:
        frac = frac * 1.12
    if circle_fit:
        # farthest on-curve/control point from the symbol centre → conservative radius
        rmax = 0.0
        for verb, pts in allp.segments:
            for pt in pts:
                if pt is not None:
                    rmax = max(rmax, ((pt[0] - cx0) ** 2 + (pt[1] - cy0) ** 2) ** 0.5)
        s = (circle_fit * size / 2) / rmax
    else:
        s = frac * size / max(bx[2] - bx[0], bx[3] - bx[1])
    dx, dy = size / 2 - cx0 * s, size / 2 - cy0 * s
    defs, body = symbol_svg_body(way, s, dx, dy, uid)
    rx = f' rx="{radius * size:.1f}"' if radius else ""
    if bg == "gradient":
        defs += (f'<linearGradient id="{uid}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{BRAND["night-2"]}"/>'
                 f'<stop offset="1" stop-color="{BRAND["night"]}"/></linearGradient>'
                 f'<radialGradient id="{uid}gl" cx="0.72" cy="0.18" r="0.75"><stop offset="0" stop-color="#2C3550" stop-opacity="0.9"/>'
                 f'<stop offset="1" stop-color="#2C3550" stop-opacity="0"/></radialGradient>')
        back = f'<rect width="{size}" height="{size}"{rx} fill="url(#{uid}bg)"/><rect width="{size}" height="{size}"{rx} fill="url(#{uid}gl)"/>'
    elif bg:
        back = f'<rect width="{size}" height="{size}"{rx} fill="{bg}"/>'
    else:
        back = ""
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
           f'<defs>{defs}</defs>{back}{body}</svg>')
    return svg, (s, dx, dy)
