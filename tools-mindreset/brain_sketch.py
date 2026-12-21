"""Round 3 (client asked for a brain in the logo): brain marks that keep the 'reset' idea.
No head profile, no coloured dots, no blob. Shapes are unions of circles (skia-pathops), so outlines are clean."""
import math, os
import pathops
from fontTools.pens.svgPathPen import SVGPathPen
from marks import INK, TEAL, PURPLE, PEARL, DEEP_TEAL, DEEP_PURPLE, LIFTED, squircle_path
HERE = os.path.dirname(os.path.abspath(__file__))
K = 0.5523


def circle(cx, cy, r):
    p = pathops.Path(); pen = p.getPen()
    pen.moveTo((cx + r, cy))
    for i in range(4):
        a0, a1 = i * math.pi / 2, (i + 1) * math.pi / 2
        x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
        x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
        c0 = (x0 - K * r * math.sin(a0), y0 + K * r * math.cos(a0))
        c1 = (x1 + K * r * math.sin(a1), y1 - K * r * math.cos(a1))
        pen.curveTo(c0, c1, (x1, y1))
    pen.closePath()
    return p


def rect(x, y, w, h):
    p = pathops.Path(); pen = p.getPen()
    pen.moveTo((x, y)); pen.lineTo((x + w, y)); pen.lineTo((x + w, y + h)); pen.lineTo((x, y + h)); pen.closePath()
    return p


def union(paths):
    out = pathops.Path()
    pathops.union(paths, out.getPen())
    return out


def diff(a, b):
    out = pathops.Path()
    pathops.difference([a], [b], out.getPen())
    return out


def d_of(path):
    pen = SVGPathPen(None, ntos=lambda v: f"{v:.2f}")
    path.draw(pen)
    return pen.getCommands()


# Side-view brain silhouette (facing left), built from lobes; cerebellum kept, no brainstem.
LOBES = [(30, 42, 17), (47, 33, 18), (65, 36, 17), (78, 50, 14), (24, 58, 15), (44, 60, 16), (62, 58, 15)]
CEREB = (73, 67, 10)


def side_brain():
    return union([circle(*c) for c in LOBES] + [circle(*CEREB)])


def still_mind(stroke=TEAL, disc=PEARL, sw=8):
    """Brain outline as one closed loop, the disc at rest in its lowest hollow."""
    d = d_of(side_brain())
    return (f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<circle cx="46" cy="58" r="10" fill="{disc}"/>')


def still_mind_fold(stroke=TEAL, disc=PEARL, sw=8):
    d = d_of(side_brain())
    return (f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<path d="M30 46 C38 38 52 40 56 30" fill="none" stroke="{stroke}" stroke-width="{sw*.8}" stroke-linecap="round"/>'
            f'<circle cx="50" cy="60" r="9" fill="{disc}"/>')


def solid_still(fill=TEAL, ground=INK, disc=PEARL):
    """Solid brain with a hollow at its base where the disc rests."""
    body = side_brain()
    hollow = circle(46, 58, 14)
    d = d_of(diff(body, hollow))
    return f'<path d="{d}" fill="{fill}"/><circle cx="46" cy="58" r="9.5" fill="{disc}"/>'


def hemispheres(fill=PURPLE, node=PEARL, ground=INK):
    """Top view: two mirrored halves, the connection between them lit."""
    left = union([circle(32, 30, 14), circle(26, 48, 15), circle(32, 66, 14), circle(40, 50, 10), rect(36, 22, 9, 56)])
    right = union([circle(68, 30, 14), circle(74, 48, 15), circle(68, 66, 14), circle(60, 50, 10), rect(55, 22, 9, 56)])
    cut = rect(45, 10, 10, 80)
    l, r = d_of(diff(left, cut)), d_of(diff(right, cut))
    return (f'<path d="{l}" fill="{fill}"/><path d="{r}" fill="{fill}"/>'
            f'<circle cx="50" cy="56" r="11" fill="{ground}"/><circle cx="50" cy="56" r="7.5" fill="{node}"/>')


def hemispheres_line(stroke=PURPLE, node=PEARL, ground=INK, sw=7.5):
    left = union([circle(32, 30, 14), circle(26, 48, 15), circle(32, 66, 14), rect(32, 16, 12, 64)])
    right = union([circle(68, 30, 14), circle(74, 48, 15), circle(68, 66, 14), rect(56, 16, 12, 64)])
    l, r = d_of(left), d_of(right)
    return (f'<path d="{l}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<path d="{r}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<circle cx="50" cy="50" r="9" fill="{node}"/>')


def five_lobes(c1=PURPLE, c2=TEAL, ground=INK, offset=True):
    """Side silhouette cut into five lobes by fissures; the last lobe lands into place."""
    body = side_brain()
    gaps = []
    for (x0, y0, x1, y1) in [(40, 10, 34, 92), (56, 10, 60, 92), (8, 54, 66, 48)]:
        ang = math.atan2(y1 - y0, x1 - x0)
        w = 3.2
        p = pathops.Path(); pen = p.getPen()
        nx, ny = -math.sin(ang) * w, math.cos(ang) * w
        pen.moveTo((x0 + nx, y0 + ny)); pen.lineTo((x1 + nx, y1 + ny)); pen.lineTo((x1 - nx, y1 - ny)); pen.lineTo((x0 - nx, y0 - ny)); pen.closePath()
        gaps.append(p)
    cut = union(gaps)
    pieces = diff(body, cut)
    d = d_of(pieces)
    return f'<path d="{d}" fill="{c1}"/>'


def scallop_ring(stroke=TEAL, disc=PEARL, sw=8):
    """Front view: the top of the loop is folded like a brain, the bottom is a calm arc."""
    top = union([circle(26, 46, 13), circle(40, 33, 13), circle(60, 33, 13), circle(74, 46, 13), circle(50, 56, 32)])
    d = d_of(top)
    return (f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<circle cx="50" cy="70" r="9.5" fill="{disc}"/>')


VARIANTS = [
    ("R1 Still mind — brain loop + resting disc", still_mind(), DEEP_TEAL),
    ("R2 Still mind + one fold", still_mind_fold(), DEEP_TEAL),
    ("R3 Solid brain, disc in its hollow", solid_still(), DEEP_TEAL),
    ("R4 Scalloped loop — folds above, calm below", scallop_ring(), DEEP_TEAL),
    ("R5 Two hemispheres, lit connection", hemispheres(ground=DEEP_PURPLE), DEEP_PURPLE),
    ("R6 Hemispheres outline + node", hemispheres_line(), DEEP_PURPLE),
    ("R7 Five lobes", five_lobes(), LIFTED),
]


def icon(inner, s, bg, k=0.68):
    off = (1 - k) / 2 * 100
    return (f'<svg viewBox="0 0 100 100" width="{s}" height="{s}"><path d="{squircle_path(100)}" fill="{bg}"/>'
            f'<g transform="translate({off} {off}) scale({k})">{inner}</g></svg>')


if __name__ == "__main__":
    cells = "".join(f'<div class="c"><svg viewBox="0 0 100 100" width="170" height="170">{inner}</svg>'
                    f'<div class="row">{icon(inner, 64, bg)}{icon(inner, 29, bg)}{icon(inner, 20, bg)}</div><p>{n}</p></div>'
                    for n, inner, bg in VARIANTS)
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;font:14px Inter,sans-serif;color:#cfd6e4;padding:20px}}
.g{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}} .c{{background:{INK};border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:12px;align-items:center;background:#3A4459;border-radius:8px;padding:8px 12px;margin-top:6px}} p{{margin:8px 0 0;text-align:center}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
    os.makedirs(os.path.join(HERE, "sketches"), exist_ok=True)
    open(os.path.join(HERE, "sketches", "brain.html"), "w").write(html)
