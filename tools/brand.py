"""Single source of truth for the «وِرد» identity: palette, symbol, wordmark and lockups.

Everything returns SVG fill paths (no strokes, no fonts) so every exported file renders the same
on any machine.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pathops  # noqa: E402
from fontTools.svgLib.path import parse_path  # noqa: E402

from marks import to_d, transform, union, polygon  # noqa: E402
from rehal import FULL, SMALL, fitted, rehal  # noqa: E402
from textpath import glyph_runs, text_path, _load  # noqa: E402

FONTS = os.environ.get("WIRD_FONTS", os.path.join(HERE, "..", "wird-brand", "tokens", "fonts"))
F_WORD = "IBMPlexSansArabic-600.ttf"
F_SUB = "IBMPlexSansArabic-500.ttf"

PALETTE = {
    "mushaf-green": "#0D3B30",   # primary ground
    "emerald": "#14634F",        # secondary green
    "matte-gold": "#B39256",     # accent on dark grounds
    "ink-gold": "#8A6D3B",       # the same gold, deepened for light grounds (≥3:1 on ivory)
    "ivory": "#F4EEE2",
    "paper": "#FBF8F2",
    "ink": "#18211E",
    "muted": "#56625D",
    "white": "#FFFFFF",
    "black": "#000000",
    # dark theme
    "night": "#0A2620",
    "night-surface": "#123129",
    "ivory-dim": "#EDE6D8",
    "sage": "#A9B8B1",
    "emerald-light": "#6DB59A",
    "gold-light": "#CDB07A",
}

# colourways: (stand, pages, wordmark, kasra, subtitle, divider)
WAYS = {
    "color": ("mushaf-green", "ink-gold", "mushaf-green", "ink-gold", "emerald", "ink-gold"),
    "reverse": ("ivory", "matte-gold", "ivory", "matte-gold", "sage", "matte-gold"),
    "white": ("white",) * 6,
    "black": ("black",) * 6,
}


def col(name):
    return PALETTE.get(name, name)


def d_to_path(d):
    p = pathops.Path()
    parse_path(d, p.getPen())
    return p


# ------------------------------------------------------------------ symbol
def symbol(small=False, size=1000):
    st, bk, g = rehal(**(SMALL if small else FULL))
    st, bk, (s, dx, dy) = fitted(st, bk, size=size, box=size)
    return st, bk, dict(scale=s, dx=dx, dy=dy, geo=g)


def symbol_raw(small=False):
    """Unfitted symbol in construction coordinates (for the grid drawing)."""
    return rehal(**(SMALL if small else FULL))


# ------------------------------------------------------------------ wordmark «وِرد»
def kasra_board(cx, cy, length, width, ang_deg=35.0):
    """The kasra as a tiny board of the rehal: long sides at the stand's angle, horizontal cuts."""
    a = math.radians(ang_deg)
    dx, dy = math.cos(a) * length / 2, math.sin(a) * length / 2
    h = width / (2 * math.sin(a))
    return polygon([(cx - dx - h, cy + dy), (cx - dx + h, cy + dy), (cx + dx + h, cy - dy), (cx + dx - h, cy - dy)])


def wordmark(size=300):
    """Return (letters Path, kasra Path) with the baseline at y=0, starting at x=0."""
    path = os.path.join(FONTS, F_WORD)
    d, width, asc, desc = text_path("ورد", path, size)
    letters = d_to_path(d)
    # find the waw (the right-most glyph in visual order) to place the kasra under it
    f, tt, gs, upem = _load(path)
    runs, _ = glyph_runs("ورد", path, size)
    name, gx, gy, s = runs[-1]
    from fontTools.pens.boundsPen import BoundsPen
    bp = BoundsPen(gs)
    gs[name].draw(bp)
    x0, y0, x1, y1 = bp.bounds
    waw = (gx + x0 * s, -y1 * s, gx + x1 * s, -y0 * s)
    cx = (waw[0] + waw[2]) / 2 - 0.02 * size
    top = waw[3] + 0.085 * size          # clear gap below the waw's tail
    L, w = 0.20 * size, 0.085 * size
    hgt = math.sin(math.radians(35)) * L
    kas = kasra_board(cx, top + hgt / 2, L, w)
    return letters, kas, width


def subtitle(size=90):
    d, w, asc, desc = text_path("القرآن الكريم", os.path.join(FONTS, F_SUB), size)
    return d_to_path(d), w


# ------------------------------------------------------------------ lockups
def _g(paths_cols):
    return "".join(f'<path d="{to_d(p)}" fill="{c}"/>' for p, c in paths_cols if p is not None)


def lockup(kind, way="color", S=300, pad=None):
    """kind: 'horizontal' | 'vertical' | 'symbol' | 'wordmark'.  Returns (svg, width, height).
    pad: clear space added around (defaults to the minimum clear space, see guidelines)."""
    c_st, c_pg, c_wm, c_ks, c_sub, c_div = (col(x) for x in WAYS[way])
    st, bk, info = symbol(size=1000)
    letters, kas, ww = wordmark(S)
    sub, sw = subtitle(round(S * 0.30))
    lb = union(letters, kas).bounds          # wordmark bounds (y down, baseline 0)
    items = []
    if kind == "symbol":
        b = union(st, bk).bounds
        items = [(st, c_st), (bk, c_pg)]
        box = b
        X = (b[2] - b[0]) * FULL["t"] / 1000 * 1.0  # not used
    elif kind == "wordmark":
        items = [(letters, c_wm), (kas, c_ks)]
        box = lb
    elif kind == "horizontal":
        body_h = -lb[1]                       # ascender height of «ورد»
        sym_w = S * 1.62
        sc = sym_w / 1000
        b = union(st, bk).bounds
        sym_h = (b[3] - b[1]) * sc
        # symbol: optically centred on the letter body (baseline .. top of dal)
        sy = -body_h / 2 - sym_h / 2 - b[1] * sc + S * 0.02
        x = 0.0
        items.append((transform(sub, 1, x, 0), c_sub))
        x += sw + S * 0.26
        div_h = S * 0.78
        items.append((polygon([(x, -div_h * 0.8), (x + S * 0.016, -div_h * 0.8), (x + S * 0.016, div_h * 0.2),
                               (x, div_h * 0.2)]), c_div))
        x += S * 0.016 + S * 0.26
        items.append((transform(letters, 1, x - lb[0], 0), c_wm))
        items.append((transform(kas, 1, x - lb[0], 0), c_ks))
        x += (lb[2] - lb[0]) + S * 0.40
        items.append((transform(st, sc, x - b[0] * sc, sy), c_st))
        items.append((transform(bk, sc, x - b[0] * sc, sy), c_pg))
        allp = union(*[p for p, _ in items])
        box = allp.bounds
    elif kind == "vertical":
        sym_w = (lb[2] - lb[0]) * 1.55
        sc = sym_w / 1000
        b = union(st, bk).bounds
        cx = 0.0
        sym_h = (b[3] - b[1]) * sc
        y_sym = 0.0
        items.append((transform(st, sc, cx - (b[0] + b[2]) / 2 * sc, y_sym - b[1] * sc), c_st))
        items.append((transform(bk, sc, cx - (b[0] + b[2]) / 2 * sc, y_sym - b[1] * sc), c_pg))
        base = sym_h + S * 0.30 - lb[1]
        wx = cx - (lb[0] + lb[2]) / 2
        items.append((transform(letters, 1, wx, base), c_wm))
        items.append((transform(kas, 1, wx, base), c_ks))
        sb = sub.bounds
        sub_base = base + lb[3] + S * 0.16 - sb[1]
        items.append((transform(sub, 1, cx - (sb[0] + sb[2]) / 2, sub_base), c_sub))
        box = union(*[p for p, _ in items]).bounds
    else:
        raise ValueError(kind)
    if kind in ("symbol",):
        pass
    x0, y0, x1, y1 = box
    # clear space unit X = the height of the kasra board's long side (≈ 0.17 S) for type lockups;
    # for the symbol alone X = one board width (t)
    if pad is None:
        pad = (FULL["t"] * (1000 / max(1, 1000))) if kind == "symbol" else S * 0.17
    W, H = (x1 - x0) + 2 * pad, (y1 - y0) + 2 * pad
    tx, ty = pad - x0, pad - y0
    body = "".join(f'<path d="{to_d(transform(p, 1, tx, ty))}" fill="{c}"/>' for p, c in items)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.1f} {H:.1f}" width="{W:.1f}" height="{H:.1f}">'
           f'<title>وِرد | القرآن الكريم</title>{body}</svg>')
    return svg, W, H


# ------------------------------------------------------------------ icons
def icon_svg(size=1024, small=False, bg="mushaf-green", c_st="ivory", c_pg="matte-gold", width_frac=0.60,
             oy_frac=0.012, rounded=None, transparent=False):
    st, bk, _ = symbol(small=small, size=1000)
    b = union(st, bk).bounds
    s = size * width_frac / (b[2] - b[0])
    dx = size / 2 - (b[0] + b[2]) / 2 * s
    dy = size / 2 - (b[1] + b[3]) / 2 * s + size * oy_frac
    st2, bk2 = transform(st, s, dx, dy), transform(bk, s, dx, dy)
    r = f' rx="{rounded * size:.2f}"' if rounded else ""
    back = "" if transparent else f'<rect width="{size}" height="{size}"{r} fill="{col(bg)}"/>'
    if rounded == 0.5:
        back = "" if transparent else f'<circle cx="{size/2}" cy="{size/2}" r="{size/2}" fill="{col(bg)}"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
            f'{back}<path d="{to_d(st2)}" fill="{col(c_st)}"/><path d="{to_d(bk2)}" fill="{col(c_pg)}"/></svg>'), (st2, bk2)
