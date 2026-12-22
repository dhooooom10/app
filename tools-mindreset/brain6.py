"""Round 5 (client, with a reference: a line-art brain seen from above): the five strokes as a TOP-VIEW brain.

Reference traits: two hemispheres, lobed outer edge, folds curling in from the edge, a clear midline, symmetric.
The five strokes keep the ring's colours, and four of them keep their quadrant:

    pearl (deep)   upper-left edge      teal (focus)    upper-right edge
    coral (speed)  lower-left edge      purple (memory) lower-right edge
    blue  (logic)  the midline between the hemispheres (in the ring it sits at the bottom)

Each edge stroke curls inward once, as a fold, so the mark reads as a brain and not a cloud.

    python3 tools-mindreset/brain6.py   ->  tools-mindreset/sketches/brain6.png
"""
import math
import os
import subprocess

from brain5 import ORDER, SKILL_DARK, SKILL_LIGHT, d_of_pts, resample, ring_strokes, spline
from brain_sketch import icon
from marks import INK

HERE = os.path.dirname(os.path.abspath(__file__))


RX, RY = 37.5, 44.0


def on_ellipse(s, rx=None, ry=None, cx=50.0, cy=50.0):
    rx, ry = rx or RX, ry or RY
    phi = math.radians(-90 - 180 * s)
    return (cx + rx * math.cos(phi), cy + ry * math.sin(phi))


def left_edge(valleys, bulge=0.3):
    """Lobed outer edge of the LEFT hemisphere through valley positions (s from 0 at the top of the midline to 1 at
    the bottom). Each lobe is a circular arc between two valleys, bulging outward by bulge x chord, so the valleys
    are crisp notches, as in a drawn brain."""
    out = []
    for a, b in zip(valleys, valleys[1:]):
        p, q = on_ellipse(a), on_ellipse(b)
        mx, my = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2
        cx_, cy_ = q[0] - p[0], q[1] - p[1]
        c = math.hypot(cx_, cy_)
        nx, ny = cy_ / c, -cx_ / c                       # outward normal (away from the centre)
        if nx * (mx - 50) + ny * (my - 50) < 0:
            nx, ny = -nx, -ny
        h = bulge * c
        R = (c * c / 4 + h * h) / (2 * h)
        oc = (mx - nx * (R - h), my - ny * (R - h))       # arc centre
        a0 = math.atan2(p[1] - oc[1], p[0] - oc[0])
        a1 = math.atan2(q[1] - oc[1], q[0] - oc[0])
        # sweep through the crest (mx + nx*h, my + ny*h)
        da = (a1 - a0) % (2 * math.pi)
        crest = math.atan2(my + ny * h - oc[1], mx + nx * h - oc[0])
        if (crest - a0) % (2 * math.pi) > da:
            da -= 2 * math.pi
        n = 24
        pts = [(oc[0] + R * math.cos(a0 + da * i / n), oc[1] + R * math.sin(a0 + da * i / n)) for i in range(n + 1)]
        out += pts if not out else pts[1:]
    return out


def mirror(pts):
    return [(100 - x, y) for x, y in pts]


def hook(e, toward, length, r, side, sweep=180, steps=36):
    """From edge point e: straight in toward `toward` for `length`, then a round turn of `sweep` degrees with
    centre-line radius r to the given side (+1 = clockwise on screen, -1 = anticlockwise). r is kept above the
    stroke's half-width plus a gap, so the hook stays open at every size."""
    dx, dy = toward[0] - e[0], toward[1] - e[1]
    L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
    nx, ny = (-uy, ux) if side > 0 else (uy, -ux)
    out = [(e[0] + ux * length * i / 12, e[1] + uy * length * i / 12) for i in range(13)]
    p = out[-1]
    c = (p[0] + nx * r, p[1] + ny * r)
    a0 = math.atan2(p[1] - c[1], p[0] - c[0])
    for i in range(1, steps + 1):
        a = a0 + side * math.radians(sweep) * i / steps
        out.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a)))
    return out


def tail_excluded(path, length):
    """path without its last `length` units (the part a hook grows out of)."""
    acc = 0
    for i in range(len(path) - 1, 0, -1):
        acc += math.dist(path[i], path[i - 1])
        if acc >= length:
            return path[:i]
    return path[:1]


def clear_end(path, avoid, sep):
    """Drop points from the end of path until its end cap clears every point in avoid by sep (centre to centre)."""
    while len(path) > 2 and min(math.dist(path[-1], q) for q in avoid) < sep:
        path = path[:-1]
    return path


# valley positions: the pearl hook leaves the edge at its last valley, coral starts at its first one; the stretch
# between them is the visible gap, at least 6 units like every other gap in the mark (checked in __main__)
PEARL_V = [0.07, 0.207, 0.343, 0.48]
CORAL_V = [0.59, 0.725, 0.86]


def top_strokes(sw=8.0, gap=6.0, bulge=0.3, r=6.5, side_len=9.0, back_len=6.0, back_r=5.5, back_sweep=170,
                mid=(16, 84), pv=None, cv=None):
    """pearl runs down the upper-left edge and hooks in and up at the side (a frontal fold); coral runs down the
    lower-left edge and hooks up and toward the midline at the back (an occipital fold). Mirrored: teal, purple.
    blue is the midline, kept one clear gap from every fold."""
    sep = sw + gap
    up = left_edge(pv or PEARL_V, bulge)
    pearl = up + hook(up[-1], (up[-1][0] + 10, up[-1][1] - 1.5), side_len, r, -1)[1:]
    pearl = clear_end(pearl, tail_excluded(up, 16), sep)
    lo = left_edge(cv or CORAL_V, bulge)
    e = lo[-1]
    coral = lo + hook(e, (e[0], e[1] - 10), back_len, back_r, +1, back_sweep)[1:]
    coral = clear_end(coral, tail_excluded(lo, 16), sep)
    half = 50 - sep / 2                                        # clear of the mirrored stroke on the other side
    coral = [p for p in coral if p[0] <= half] if coral[-1][0] > half else coral
    blue = spline([(50, mid[0]), (50, 50), (50, mid[1])], 24)
    side = pearl + coral
    ok = [min(math.dist(p, q) for q in side + mirror(side)) >= sep for p in blue]
    c = len(blue) // 2
    i, j = c, c
    while i > 0 and ok[i - 1]:
        i -= 1
    while j < len(blue) - 1 and ok[j + 1]:
        j += 1
    blue = blue[i:j + 1]
    return {"deep": pearl, "speed": coral, "focus": mirror(pearl), "memory": mirror(coral), "logic": blue}


def gaps(segs, sw):
    ks = list(segs)
    return {f"{a}|{b}": round(min(math.dist(p, q) for p in segs[a] for q in segs[b]) - sw, 2)
            for i, a in enumerate(ks) for b in ks[i + 1:]}


def top_brain(colors=None, sw=8.0, **kw):
    colors = colors or SKILL_DARK
    segs = top_strokes(sw=sw, **kw)
    return "".join(f'<path d="{d_of_pts(segs[k])}" fill="none" stroke="{colors[k]}" stroke-width="{sw}" '
                   f'stroke-linecap="round" stroke-linejoin="round"/>' for k in ORDER)


def morph(t, colors=None, sw=8.0):
    """Frame t (0 = the app's ring, 1 = the top-view brain). Each stroke is matched to its ring arc in the
    direction that travels least, and eased on its own, so they settle one after another."""
    colors = colors or SKILL_DARK
    A, B = ring_strokes(sw, 6.0), top_strokes(sw=sw)
    out = ""
    for i, k in enumerate(ORDER):
        u = min(1, max(0, (t - i * 0.08) / 0.68))
        u = u * u * (3 - 2 * u)
        a, b = resample(A[k]), resample(B[k])
        rb = list(reversed(b))
        if sum(math.dist(p, q) for p, q in zip(a, rb)) < sum(math.dist(p, q) for p, q in zip(a, b)):
            b = rb
        pts = [(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u) for (x0, y0), (x1, y1) in zip(a, b)]
        out += (f'<path d="{d_of_pts(pts)}" fill="none" stroke="{colors[k]}" stroke-width="{sw}" '
                f'stroke-linecap="round" stroke-linejoin="round"/>')
    return out


VARIANTS = [
    ("K dark", top_brain(), INK),
    ("K stroke 9", top_brain(sw=9, gap=6.5), INK),
    ("K stroke 7", top_brain(sw=7, gap=6), INK),
    ("K on the icon field", top_brain(), "#192437"),
    ("K light", top_brain(SKILL_LIGHT), "#F8F6F1"),
    ("K white", top_brain({k: "#fff" for k in ORDER}), "#3a3a3a"),
]

if __name__ == "__main__":
    for sw, gap in ((8, 6), (7, 6), (9, 6.5)):
        g = gaps(top_strokes(sw=sw, gap=gap), sw)
        assert min(g.values()) >= 5.95, (sw, g)          # visible gap of at least 6 between any two strokes
    cells = "".join(
        f'<div class="c" style="background:{bg}"><svg viewBox="0 0 100 100" width="200" height="200">{inner}</svg>'
        f'<div class="row">{icon(inner, 64, "#192437")}{icon(inner, 40, "#192437")}'
        f'{icon(inner, 29, "#192437")}{icon(inner, 20, "#192437")}</div><p>{n}</p></div>'
        for n, inner, bg in VARIANTS)
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;font:14px sans-serif;color:#cfd6e4;padding:20px}}
.g{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}} .c{{border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:12px;align-items:center;background:#3A4459;border-radius:8px;padding:8px 12px;margin-top:6px}} p{{margin:8px 0 0;text-align:center;color:#9aa6ba}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
    src = os.path.join(HERE, "sketches", "brain6.html")
    open(src, "w").write(html)
    subprocess.run(["node", os.path.join(HERE, "render.js"), src, os.path.join(HERE, "sketches", "brain6.png"), "1000", "800"], check=True)
    frames = "".join(f'<div class="f"><svg viewBox="-4 -4 108 108" width="250" height="250">{morph(t)}</svg><p>{lab}</p></div>'
                     for t, lab in [(0, "الشعار الحالي"), (0.3, ""), (0.55, ""), (0.8, ""), (1, "الشعار الجديد")])
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;padding:30px 30px 20px;font:600 18px sans-serif;color:#cfd6e4}}
.s{{display:flex;direction:rtl;justify-content:space-between;background:{INK};border-radius:22px;padding:30px 36px 18px}} .f{{display:flex;flex-direction:column;align-items:center}} p{{height:24px;margin:10px 0 0}}</style></head>
<body><div class="s">{frames}</div></body></html>'''
    src = os.path.join(HERE, "sketches", "brain6-morph.html")
    open(src, "w").write(html)
    subprocess.run(["node", os.path.join(HERE, "render.js"), src, os.path.join(HERE, "sketches", "brain6-morph.png"), "1600", "370", "--scale=2"], check=True)
    print("ok")
