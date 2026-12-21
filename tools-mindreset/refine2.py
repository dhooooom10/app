"""Round 2: B (letter / neural) variants and a tighter C."""
import os
from refine import wave_sine, icon, TEAL, PEARL, PURPLE, INK
HERE = os.path.dirname(os.path.abspath(__file__))


def node_m(curved=False, hollow=False, lit=None, sw=7, nr=8.5, w=64, top=24, base=78, valley=62, c=PURPLE):
    x0, x1 = 50 - w / 2, 50 + w / 2
    pts = [(x0, base), (x0, top), (50, valley), (x1, top), (x1, base)]
    if curved:
        d = (f"M{x0} {base} V{top} C{x0} {valley+6} {50-14} {valley} 50 {valley} "
             f"C{50+14} {valley} {x1} {valley+6} {x1} {top} V{base}")
    else:
        d = "M" + " L".join(f"{x} {y}" for x, y in pts)
    out = f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'
    for i, (x, y) in enumerate(pts):
        if lit is not None and i == lit:
            out += f'<circle cx="{x}" cy="{y}" r="{nr+3}" fill="{INK}"/><circle cx="{x}" cy="{y}" r="{nr+1}" fill="{PEARL}"/>'
        elif hollow:
            out += f'<circle cx="{x}" cy="{y}" r="{nr}" fill="{INK}" stroke="{c}" stroke-width="{sw*.8}"/>'
        else:
            out += f'<circle cx="{x}" cy="{y}" r="{nr}" fill="{c}"/>'
    return out


def node_m_three(c=PURPLE, lit=PEARL):
    """Only the three joints are nodes; the feet are plain stroke ends."""
    d = "M18 80 V26 L50 60 L82 26 V80"
    return (f'<path d="{d}" fill="none" stroke="{c}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'
            f'<circle cx="18" cy="26" r="9" fill="{c}"/><circle cx="82" cy="26" r="9" fill="{c}"/>'
            f'<circle cx="50" cy="60" r="13" fill="{INK}"/><circle cx="50" cy="60" r="10" fill="{lit}"/>')


def tumble(c_ghost=PURPLE, c_end=TEAL, k=1.0):
    s = 32
    out = []
    for (x, y, rot, sw) in [(29, 29, 40, 3.6), (45, 45, 20, 5.2)]:
        out.append(f'<rect x="{x-s/2+sw/2}" y="{y-s/2+sw/2}" width="{s-sw}" height="{s-sw}" rx="{s*.27-sw/2}" fill="none" '
                   f'stroke="{c_ghost}" stroke-width="{sw}" transform="rotate({rot} {x} {y})"/>')
    S = 36
    out.append(f'<rect x="{66-S/2}" y="{66-S/2}" width="{S}" height="{S}" rx="{S*.27}" fill="{c_end}"/>')
    return "".join(out)


ITEMS = [
    ("B ref: wave m", wave_sine()), ("B1 node M straight", node_m()), ("B2 node M curved valley", node_m(curved=True)),
    ("B3 hollow nodes, lit centre", node_m(hollow=True, lit=2)), ("B4 three joints, lit centre", node_m_three()),
    ("B5 curved, lit centre", node_m(curved=True, lit=2)),
    ("C final", tumble()), ("C mono", tumble(TEAL, TEAL)), ("C pearl+teal", tumble(PEARL, TEAL)),
]
cells = "".join(f'<div class="c"><svg viewBox="0 0 100 100" width="150" height="150">{inner}</svg>'
                f'<div class="row">{icon(inner, 60)}{icon(inner, 29)}{icon(inner, 20)}</div><p>{name}</p></div>' for name, inner in ITEMS)
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
body{{margin:0;background:#070b12;font:14px Inter,sans-serif;color:#cfd6e4;padding:20px 24px}}
.g{{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}}
.c{{background:{INK};border-radius:12px;padding:12px;display:flex;flex-direction:column;align-items:center}}
.row{{display:flex;gap:10px;align-items:center;background:#1b2436;border-radius:8px;padding:8px;margin-top:6px}} p{{margin:8px 0 0}}</style></head>
<body><div class="g">{cells}</div></body></html>'''
open(os.path.join(HERE, "sketches", "refine2.html"), "w").write(html)
