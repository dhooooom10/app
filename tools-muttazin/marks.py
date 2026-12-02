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


# ================================================================== round 2 — budget vs spending
def _rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    p = pathops.Path()
    p.moveTo(x + r, y)
    p.lineTo(x + w - r, y)
    _arc(p, x + w - r, y + r, r, -90, 0)
    p.lineTo(x + w, y + h - r)
    _arc(p, x + w - r, y + h - r, r, 0, 90)
    p.lineTo(x + r, y + h)
    _arc(p, x + r, y + h - r, r, 90, 180)
    p.lineTo(x, y + r)
    _arc(p, x + r, y + r, r, 180, 270)
    p.close()
    return p


# ------------------------------------------------------------------ D · المعادلة
# Budget (top bar) over spending (bottom bar, shorter): an "=" that is honest about the gap.
# What's left is not a bar but a single dot — the riyals still yours. RTL: bars start on the right.
def mark_D(W=700, h=200, gap=96, spent=0.56, dot_gap=64):
    x0, y0 = 150, 500 - h - gap / 2
    budget = _rrect(x0, y0, W, h, h / 2)
    sw = W * spent
    spend = _rrect(x0 + W - sw, y0 + h + gap, sw, h, h / 2)
    dot = circle(x0 + W - sw - dot_gap - h / 2, y0 + h + gap + h / 2, h / 2)
    return {"main": union(budget, dot), "accent": spend}


# ------------------------------------------------------------------ E · خريطة الصرف
# A treemap: one month's money divided into category blocks of honest, unequal sizes.
# The accent block is the one you're watching this month.
def mark_E(S=720, g=46, r=58):
    x0 = y0 = (1000 - S) / 2
    big_w = S * 0.54
    a = _rrect(x0 + S - big_w, y0, big_w, S, r)                       # largest, right (first in RTL)
    lw = S - big_w - g
    top_h = S * 0.56
    b = _rrect(x0, y0, lw, top_h, r)
    sm_y = y0 + top_h + g
    sm_h = S - top_h - g
    sw = (lw - g) * 0.5
    c = _rrect(x0 + lw - sw, sm_y, sw, sm_h, r * 0.8)
    d = _rrect(x0, sm_y, lw - g - sw, sm_h, r * 0.7)
    return {"main": union(a, b, c), "accent": d}


# ------------------------------------------------------------------ F · أطوار الشهر
# The month's budget as a full ring; inside, what remains waxes and wanes like the moon between
# one payday and the next. The goal is simple: never let it go dark before the month ends.
def mark_F(R=340, ring=62, inset=40, phase=0.40):
    cx = cy = 500
    outer = circle(cx, cy, R)
    hole = circle(cx, cy, R - ring)
    rim = diff(outer, hole)
    ri = R - ring - inset
    inner = circle(cx, cy, ri)
    shadow = circle(cx - ri * 2 * phase, cy, ri)   # offset disc eats the spent part (left = later in RTL)
    remain = diff(inner, shadow)
    return {"main": rim, "accent": remain}


MARKS.update({"D": mark_D, "E": mark_E, "F": mark_F})


# ================================================================== round 3 — market-aligned
def mark_H(w=150, lx=470, rx=700, cy=380, r=120, bcx=318, br=185, tip=40):
    """Heavy «ص» monogram: the flat loop of ṣād (a wide slot counter) with its bowl sweeping under
    to the left in one confident stroke."""
    bot = cy + r

    def ring(p):
        p.moveTo(lx, cy - r)
        p.lineTo(rx, cy - r)
        _arc(p, rx, cy, r, -90, 90)
        p.lineTo(lx, bot)
        _arc(p, lx, cy, r, 90, 270)
        p.close()

    def bowl(p):
        p.moveTo(lx + 20, bot)
        p.lineTo(bcx + br, bot)
        _arc(p, bcx, bot, br, 0, 180)
        p.lineTo(bcx - br, bot - tip)

    return {"main": union(stroked(ring, w), stroked(bowl, w, cap=ROUND)), "accent": pathops.Path()}


def mark_I(sa=500, sb=380, ov=210, r=None):
    """Two glass tiles. The larger (top-right, read first in RTL) is what comes in; the smaller
    (bottom-left) is what goes out — spending sits inside income's reach, never bigger than it.
    The overlap is the part you control."""
    ra = sa * 0.25 if r is None else r
    rb = sb * 0.25 if r is None else r
    # place A top-right, B bottom-left, overlapping by `ov` on both axes; centre the pair in 1000
    W = sa + sb - ov
    x0 = (1000 - W) / 2
    y0 = (1000 - W) / 2
    a = _rrect(x0 + W - sa, y0, sa, sa, ra)
    b = _rrect(x0, y0 + W - sb, sb, sb, rb)
    return {"a": a, "b": b, "ov": inter(a, b)}
