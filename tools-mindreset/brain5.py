"""Round 4 (client: "the idea: these same lines, but in the shape of a brain").

The app's current mark (src/ui/Brand.tsx, BrandRing) is five round-capped strokes on a ring, one per skill,
clockwise from the top: focus (teal), memory (purple), logic (blue), speed (coral), deep focus (pearl).
Here the same five strokes, same colours, same positions around the centre, trace a brain instead of a circle:

    pearl  (deep)   front-top of the frontal lobe          teal   (focus)  top and back of the crown
    coral  (speed)  front of the brain, hooking inward     purple (memory) back of the brain and the cerebellum
                    as the lateral sulcus                  blue   (logic)  underside of the temporal lobe and the brainstem

    python3 tools-mindreset/brain5.py   ->  tools-mindreset/sketches/brain5.png
"""
import math
import os
import subprocess

from brain_sketch import icon
from marks import INK

HERE = os.path.dirname(os.path.abspath(__file__))

# the app's skill colours (palette.generated.ts), dark and light schemes
# Mark colours = the app's markColors(): focus is the primary (Neural Teal), the others their skill colour.
SKILL_DARK = dict(focus="#37D8C9", memory="#BF9BFE", logic="#71BFFF", speed="#FD9A73", deep="#E7DDC8")
SKILL_LIGHT = dict(focus="#02736E", memory="#7444B4", logic="#1666AA", speed="#A4512E", deep="#6A5742")
ORDER = ["focus", "memory", "logic", "speed", "deep"]


def spline(pts, n=14):
    """Open Catmull-Rom spline through pts, sampled densely."""
    out = []
    m = len(pts)
    for i in range(m - 1):
        p0 = pts[max(0, i - 1)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(m - 1, i + 2)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        for j in range(n):
            t = j / n
            out.append(tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d
                             for a, b, c, d in zip(p1, c1, c2, p2)))
    out.append(pts[-1])
    return out


def trim(pts, a, b):
    """Cut length a from the start and b from the end of a polyline."""
    def cut(p, L):
        acc = 0
        for i in range(1, len(p)):
            d = math.dist(p[i - 1], p[i])
            if acc + d >= L:
                t = (L - acc) / d
                q = (p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t)
                return [q] + p[i:]
            acc += d
        return p[-1:]
    pts = cut(pts, a) if a else pts
    pts = list(reversed(cut(list(reversed(pts)), b))) if b else pts
    return pts


def d_of_pts(pts):
    return "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts)


# One closed outline of the brain (no stem), clockwise from the top, frontal lobe on the left.
OUTLINE = [(47, 9), (62, 9.5), (75, 14.5), (86, 23), (93, 35.5), (94.5, 48), (91, 58), (92.5, 66), (87, 74.5),
           (77, 78), (67, 75.5), (60, 71), (50, 70.5), (38, 72.5), (27, 69.5), (19.5, 63), (15, 56.5), (8.5, 51),
           (6.5, 42), (9, 30), (18, 19.5), (31, 12), (47, 9)]


def strokes(sw=10.0, gap=6.5, lateral=True, stem=True, outline=OUTLINE, hook_end=(52, 45)):
    """Five polylines. Boundaries between strokes are cut points on the outline; each side is trimmed by
    gap/2 + sw/2 so the visible gap equals `gap` whatever the stroke width (the app's rule)."""
    line = spline(outline, 18)

    def at(pt):
        i = min(range(len(line)), key=lambda k: math.dist(line[k], pt))
        return i

    # cut points (between strokes), clockwise from the top
    cuts = {"deep|focus": at((44, 9.4)), "focus|memory": at((91.5, 31)), "memory|logic": at((63, 73.5)),
            "logic|speed": at((17, 59.5)), "speed|deep": at((10.5, 27))}
    seq = [("focus", "deep|focus", "focus|memory"), ("memory", "focus|memory", "memory|logic"),
           ("logic", "memory|logic", "logic|speed"), ("speed", "logic|speed", "speed|deep"),
           ("deep", "speed|deep", "deep|focus")]
    t = gap / 2 + sw / 2
    out = {}
    for name, c0, c1 in seq:
        i0, i1 = cuts[c0], cuts[c1]
        seg = line[i0:i1 + 1] if i1 > i0 else line[i0:] + line[1:i1 + 1]
        out[name] = seg
    if stem:      # logic (blue): comes up the brainstem, then runs forward under the temporal lobe
        up = spline([(59.5, 91), (60, 81), (59, 73.5)], 18)
        seg = out["logic"]
        j = min(range(len(seg)), key=lambda k: math.dist(seg[k], (57, 71)))
        out["logic"] = up + spline([up[-1], (55, 70.5), seg[j]], 10)[1:] + seg[j + 1:]
        out["memory"] = trim(out["memory"], 0, 6)        # keep the cerebellum clear of the stem
    if lateral:   # speed (coral): one smooth stroke from the end of the lateral sulcus, out to the front, up the forehead
        hook = spline([hook_end, (40, 52.5), (27, 51.5), (17.5, 55), (10.5, 53.5), (7, 45.5), (7.6, 35.5), (10.5, 27)], 16)
        out["speed"] = hook
    for name in out:
        a = 0 if (name == "logic" and stem) or (name == "speed" and lateral) else t
        out[name] = trim(out[name], a, t)
    return out


def ring_brain(colors=None, sw=10.0, gap=6.5, **kw):
    colors = colors or SKILL_DARK
    segs = strokes(sw, gap, **kw)
    return "".join(f'<path d="{d_of_pts(segs[k])}" fill="none" stroke="{colors[k]}" stroke-width="{sw}" '
                   f'stroke-linecap="round" stroke-linejoin="round"/>' for k in ORDER)


def ring(colors=None, sw=13.5):
    """The app's current mark, for reference (same maths as BrandRing)."""
    colors = colors or SKILL_DARK
    r = (100 - sw) / 2 - 4
    gap = 12 + (sw / r) * (180 / math.pi)
    out = ""
    for i, k in enumerate(ORDER):
        a0 = math.radians(-90 + i * 72 + gap / 2); a1 = math.radians(-90 + (i + 1) * 72 - gap / 2)
        out += (f'<path d="M{50 + r * math.cos(a0):.2f} {50 + r * math.sin(a0):.2f} A{r:.2f} {r:.2f} 0 0 1 '
                f'{50 + r * math.cos(a1):.2f} {50 + r * math.sin(a1):.2f}" stroke="{colors[k]}" stroke-width="{sw}" '
                f'stroke-linecap="round" fill="none"/>')
    return out


def resample(pts, n=80):
    """n points evenly spaced along a polyline."""
    acc = [0.0]
    for p, q in zip(pts, pts[1:]):
        acc.append(acc[-1] + math.dist(p, q))
    out, j = [], 0
    for i in range(n):
        s = acc[-1] * i / (n - 1)
        while j < len(acc) - 2 and acc[j + 1] < s:
            j += 1
        d = acc[j + 1] - acc[j] or 1
        t = (s - acc[j]) / d
        out.append((pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t))
    return out


def ring_strokes(sw=10.0, gap=6.5, r=38.0, c=(50, 50)):
    """The ring as polylines, same visible-gap rule as BrandRing."""
    g = gap / r * 180 / math.pi + (sw / r) * (180 / math.pi)
    out = {}
    for i, k in enumerate(ORDER):
        a0, a1 = -90 + i * 72 + g / 2, -90 + (i + 1) * 72 - g / 2
        out[k] = [(c[0] + r * math.cos(math.radians(a0 + (a1 - a0) * j / 60)),
                   c[1] + r * math.sin(math.radians(a0 + (a1 - a0) * j / 60))) for j in range(61)]
    return out


def morph(t, colors=None, sw=10.0):
    """Frame t (0 = the app's ring, 1 = the brain). Eased per stroke, so they settle one after another."""
    colors = colors or SKILL_DARK
    A, B = ring_strokes(sw), strokes(sw)
    out = ""
    for i, k in enumerate(ORDER):
        u = min(1, max(0, (t - i * 0.08) / 0.68))
        u = u * u * (3 - 2 * u)
        a, b = resample(A[k]), resample(B[k])
        pts = [(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u) for (x0, y0), (x1, y1) in zip(a, b)]
        out += (f'<path d="{d_of_pts(pts)}" fill="none" stroke="{colors[k]}" stroke-width="{sw}" '
                f'stroke-linecap="round" stroke-linejoin="round"/>')
    return out


VARIANTS = [
    ("0 current ring (reference)", ring(), INK),
    ("K1 brain, stroke 9", ring_brain(sw=9, gap=6), INK),
    ("K2 brain, stroke 10 (chosen)", ring_brain(), INK),
    ("K3 brain, stroke 11", ring_brain(sw=11, gap=7), INK),
    ("K4 no lateral fold", ring_brain(lateral=False), INK),
    ("K5 no brainstem", ring_brain(stem=False), INK),
    ("K2 light", ring_brain(SKILL_LIGHT), "#F8F6F1"),
    ("K2 white", ring_brain({k: "#fff" for k in ORDER}), "#3a3a3a"),
]

if __name__ == "__main__":
    cells = "".join(
        f'<div class="c" style="background:{bg}"><svg viewBox="0 0 100 100" width="190" height="190">{inner}</svg>'
        f'<div class="row">{icon(inner, 64, bg if bg != INK else "#121B2B")}{icon(inner, 40, "#121B2B")}'
        f'{icon(inner, 29, "#121B2B")}{icon(inner, 20, "#121B2B")}</div><p>{n}</p></div>'
        for n, inner, bg in VARIANTS)
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;font:14px sans-serif;color:#cfd6e4;padding:20px}}
.g{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}} .c{{border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:12px;align-items:center;background:#3A4459;border-radius:8px;padding:8px 12px;margin-top:6px}} p{{margin:8px 0 0;text-align:center;color:#9aa6ba}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
    src = os.path.join(HERE, "sketches", "brain5.html")
    open(src, "w").write(html)
    subprocess.run(["node", os.path.join(HERE, "render.js"), src, os.path.join(HERE, "sketches", "brain5.png"), "1200", "760"], check=True)
    frames = "".join(f'<div class="f"><svg viewBox="-4 -4 108 108" width="250" height="250">{morph(t)}</svg><p>{lab}</p></div>'
                     for t, lab in [(0, "الشعار الحالي"), (0.3, ""), (0.55, ""), (0.8, ""), (1, "الشعار الجديد")])
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;padding:30px 30px 20px;font:600 18px sans-serif;color:#cfd6e4}}
.s{{display:flex;direction:rtl;justify-content:space-between;background:{INK};border-radius:22px;padding:30px 36px 18px}} .f{{display:flex;flex-direction:column;align-items:center}} p{{height:24px;margin:10px 0 0}}</style></head>
<body><div class="s">{frames}</div></body></html>'''
    src = os.path.join(HERE, "sketches", "brain5-morph.html")
    open(src, "w").write(html)
    subprocess.run(["node", os.path.join(HERE, "render.js"), src, os.path.join(HERE, "sketches", "brain5-morph.png"), "1600", "370", "--scale=2"], check=True)
    print("ok")
