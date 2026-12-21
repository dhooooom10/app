"""Round 4 sketches: the logo IS a brain (client: "it doesn't need a head, its shape should be a brain").

Round 2 (D/E/F) used a brain silhouette but no folds, so it read as a cloud, a burger or a cracked egg.
Here the anatomy carries recognition: cerebrum with folds (sulci), cerebellum, brainstem.
Each variant adds one idea on top of a brain that reads as a brain first.

    python3 tools-mindreset/brain4.py   ->  tools-mindreset/sketches/brain4.png
"""
import json
import math
import re
import os
import subprocess

import pathops

from brain_sketch import circle, d_of, diff, icon, union
from brains import bez
from marks import DEEP_PURPLE, DEEP_TEAL, INK, LIFTED, PEARL, PURPLE, TEAL, AMBER

HERE = os.path.dirname(os.path.abspath(__file__))


def groove(pts, w):
    """A band of width w along pts with round ends, as ONE simple polygon (no boolean union, so no slivers)."""
    n = len(pts)
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        x0, y0 = pts[max(0, i - 1)]
        x1, y1 = pts[min(n - 1, i + 1)]
        a = math.atan2(y1 - y0, x1 - x0)
        nx, ny = -math.sin(a) * w / 2, math.cos(a) * w / 2
        left.append((x + nx, y + ny)); right.append((x - nx, y - ny))

    def cap(c, a_from):
        return [(c[0] + w / 2 * math.cos(a_from - math.pi * k / 12), c[1] + w / 2 * math.sin(a_from - math.pi * k / 12)) for k in range(1, 12)]

    a_end = math.atan2(pts[-1][1] - pts[-2][1], pts[-1][0] - pts[-2][0])
    a_start = math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0])
    poly = left + cap(pts[-1], a_end + math.pi / 2) + list(reversed(right)) + cap(pts[0], a_start - math.pi / 2)
    p = pathops.Path(); pen = p.getPen()
    pen.moveTo(poly[0])
    for q in poly[1:]:
        pen.lineTo(q)
    pen.closePath()
    return ccw(p)


def ccw(p):
    """pathops.union concatenates its inputs under the nonzero rule, so a clockwise and a counter-clockwise
    contour cancel where they overlap. Every shape here is made counter-clockwise before any boolean."""
    if p.clockwise:
        p.reverse()
    return p


def smooth_closed(pts, tension=1.0):
    """Closed Catmull-Rom spline through pts, as a pathops Path of cubics."""
    p = pathops.Path(); pen = p.getPen()
    n = len(pts)
    pen.moveTo(pts[0])
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6 * tension, p1[1] + (p2[1] - p0[1]) / 6 * tension)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6 * tension, p2[1] - (p3[1] - p1[1]) / 6 * tension)
        pen.curveTo(c1, c2, p2)
    pen.closePath()
    return ccw(p)


def smooth_open_d(pts, tension=1.0):
    """Open Catmull-Rom spline through pts, as an SVG path d (for stroked line marks)."""
    d = f"M{pts[0][0]:.2f} {pts[0][1]:.2f}"
    n = len(pts)
    for i in range(n - 1):
        p0 = pts[max(0, i - 1)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(n - 1, i + 2)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6 * tension, p1[1] + (p2[1] - p0[1]) / 6 * tension)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6 * tension, p2[1] - (p3[1] - p1[1]) / 6 * tension)
        d += f" C{c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {p2[0]:.2f} {p2[1]:.2f}"
    return d


# ── Side view, frontal lobe on the left ────────────────────────────────────
CEREBRUM = [(7, 44), (10, 30), (19, 19), (32, 12), (47, 9), (62, 10), (75, 15), (86, 24), (93, 36), (94, 49),
            (89, 58), (79, 62), (66, 63), (56, 65), (47, 70), (36, 72), (26, 69), (19, 62), (15, 56), (9, 52)]
CEREBELLUM = [(63, 66), (70, 61), (81, 60), (90, 63), (92, 70), (85, 77), (73, 78), (65, 73)]
STEM = bez((59, 60), (60, 70), (60.5, 80), (58.5, 89))

SULCI = [   # (points, width scale): mixed directions, most open to the edge, so the outline reads as lobes
    (bez((11, 57), (28, 49), (44, 57), (58, 41)), 1.0),   # lateral, hooks up at the back
    (bez((54, 7), (46, 17), (58, 27), (49, 38)), 1.0),    # central
    (bez((37, 8), (31, 17), (41, 24), (33, 33)), 1.0),    # frontal, from the top
    (bez((6, 37), (16, 33), (18, 43), (27, 42)), 1.0),    # frontal, from the front edge
    (bez((72, 11), (64, 20), (76, 26), (68, 36)), 1.0),   # parietal, from the top
    (bez((95, 45), (86, 43), (86, 53), (77, 53)), 1.0),   # occipital, from the back
    (bez((25, 64), (33, 58), (41, 66), (50, 60)), 1.0),   # temporal, floating
]
CEREB_LINES = [bez((67, 70), (73, 67), (81, 71), (91, 67)), bez((70, 75), (76, 72), (82, 75), (88, 73))]
GROOVE = 3.6


def side_body():
    stem = groove(STEM, 8)
    return union([smooth_closed(CEREBRUM), smooth_closed(CEREBELLUM), stem])


def side_cuts(sulci=SULCI, w=GROOVE, cereb=True):
    cuts = [groove(p, w * k) for p, k in sulci]
    # separate cerebellum and stem from the cerebrum
    cuts.append(groove(bez((67.5, 64.5), (74, 63.2), (83, 63.4), (95, 60)), w * 0.9))
    if cereb:
        cuts += [groove(p, w * 0.8) for p in CEREB_LINES]
    return union(cuts)


BODY = side_body()


def side_solid(fill=TEAL, sulci=SULCI, w=GROOVE, cereb=True):
    return f'<path d="{d_of(diff(BODY, side_cuts(sulci, w, cereb)))}" fill="{fill}"/>'


def side_spark(fill=TEAL, spark=AMBER, at=(24, 31), r=6.5):
    """Solid brain; one spot in the frontal lobe is lit (a ring of ground around a dot)."""
    body = diff(BODY, union([side_cuts(), circle(*at, r + 3.2)]))
    return f'<path d="{d_of(body)}" fill="{fill}"/><circle cx="{at[0]}" cy="{at[1]}" r="{r}" fill="{spark}"/>'


# calming: folds tangled at the back, smoothing out toward the front
CALM_SULCI = [
    (bez((10, 57), (25, 53), (40, 53), (55, 47)), 1.0),                     # lateral: almost straight
    (bez((8, 33), (18, 33), (26, 32), (34, 31)), 1.0),                      # frontal: straight
    (bez((14, 44), (24, 43), (34, 43), (42, 42)), 1.0),                     # frontal: straight
    (bez((52, 6), (46, 18), (56, 27), (48, 39)), 1.0),                      # central: wavy
    (bez((71, 10), (62, 18), (78, 24), (66, 35)), 1.0),                     # parietal: wavier
    (bez((58, 37), (64, 29), (72, 45), (83, 33)), 1.0),
    (bez((96, 46), (85, 42), (88, 56), (76, 51)), 1.0),
    (bez((25, 63), (34, 61), (42, 62), (52, 59)), 1.0),                     # temporal: calm
]


# ── Top view, two hemispheres ──────────────────────────────────────────────
HEMI = [(47, 8), (36, 7), (25, 11), (16, 20), (11, 33), (10, 48), (12, 63), (18, 77), (28, 87), (39, 92), (47, 92)]
TOP_SULCI = [
    (bez((47, 22), (38, 20), (36, 28), (26, 26)), 1.0),
    (bez((10, 36), (18, 38), (22, 33), (30, 37)), 1.0),
    (bez((47, 44), (38, 42), (34, 50), (24, 47)), 1.0),
    (bez((11, 58), (19, 56), (23, 62), (32, 60)), 1.0),
    (bez((47, 70), (39, 68), (35, 76), (26, 73)), 1.0),
    (bez((19, 82), (25, 80), (30, 86), (36, 84)), 1.0),
]


def _mirror(pts):
    return [(100 - x, y) for x, y in pts]


def top_hemi(sign, sulci=TOP_SULCI, w=GROOVE):
    pts = HEMI if sign < 0 else list(reversed(_mirror(HEMI)))
    shape = smooth_closed(pts)
    cuts = union([groove(p if sign < 0 else _mirror(p), w * k) for p, k in sulci])
    return diff(shape, cuts)


def top_two(left=PURPLE, right=TEAL):
    return f'<path d="{d_of(top_hemi(-1))}" fill="{left}"/><path d="{d_of(top_hemi(1))}" fill="{right}"/>'


# ── Line versions ──────────────────────────────────────────────────────────
def side_line(stroke=TEAL, folds_c=None, sw=6.0):
    """Outline brain with folds as lines (stroked). folds_c: a second colour for the folds."""
    outline = d_of(union([smooth_closed(CEREBRUM), smooth_closed(CEREBELLUM)]))
    folds = "".join(f'<path d="{smooth_open_d(p[::8] + [p[-1]])}"/>' for p, _ in SULCI[:6])
    folds += f'<path d="{smooth_open_d(CEREB_LINES[0][::8] + [CEREB_LINES[0][-1]])}"/>'
    stem = smooth_open_d([(59.5, 68), (60, 78), (58.5, 89)])
    fc = folds_c or stroke
    cid = "bl" + re.sub(r"[^0-9A-Za-z]", "", f"{stroke}{fc}{sw}")
    # folds are clipped to the brain and drawn under the outline, so their ends tuck under it
    return (f'<defs><clipPath id="{cid}"><path d="{outline}"/></clipPath></defs>'
            f'<g fill="none" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">'
            f'<g stroke="{fc}" clip-path="url(#{cid})">{folds}</g>'
            f'<path d="{outline}" stroke="{stroke}"/><path d="{stem}" stroke="{stroke}"/></g>')


# One line: the outline of the whole brain (cerebrum, cerebellum, stem) drawn as a single stroke that
# folds inward to make the sulci, open only at the foot of the stem.
LINE_OUTLINE = [(55, 92), (55.5, 74), (52, 68.5), (44, 71), (34, 72), (25, 69), (18, 62), (14, 56), (8, 51), (6.5, 43),
                (9, 31), (18, 19.5), (31, 12), (46, 9), (61, 9.5), (75, 14.5), (86, 23), (93, 35.5), (94.5, 48),
                (91, 58), (92, 66), (87, 74.5), (77, 78), (67.5, 76), (63.5, 73), (63, 92)]
# (near point, depth, axis angle in degrees (0 = right, 90 = down) or None for the inward normal, bend)
FOLDS = [
    ((14, 56), 40, -16, -3),     # lateral sulcus, long, rising toward the back
    ((53, 9), 24, 100, 4),       # central sulcus
    ((33, 11.5), 18, 75, -3),    # frontal, from the top
    ((7.5, 37), 16, 8, 3),       # frontal, from the front
    ((74, 14), 18, 120, 3),      # parietal
    ((94, 46), 17, 182, -3),     # occipital
    ((89.5, 70.5), 13, 196, 0),  # cerebellum
]
FOLD_GAP = 8.0


def _dense(pts, step=0.5):
    """Sample an open Catmull-Rom spline through pts at ~step spacing."""
    out = []
    n = len(pts)
    for i in range(n - 1):
        p0 = pts[max(0, i - 1)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(n - 1, i + 2)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        seg = math.dist(p1, p2)
        k = max(2, int(seg / step))
        for j in range(k):
            t = j / k
            out.append(tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d
                             for a, b, c, d in zip(p1, c1, c2, p2)))
    out.append(pts[-1])
    return out


def _inside(pt, poly):
    x, y = pt; c = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > y) != (y1 > y) and x < (x1 - x0) * (y - y0) / (y1 - y0) + x0:
            c = not c
    return c


def _chaikin(pts, it=2):
    for _ in range(it):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            out += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        out.append(pts[-1])
        pts = out
    return pts


def one_line_pts(folds=FOLDS, gap=FOLD_GAP):
    line = _dense(LINE_OUTLINE)
    poly = line[:]
    # process folds from the end of the line backwards so indices stay valid
    plan = []
    for (near, depth, ang, bend) in folds:
        i = min(range(len(line)), key=lambda k: math.dist(line[k], near))
        plan.append((i, depth, ang, bend))
    for i, depth, ang, bend in sorted(plan, reverse=True):
        P = line[i]
        tx, ty = line[min(i + 2, len(line) - 1)][0] - line[max(i - 2, 0)][0], line[min(i + 2, len(line) - 1)][1] - line[max(i - 2, 0)][1]
        tl = math.hypot(tx, ty); tx, ty = tx / tl, ty / tl
        if ang is None:
            nx, ny = -ty, tx
            if not _inside((P[0] + nx * 2, P[1] + ny * 2), poly):
                nx, ny = -nx, -ny
        else:
            nx, ny = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        px, py = -ny, nx                                  # perpendicular to the fold axis
        if px * tx + py * ty < 0:                         # legs ordered along the line direction
            px, py = -px, -py
        # cut the outline where the fold opens
        j0 = i; j1 = i
        while j0 > 0 and math.dist(line[j0], P) < gap / 2: j0 -= 1
        while j1 < len(line) - 1 and math.dist(line[j1], P) < gap / 2: j1 += 1
        m = 24
        axis = [(P[0] + nx * depth * t + px * bend * math.sin(math.pi * t), P[1] + ny * depth * t + py * bend * math.sin(math.pi * t))
                for t in [k / m for k in range(m + 1)]]
        def ramp(k):   # 0 at the opening, 1 once the leg is parallel to the axis
            t = k / m
            return 1.0 if t >= 0.4 else (t / 0.4) ** 2 * (3 - 2 * t / 0.4)
        A0, B0 = line[j0], line[j1]
        legA = [(A0[0] + (x - px * gap / 2 - A0[0]) * ramp(k), A0[1] + (y - py * gap / 2 - A0[1]) * ramp(k)) for k, (x, y) in enumerate(axis)]
        legB = [(B0[0] + (x + px * gap / 2 - B0[0]) * ramp(k), B0[1] + (y + py * gap / 2 - B0[1]) * ramp(k)) for k, (x, y) in enumerate(axis)]
        tip = axis[-1]
        a0 = math.atan2(-py, -px)
        turn = [(tip[0] + gap / 2 * math.cos(a0 + math.pi * k / 10 * (1 if (nx * py - ny * px) > 0 else -1)),
                 tip[1] + gap / 2 * math.sin(a0 + math.pi * k / 10 * (1 if (nx * py - ny * px) > 0 else -1))) for k in range(1, 10)]
        line = line[:j0] + legA + turn + list(reversed(legB)) + line[j1 + 1:]
    return _chaikin(line, 2)


def one_line(stroke=TEAL, sw=4.6):
    pts = one_line_pts()
    d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def side_lit(fill=TEAL, light=PEARL, which=0, w_cut=5.2, w_light=2.4):
    """Solid brain; one fold (the lateral sulcus by default) is a lit path instead of a dark groove."""
    sulci = [(p, (w_cut / GROOVE) if i == which else k) for i, (p, k) in enumerate(SULCI)]
    p = SULCI[which][0]
    d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in p)
    return (side_solid(fill, sulci) +
            f'<path d="{d}" fill="none" stroke="{light}" stroke-width="{w_light}" stroke-linecap="round"/>')


VARIANTS = [
    ("G1 side, carved folds", side_solid(), DEEP_TEAL),
    ("G5 side, lit path (pearl)", side_lit(), DEEP_TEAL),
    ("G6 side, lit path (amber)", side_lit(light=AMBER), DEEP_TEAL),
    ("G4 side, pearl on navy", side_solid(PEARL), LIFTED),
    ("H1 top, two hemispheres", top_two(), INK),
    ("H2 top, one colour", top_two(PURPLE, PURPLE), DEEP_PURPLE),
    ("I1 line brain", side_line(PEARL, TEAL), DEEP_PURPLE),
    ("I3 line brain, one colour", side_line(PEARL), DEEP_PURPLE),
]

if __name__ == "__main__":
    cells = "".join(
        f'<div class="c"><svg viewBox="0 0 100 100" width="190" height="190">{inner}</svg>'
        f'<div class="row">{icon(inner, 64, bg)}{icon(inner, 40, bg)}{icon(inner, 29, bg)}{icon(inner, 20, bg)}</div><p>{n}</p></div>'
        for n, inner, bg in VARIANTS)
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;font:14px sans-serif;color:#cfd6e4;padding:20px}}
.g{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}} .c{{background:{INK};border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:12px;align-items:center;background:#3A4459;border-radius:8px;padding:8px 12px;margin-top:6px}} p{{margin:8px 0 0;text-align:center}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
    src = os.path.join(HERE, "sketches", "brain4.html")
    open(src, "w").write(html)
    subprocess.run(["node", os.path.join(HERE, "render.js"), src, os.path.join(HERE, "sketches", "brain4.png"), "1200", "760"], check=True)
    print("ok")
