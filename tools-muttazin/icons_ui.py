"""12 category icons for «متّزن» on a 24-unit grid, 1.75 stroke, round caps — the same rounded-tile
geometry as the symbol (corner radius ≈ ¼ of the shape). Each icon = an outline layer + one solid
"tile" accent, exported as fill-only SVG (currentColor + .accent).

python3 tools-muttazin/icons_ui.py
"""
import os
import sys

import pathops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from brand import ROOT  # noqa: E402
from geom import circle, to_d, union, stroked  # noqa: E402
from marks import _rrect, _arc  # noqa: E402

SW = 1.75
R = pathops.LineCap.ROUND_CAP
J = pathops.LineJoin.ROUND_JOIN


def _st(build):
    p = pathops.Path()
    build(p)
    p.stroke(SW, R, J, 4)
    p.convertConicsToQuads()
    p.simplify(fix_winding=True)
    return p


def line(*pts, close=False):
    def b(p):
        p.moveTo(*pts[0])
        for q in pts[1:]:
            p.lineTo(*q)
        if close:
            p.close()
    return _st(b)


def rr(x, y, w, h, r):
    q = _rrect(x, y, w, h, r)
    return _st(lambda p: q.draw(p.getPen()))


def arc(cx, cy, r, a0, a1):
    return _st(lambda p: _arc(p, cx, cy, r, a0, a1, move=True))


def ring(cx, cy, r):
    q = circle(cx, cy, r)
    return _st(lambda p: q.draw(p.getPen()))


def solid_rr(x, y, w, h, r):
    return _rrect(x, y, w, h, r)


ICONS = {
    "housing": ("سكن", lambda: (
        union(line((3, 11), (12, 3.8), (21, 11)), line((5.5, 9.6), (5.5, 17.5)), line((18.5, 9.6), (18.5, 17.5)),
              arc(8, 17.5, 2.5, 90, 180), arc(16, 17.5, 2.5, 0, 90), line((8, 20), (16, 20))),
        solid_rr(10, 13.2, 4, 6.8, 1.2))),
    "food": ("طعام وبقالة", lambda: (
        union(line((2.5, 4), (5, 4), (7.2, 15), (18, 15), (20.5, 7.2), (6, 7.2)), ring(8.6, 19.3, 1.4), ring(16.6, 19.3, 1.4)),
        solid_rr(10.3, 9.3, 4.2, 3.8, 1.1))),
    "dining": ("مطاعم ومقاهي", lambda: (
        union(rr(3.5, 9, 12.5, 11, 3.2), arc(16, 14, 2.6, -90, 90)),
        union(line((7.5, 3.5), (7.5, 6)), line((12, 3.5), (12, 6))) )),
    "transport": ("مواصلات", lambda: (
        union(rr(2.8, 10.2, 18.4, 7.2, 2.6), line((6, 10.2), (8, 5.8), (16, 5.8), (18, 10.2))),
        union(circle(7.4, 17.6, 2.1), circle(16.6, 17.6, 2.1)))),
    "bills": ("فواتير", lambda: (
        union(rr(5, 3, 14, 18, 3.2), line((8.6, 8), (15.4, 8)), line((8.6, 11.8), (12.6, 11.8))),
        solid_rr(12.6, 14.6, 3.8, 3.8, 1.1))),
    "shopping": ("تسوق", lambda: (
        union(rr(4, 8, 16, 13, 3.6), arc(12, 8, 3.8, 180, 360)),
        solid_rr(10, 12.6, 4, 4, 1.1))),
    "health": ("صحة", lambda: (
        rr(3.5, 3.5, 17, 17, 4.6),
        union(solid_rr(10.6, 7.2, 2.8, 9.6, 1.0), solid_rr(7.2, 10.6, 9.6, 2.8, 1.0)))),
    "entertainment": ("ترفيه", lambda: (
        union(rr(3, 6, 18, 12, 3.2), line((15, 8.2), (15, 9.4)), line((15, 11.4), (15, 12.6)), line((15, 14.6), (15, 15.8))),
        solid_rr(6.4, 10, 4.2, 4, 1.1))),
    "education": ("تعليم", lambda: (
        union(line((2.2, 9), (12, 4.6), (21.8, 9), (12, 13.4), close=True), line((6.6, 11.4), (6.6, 16), (12, 18.6), (17.4, 16), (17.4, 11.4)),
              line((21.8, 9), (21.8, 13.6))),
        circle(21.8, 15.4, 1.4))),
    "travel": ("سفر", lambda: (
        union(rr(3.8, 7, 16.4, 12.6, 3.4), rr(9, 3.6, 6, 3.4, 1.4), line((7.2, 19.6), (7.2, 21)), line((16.8, 19.6), (16.8, 21))),
        solid_rr(10.2, 11.3, 3.6, 4, 1.0))),
    "gifts": ("هدايا وصدقات", lambda: (
        union(rr(4.2, 10.4, 15.6, 10, 2.6), rr(3, 6.8, 18, 3.6, 1.4), line((12, 6.8), (12, 20.4)),
              arc(9.6, 5.3, 1.7, 60, 340), arc(14.4, 5.3, 1.7, 200, 480)),
        solid_rr(10.6, 4.6, 2.8, 2.6, 0.9))),
    "savings": ("ادخار وأهداف", lambda: (
        union(line((6, 3.2), (6, 20.8)), line((6, 4.2), (18.6, 4.2), (15.4, 8.2), (18.6, 12.2), (6, 12.2))),
        solid_rr(3.4, 19.2, 7.6, 2.4, 1.1))),
}


def icon_svg(main, acc, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">'
            f'<title>{title}</title><path d="{to_d(main, 2)}"/><path class="accent" d="{to_d(acc, 2)}"/></svg>')


def build():
    out = os.path.join(ROOT, "icons-ui")
    os.makedirs(out, exist_ok=True)
    items = []
    for i, (k, (ar, fn)) in enumerate(ICONS.items(), 1):
        main, acc = fn()
        svg = icon_svg(main, acc, ar)
        with open(os.path.join(out, f"{i:02d}-{k}.svg"), "w", encoding="utf-8") as f:
            f.write(svg)
        items.append((k, ar, svg))
    return items


if __name__ == "__main__":
    print(len(build()), "icons")
