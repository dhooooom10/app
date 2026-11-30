"""Shared helpers for the ARTmimi identity: fonts, text->path with bounds, svg wrappers."""
import os, functools
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from textpath import _load, glyph_runs

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "artmimi-brand"))
FONTS = os.path.join(ROOT, "_src", "fonts")
def F(name): return os.path.join(FONTS, name + ".ttf")

def text(s, font, size, x0=0.0, y0=0.0, tracking=0.0, features=None):
    """Return (d, advance, bbox) for shaped text. Baseline at y0. bbox=(x1,y1,x2,y2) svg coords."""
    fnt, tt, gs, upem = _load(F(font))
    runs, adv = glyph_runs(s, F(font), size, tracking, features)
    parts = []; bb = [1e9, 1e9, -1e9, -1e9]
    for name, gx, gy, sc in runs:
        m = (sc, 0, 0, -sc, x0 + gx, y0 + gy)
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, m)); parts.append(pen.getCommands())
        bp = BoundsPen(gs); gs[name].draw(TransformPen(bp, m))
        if bp.bounds:
            a, b, c, d = bp.bounds
            bb = [min(bb[0], a), min(bb[1], b), max(bb[2], c), max(bb[3], d)]
    return " ".join(p for p in parts if p), adv, tuple(bb)

def union(*bbs):
    bbs = [b for b in bbs if b]
    return (min(b[0] for b in bbs), min(b[1] for b in bbs), max(b[2] for b in bbs), max(b[3] for b in bbs))

def svg(body, vb, w=None, h=None, bg=None):
    x, y, W, H = vb
    rect = f'<rect x="{x}" y="{y}" width="{W}" height="{H}" fill="{bg}"/>' if bg else ""
    wh = f' width="{w}" height="{h}"' if w else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:.2f} {y:.2f} {W:.2f} {H:.2f}"{wh}>{rect}{body}</svg>'

def save(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8").write(content)
