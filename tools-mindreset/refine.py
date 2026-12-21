"""Round 1: geometry variants of the three short-listed symbols."""
import math, os
from sketch import P, arc, INK, FG
HERE = os.path.dirname(os.path.abspath(__file__))
TEAL, PEARL, PURPLE = "#37D8C9", "#F5F2E9", "#B688FE"


def still(sw, R, dr, gap, c1=TEAL, c2=PEARL):
    inner = R - sw / 2
    cy = 50 + inner - gap - dr
    return (f'<circle cx="50" cy="50" r="{R}" fill="none" stroke="{c1}" stroke-width="{sw}"/>'
            f'<circle cx="50" cy="{cy:.2f}" r="{dr}" fill="{c2}"/>')


def wave_m(h1, h2, foot, sw=10, c=PURPLE):
    """Lowercase m: stem, arch of radius h1, stem, arch radius h2, then a curve into a flat line."""
    base = 80
    x0 = 50 - (2 * h1 + 2 * h2 + foot) / 2
    top1 = base - 2.2 * h1
    x1 = x0 + 2 * h1
    top2 = base - 1.6 * h2 - 10
    x2 = x1 + 2 * h2
    d = (f"M{x0} {base} V{top1 + h1} A{h1} {h1} 0 0 1 {x1} {top1 + h1} V{top2 + h2} "
         f"A{h2} {h2} 0 0 1 {x2} {top2 + h2} V{base - 8} Q{x2} {base} {x2 + 8} {base} H{x2 + foot}")
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'


def wave_sine(c=PURPLE, sw=10):
    """Continuous arches (no stems on the right): m whose humps decay into a line."""
    d = "M14 80 V48 A14 14 0 0 1 42 48 V62 A9 9 0 0 1 60 62 Q60 80 78 80 H88"
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'


def wave_open(c=PURPLE, sw=10):
    """m where the second hump is lower and the last stroke runs out flat at mid height."""
    d = "M16 80 V44 A13 13 0 0 1 42 44 V80 M42 58 A10 10 0 0 1 62 58 V66 Q62 72 68 72 H86"
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'


def wave_three(c=PURPLE, sw=9):
    """Three decaying arches, the last one barely a ripple, then still."""
    d = "M12 78 V46 A12 12 0 0 1 36 46 V58 A9 9 0 0 1 54 58 V68 A5 5 0 0 1 64 68 V72 Q64 78 70 78 H88"
    return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'


def tumble(style, c_ghost=PURPLE, c_end=TEAL, n=3, size=30, rots=(36, 18, 0)):
    out = []
    pos = [(28, 30), (45, 46), (64, 64)] if n == 3 else [(34, 34), (62, 62)]
    for i, ((x, y), rot) in enumerate(zip(pos, rots)):
        last = i == n - 1
        s = size
        if last:
            out.append(f'<rect x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}" rx="{s*.26}" fill="{c_end}"/>')
        elif style == "outline":
            sw = 3.5 + 2 * i
            out.append(f'<rect x="{x-s/2+sw/2}" y="{y-s/2+sw/2}" width="{s-sw}" height="{s-sw}" rx="{s*.26-sw/2}" fill="none" stroke="{c_ghost}" stroke-width="{sw}" transform="rotate({rot} {x} {y})"/>')
        else:
            out.append(f'<rect x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}" rx="{s*.26}" fill="{c_ghost}" opacity="{.35 + .3*i}" transform="rotate({rot} {x} {y})"/>')
    return "".join(out)


def tumble_land(c_ghost=PURPLE, c_end=TEAL):
    """Block falls on a vertical path and lands on a ground line."""
    out = [f'<rect x="33" y="12" width="26" height="26" rx="7" fill="none" stroke="{c_ghost}" stroke-width="4" transform="rotate(30 46 25)"/>',
           f'<rect x="35" y="64" width="30" height="30" rx="8" fill="{c_end}" transform="translate(0 -10)"/>']
    return "".join(out)


VARIANTS = {
    "A Still point": [
        ("A1 sw10 disc10 gap4", still(10, 35, 10, 4)), ("A2 sw9 disc12 gap4", still(9, 36, 12, 4)),
        ("A3 sw12 disc11 gap3", still(12, 35, 11, 3)), ("A4 touching", still(10, 35, 11, 0)),
        ("A5 mono teal", still(10, 35, 11, 4, TEAL, TEAL)), ("A6 thin ring big disc", still(7, 36, 14, 5)),
    ],
    "B Wave m": [
        ("B1", wave_m(14, 9, 18)), ("B2", wave_sine()), ("B3", wave_open()), ("B4 three ripples", wave_three()),
        ("B5", wave_m(15, 10, 12, sw=11)), ("B6 pearl", wave_sine(c=PEARL)),
    ],
    "C Falls into place": [
        ("C1 outline ghosts", tumble("outline")), ("C2 tint ghosts", tumble("tint")),
        ("C3 two steps", tumble("outline", n=2, size=36, rots=(28, 0))), ("C4 land", tumble_land()),
        ("C5 outline 45/22", tumble("outline", rots=(45, 22, 0))), ("C6 mono", tumble("outline", TEAL, TEAL)),
    ],
}


def icon(inner, size, bg=INK):
    return (f'<svg viewBox="0 0 100 100" width="{size}" height="{size}"><rect width="100" height="100" rx="22.4" fill="{bg}"/>'
            f'<g transform="translate(19 19) scale(.62)">{inner}</g></svg>')


rows = []
for group, items in VARIANTS.items():
    cells = "".join(f'<div class="c"><svg viewBox="0 0 100 100" width="150" height="150">{inner}</svg>'
                    f'<div class="row">{icon(inner, 60)}{icon(inner, 29)}{icon(inner, 20)}</div><p>{name}</p></div>' for name, inner in items)
    rows.append(f'<h2>{group}</h2><div class="g">{cells}</div>')
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
body{{margin:0;background:#070b12;font:14px Inter,sans-serif;color:#cfd6e4;padding:10px 24px}} h2{{margin:14px 0 8px;font-weight:600}}
.g{{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}}
.c{{background:{INK};border-radius:12px;padding:12px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:10px;align-items:center;background:#1b2436;border-radius:8px;padding:8px;margin-top:6px}} p{{margin:8px 0 0}}</style></head>
<body>{"".join(rows)}</body></html>'''
open(os.path.join(HERE, "sketches", "refine.html"), "w").write(html)
