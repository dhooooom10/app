"""The three exploratory symbols of «صرفي» on a 1000-unit grid (y down).

Each mark returns a dict of layers {"main": Path, "accent": Path} so the same geometry can be
coloured, reversed or flattened to one colour (mono / themed icon).
"""
import os
import sys

import pathops

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geom import arc_cubics, circle, diff, inter, polygon, stroked, transform, union  # noqa: E402

ROUND = pathops.LineCap.ROUND_CAP
BUTT = pathops.LineCap.BUTT_CAP


def _arc(p, cx, cy, r, a0, a1, move=False):
    segs = arc_cubics(cx, cy, r, a0, a1)
    if move:
        p.moveTo(*segs[0][0])
    for _, c1, c2, e in segs:
        p.cubicTo(*c1, *c2, *e)


# ------------------------------------------------------------------ A · عين الصاد
# The loop of «ص» drawn as a calm stadium ring (a budget ring that fills), the tail of «ص»
# sweeping under it as the baseline of the month. The accent arc = how much of the budget is used.


def mark_A(w=88, r=146, lx=520, rx=700, cy=400, bowl_r=178, bowl_cx=342, tip=60, end_deg=62, gap=24):
    top, bot = cy - r, cy + r

    def ring(p):
        p.moveTo(lx, top)
        p.lineTo(rx, top)
        _arc(p, rx, cy, r, -90, 90)
        p.lineTo(lx, bot)
        _arc(p, lx, cy, r, 90, 270)
        p.close()

    def bowl(p):
        # from the ring's bottom line, down and round to the left, finishing with an upward tip
        p.moveTo(lx + 10, bot)
        p.lineTo(bowl_cx + bowl_r, bot)
        _arc(p, bowl_cx, bot, bowl_r, 0, 180)
        p.lineTo(bowl_cx - bowl_r, bot - tip)

    main = union(stroked(ring, w), stroked(bowl, w, cap=ROUND))

    # accent = the "used" part of the ring: from the top-left, clockwise over the right end
    def used(p):
        p.moveTo(lx + 24, top)
        p.lineTo(rx, top)
        _arc(p, rx, cy, r, -90, end_deg)

    acc = stroked(used, w, cap=ROUND)
    cut = stroked(used, w + 2 * gap, cap=ROUND)
    main = diff(main, cut)
    return {"main": main, "accent": acc}


# ------------------------------------------------------------------ B · الكفّتان
# A disc cut along a level line: what comes in (upper half) and what goes out (lower half)
# shift apart yet keep exactly the same weight. Reads as a balance and, quietly, as an S.
def mark_B(R=330, g=60, d=96, cx=500, cy=500):
    disc = circle(cx, cy, R)
    top = inter(disc, polygon([(0, 0), (1000, 0), (1000, cy - g / 2), (0, cy - g / 2)]))
    bot = inter(disc, polygon([(0, cy + g / 2), (1000, cy + g / 2), (1000, 1000), (0, 1000)]))
    return {"main": transform(top, 1, d, 0), "accent": transform(bot, 1, -d, 0)}


# ------------------------------------------------------------------ C · نقطة الفاء
# The «ف» of صرفي as one calm line: a small loop (where the riyal is spent), a long baseline
# (the month) that lifts at its end, and the dot above — the one thing you always know: where you are.
def mark_C(w=94, hx=660, hy=430, hr=118, base=None, left=170, lift_r=120, dot_r=64, dot_gap=58):
    base = hy + hr if base is None else base

    def line(p):
        # head loop, starting at its bottom and going round, then along the baseline to the left
        _arc(p, hx, hy, hr, 90, 450, move=True)
        p.lineTo(left + lift_r, base)
        _arc(p, left + lift_r, base - lift_r, lift_r, 90, 180)

    main = stroked(line, w, cap=ROUND)
    dot = circle(hx, hy - hr - w / 2 - dot_gap - dot_r, dot_r)
    return {"main": main, "accent": dot}


MARKS = {"A": mark_A, "B": mark_B, "C": mark_C}
