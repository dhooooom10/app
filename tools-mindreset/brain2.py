"""Round 3b: refined brain marks."""
import math, os
import pathops
from brain_sketch import circle, rect, union, diff, d_of, icon
from marks import INK, TEAL, PURPLE, PEARL, DEEP_TEAL, DEEP_PURPLE, LIFTED
HERE = os.path.dirname(os.path.abspath(__file__))


def path_from_d(cmds):
    """cmds: list of ('M',x,y) ('C',x1,y1,x2,y2,x,y) ('Z',)"""
    p = pathops.Path(); pen = p.getPen()
    for c in cmds:
        if c[0] == "M": pen.moveTo(c[1:3])
        elif c[0] == "L": pen.lineTo(c[1:3])
        elif c[0] == "C": pen.curveTo(c[1:3], c[3:5], c[5:7])
        elif c[0] == "Z": pen.closePath()
    return p


def stroke_band(pts, w):
    """A polyline thickened into a band (for cutting fissures)."""
    bands = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        a = math.atan2(y1 - y0, x1 - x0); nx, ny = -math.sin(a) * w / 2, math.cos(a) * w / 2
        p = pathops.Path(); pen = p.getPen()
        pen.moveTo((x0 + nx, y0 + ny)); pen.lineTo((x1 + nx, y1 + ny)); pen.lineTo((x1 - nx, y1 - ny)); pen.lineTo((x0 - nx, y0 - ny)); pen.closePath()
        bands.append(p); bands.append(circle(x1, y1, w / 2))
    bands.append(circle(*pts[0], w / 2))
    return union(bands)


def bez(p0, p1, p2, p3, n=24):
    return [tuple((1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t**2*c + t**3*d for a, b, c, d in zip(p0, p1, p2, p3)) for t in [i/n for i in range(n+1)]]


SIDE = [("M", 20, 62), ("C", 10, 56, 8, 42, 14, 33), ("C", 20, 22, 32, 15, 46, 16), ("C", 60, 11, 76, 15, 84, 27),
        ("C", 92, 37, 92, 51, 85, 58), ("C", 82, 62, 79, 64, 75, 64),
        ("C", 81, 69, 79, 80, 69, 80), ("C", 63, 80, 59, 77, 58, 72),
        ("C", 51, 77, 38, 78, 31, 71), ("C", 27, 67, 24, 64, 20, 62), ("Z",)]


def side_five(c=TEAL, land=None, gap=3.4, offset=(4, 5), rot=0):
    body = path_from_d(SIDE)
    lateral = bez((14, 56), (30, 50), (44, 60), (66, 52))           # frontal/temporal split
    central = bez((50, 14), (46, 28), (54, 36), (46, 54))           # frontal | parietal
    occip = bez((76, 18), (70, 34), (76, 44), (68, 56))             # parietal | occipital
    cereb = bez((56, 70), (64, 64), (72, 66), (80, 62))             # temporal-occipital | cerebellum
    cuts = union([stroke_band(lateral, gap), stroke_band(central, gap), stroke_band(occip, gap), stroke_band(cereb, gap)])
    pieces = diff(body, cuts)
    if land is None:
        return f'<path d="{d_of(pieces)}" fill="{c}"/>'
    # separate the cerebellum piece and draw it shifted (landing)
    below = path_from_d([("M", 50, 62), ("L", 100, 55), ("L", 100, 100), ("L", 50, 100), ("Z",)])
    cb = pathops.Path(); pathops.intersection([pieces], [below], cb.getPen())
    rest = diff(pieces, below)
    return (f'<path d="{d_of(rest)}" fill="{c}"/>'
            f'<path d="{d_of(cb)}" fill="{land}" transform="translate({offset[0]} {offset[1]}) rotate({rot} 70 72)"/>')


def side_outline_disc(c=TEAL, disc=PEARL, sw=7.5):
    body = path_from_d(SIDE)
    lateral = "M18 55 C30 50 40 58 58 53"
    return (f'<path d="{d_of(body)}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<path d="M52 18 C48 28 54 34 48 44" fill="none" stroke="{c}" stroke-width="{sw*.85}" stroke-linecap="round"/>'
            f'<circle cx="44" cy="63" r="8.5" fill="{disc}"/>')


def top_view(fill=TEAL, disc=PEARL, ground=INK, folds=True, gap=7, disc_y=70, disc_r=9):
    """Two hemispheres seen from above; the disc rests at the base of the fissure between them."""
    def half(sign):
        cx = 50 + sign * 20
        parts = [circle(50 + sign * 18, 25, 13), circle(50 + sign * 25, 42, 14), circle(50 + sign * 24, 60, 14),
                 circle(50 + sign * 16, 74, 11), rect(min(50, 50 + sign * 26), 22, 26, 54)]
        return union(parts)
    body = union([half(-1), half(1)])
    cut = union([rect(50 - gap / 2, 4, gap, disc_y - 4), circle(50, disc_y, disc_r + 4)])
    shape = diff(body, cut)
    if folds:
        f = []
        for s in (-1, 1):
            f.append(stroke_band(bez((50 + s * 10, 36), (50 + s * 18, 30), (50 + s * 22, 44), (50 + s * 32, 40)), 3.2))
            f.append(stroke_band(bez((50 + s * 9, 56), (50 + s * 18, 52), (50 + s * 22, 64), (50 + s * 30, 60)), 3.2))
        shape = diff(shape, union(f))
    return f'<path d="{d_of(shape)}" fill="{fill}"/><circle cx="50" cy="{disc_y}" r="{disc_r}" fill="{disc}"/>'


def top_outline(stroke=PURPLE, node=PEARL, sw=7):
    def half(sign):
        return union([circle(50 + sign * 18, 25, 13), circle(50 + sign * 25, 42, 14), circle(50 + sign * 24, 60, 14),
                       circle(50 + sign * 16, 74, 11), rect(min(50 - sign * 4, 50 + sign * 26), 22, 22, 54)])
    l, r = half(-1), half(1)
    return (f'<path d="{d_of(l)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" transform="translate(-2 0)"/>'
            f'<path d="{d_of(r)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" transform="translate(2 0)"/>'
            f'<circle cx="50" cy="50" r="9" fill="{node}"/>')


VARIANTS = [
    ("T1 top view, folds, disc at rest", top_view(), DEEP_TEAL),
    ("T2 top view, no folds", top_view(folds=False), DEEP_TEAL),
    ("T3 top view purple, lit centre", top_view(PURPLE, PEARL, folds=True, disc_y=52, disc_r=9), DEEP_PURPLE),
    ("T4 top outline + node", top_outline(), DEEP_PURPLE),
    ("S1 side, five pieces", side_five(), DEEP_TEAL),
    ("S2 side, last piece landing", side_five(PURPLE, TEAL, offset=(5, 6), rot=12), LIFTED),
    ("S3 side outline + disc", side_outline_disc(), DEEP_TEAL),
    ("S4 side five, pearl", side_five(PEARL), DEEP_TEAL),
]

if __name__ == "__main__":
    cells = "".join(f'<div class="c"><svg viewBox="0 0 100 100" width="170" height="170">{inner}</svg>'
                    f'<div class="row">{icon(inner, 64, bg)}{icon(inner, 29, bg)}{icon(inner, 20, bg)}</div><p>{n}</p></div>'
                    for n, inner, bg in VARIANTS)
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;font:14px Inter,sans-serif;color:#cfd6e4;padding:20px}}
.g{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}} .c{{background:{INK};border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:12px;align-items:center;background:#3A4459;border-radius:8px;padding:8px 12px;margin-top:6px}} p{{margin:8px 0 0;text-align:center}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
    open(os.path.join(HERE, "sketches", "brain2.html"), "w").write(html)
