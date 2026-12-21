"""Round 3c: one brain treatment per direction."""
import math, os
from brain_sketch import circle, rect, union, diff, d_of, icon
from brain2 import path_from_d, SIDE
from marks import INK, TEAL, PURPLE, PEARL, DEEP_TEAL, DEEP_PURPLE, LIFTED
HERE = os.path.dirname(os.path.abspath(__file__))
SIDE_D = d_of(path_from_d(SIDE))


def a_outline(c=TEAL, disc=PEARL, sw=8, sulcus=False, disc_xy=(46, 62), r=9.5):
    s = f'<path d="M52 17 C47 29 55 35 48 46" fill="none" stroke="{c}" stroke-width="{sw*.8}" stroke-linecap="round"/>' if sulcus else ""
    return (f'<path d="{SIDE_D}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linejoin="round"/>{s}'
            f'<circle cx="{disc_xy[0]}" cy="{disc_xy[1]}" r="{r}" fill="{disc}"/>')


def hemis(sign, inset=4):
    return union([circle(50 + sign * 18, 26, 13), circle(50 + sign * 25, 43, 14), circle(50 + sign * 24, 60, 14),
                  circle(50 + sign * 15, 74, 11), rect(min(50 + sign * inset, 50 + sign * 26), 24, 26 - inset, 52)])


def b_solid(fill=PURPLE, node=PEARL, ground=DEEP_PURPLE, gap=7):
    body = union([hemis(-1, 0), hemis(1, 0)])
    shape = diff(body, union([rect(50 - gap / 2, 0, gap, 100), circle(50, 50, 13)]))
    return f'<path d="{d_of(shape)}" fill="{fill}"/><circle cx="50" cy="50" r="8.5" fill="{node}"/>'


def b_outline(stroke=PURPLE, node=PEARL, sw=7):
    l, r = hemis(-1), hemis(1)
    return (f'<path d="{d_of(l)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<path d="{d_of(r)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>'
            f'<path d="M46 50 H54" stroke="{stroke}" stroke-width="{sw}"/><circle cx="50" cy="50" r="7.5" fill="{node}"/>')


def wave(y, amp, x0=4, x1=96, cycles=3.2, n=80):
    pts = []
    for i in range(n + 1):
        t = i / n
        x = x0 + (x1 - x0) * t
        pts.append(f"{x:.2f},{y - amp * math.sin(2 * math.pi * cycles * t):.2f}")
    return "M" + " L".join(pts)


def c_waves(fill=TEAL, ground=LIFTED, lines=((30, 5.5), (44, 3.2), (57, 1.2), (69, 0)), sw=4.2):
    cid = f"clip{abs(hash((fill, ground, lines))) % 10**6}"
    w = "".join(f'<path d="{wave(y, a)}" fill="none" stroke="{ground}" stroke-width="{sw}" stroke-linecap="round"/>' for y, a in lines)
    return (f'<defs><clipPath id="{cid}"><path d="{SIDE_D}"/></clipPath></defs>'
            f'<path d="{SIDE_D}" fill="{fill}"/><g clip-path="url(#{cid})">{w}</g>')


def c_waves_line(stroke=TEAL, sw=6):
    cid = "clipL"
    w = "".join(f'<path d="{wave(y, a)}" fill="none" stroke="{stroke}" stroke-width="{sw*.8}" stroke-linecap="round"/>' for y, a in ((34, 5), (50, 2.4), (64, 0)))
    return (f'<defs><clipPath id="{cid}"><path d="{SIDE_D}"/></clipPath></defs>'
            f'<path d="{SIDE_D}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/><g clip-path="url(#{cid})">{w}</g>')


VARIANTS = [
    ("A1 brain loop + disc at rest", a_outline(), DEEP_TEAL),
    ("A2 + central fold", a_outline(sulcus=True, disc_xy=(44, 63)), DEEP_TEAL),
    ("A3 heavier loop", a_outline(sw=10, r=10.5, disc_xy=(45, 61)), DEEP_TEAL),
    ("B1 hemispheres solid, lit centre", b_solid(), DEEP_PURPLE),
    ("B2 hemispheres line, lit bridge", b_outline(), DEEP_PURPLE),
    ("C1 waves settle (4)", c_waves(), LIFTED),
    ("C2 waves settle (3, bolder)", c_waves(lines=((32, 6), (50, 2.6), (66, 0)), sw=5.5), LIFTED),
    ("C3 line brain, waves settle", c_waves_line(), LIFTED),
]

if __name__ == "__main__":
    cells = "".join(f'<div class="c"><svg viewBox="0 0 100 100" width="170" height="170">{inner.replace(LIFTED, INK) if bg == LIFTED else inner}</svg>'
                    f'<div class="row">{icon(inner, 64, bg)}{icon(inner, 29, bg)}{icon(inner, 20, bg)}</div><p>{n}</p></div>'
                    for n, inner, bg in VARIANTS)
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>body{{margin:0;background:#070b12;font:14px Inter,sans-serif;color:#cfd6e4;padding:20px}}
.g{{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}} .c{{background:{INK};border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:12px;align-items:center;background:#3A4459;border-radius:8px;padding:8px 12px;margin-top:6px}} p{{margin:8px 0 0;text-align:center}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
    open(os.path.join(HERE, "sketches", "brain3.html"), "w").write(html)
