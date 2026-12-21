"""Round 0: quick sketches of candidate symbols, judged side by side at large and small sizes.
python3 tools-mindreset/sketch.py && node tools-mindreset/render.js sketches/sheet.html sketches/sheet.png 1600 2000
"""
import math, os
HERE = os.path.dirname(os.path.abspath(__file__))
INK, FG, FG2 = "#0E1624", "#37D8C9", "#F5F2E9"


def P(a, r, c=(50, 50)):
    return c[0] + r * math.cos(math.radians(a)), c[1] + r * math.sin(math.radians(a))


def arc(r, a0, a1, c=(50, 50)):
    x0, y0 = P(a0, r, c); x1, y1 = P(a1, r, c)
    large = 1 if (a1 - a0) % 360 > 180 else 0
    return f"M{x0:.2f} {y0:.2f} A{r} {r} 0 {large} 1 {x1:.2f} {y1:.2f}"


def still_point(fg, fg2):  # ring, and a disc resting at the bottom inside it
    return (f'<circle cx="50" cy="50" r="35" fill="none" stroke="{fg}" stroke-width="10"/>'
            f'<circle cx="50" cy="67" r="10" fill="{fg}"/>')


def recentre(fg, fg2):  # ring with the disc off-centre (the moment before)
    return (f'<circle cx="50" cy="50" r="35" fill="none" stroke="{fg}" stroke-width="10"/>'
            f'<circle cx="58" cy="42" r="11" fill="{fg}"/>')


def wave_m(fg, fg2):  # lowercase m whose second arch is lower, ending in a flat line
    d = "M14 78 V46 A15 15 0 0 1 44 46 V62 A10 10 0 0 1 64 62 V78 H88"
    return f'<path d="{d}" fill="none" stroke="{fg}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'


def damped(fg, fg2):  # damped wave settling to a line
    pts = []
    for i in range(0, 161):
        t = i / 160
        x = 10 + 80 * t
        y = 50 - 30 * math.exp(-3.2 * t) * math.sin(2 * math.pi * 1.6 * t)
        pts.append(f"{x:.2f},{y:.2f}")
    return f'<polyline points="{" ".join(pts)}" fill="none" stroke="{fg}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>'


def tumble(fg, fg2):  # a block tumbling in and coming to rest
    out = []
    for (x, y, rot, op) in [(30, 28, 42, .28), (46, 46, 21, .55), (64, 64, 0, 1)]:
        out.append(f'<rect x="{x-17}" y="{y-17}" width="34" height="34" rx="9" fill="{fg}" opacity="{op}" transform="rotate({rot} {x} {y})"/>')
    return "".join(out)


def node_m(fg, fg2):  # M drawn through five nodes
    pts = [(18, 78), (18, 26), (50, 60), (82, 26), (82, 78)]
    d = "M" + " L".join(f"{x} {y}" for x, y in pts)
    return (f'<path d="{d}" fill="none" stroke="{fg}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>'
            + "".join(f'<circle cx="{x}" cy="{y}" r="9" fill="{fg}"/>' for x, y in pts))


def bead(fg, fg2):  # closed ring with a bead where it closes
    bx, by = P(-45, 34)
    return (f'<circle cx="50" cy="50" r="34" fill="none" stroke="{fg}" stroke-width="9"/>'
            f'<circle cx="{bx:.2f}" cy="{by:.2f}" r="15" fill="{INK}"/><circle cx="{bx:.2f}" cy="{by:.2f}" r="10" fill="{fg}"/>')


def halves(fg, fg2):  # two hemispheres, one about to align
    return (f'<path d="M46 16 A34 34 0 0 0 46 84 Z" fill="{fg}"/>'
            f'<path d="M54 26 A34 34 0 0 1 54 94 Z" fill="{fg}" opacity=".55"/>')


def scatter_ring(fg, fg2):  # dots scattered on one side, ordered on the other
    out = []
    n = 12
    for i in range(n):
        a = -90 + i * 360 / n
        k = max(0, math.sin(math.radians(a + 180)))  # left side scatters (k up to 1)
        jit = [(0, 0), (6, -5), (-7, 4), (9, 6), (-5, -8), (4, 9)][i % 6]
        x, y = P(a, 34 + 6 * k * (1 if i % 2 else -1))
        out.append(f'<circle cx="{x + jit[0]*k:.2f}" cy="{y + jit[1]*k:.2f}" r="{6.5 - 1.5*k:.2f}" fill="{fg}" opacity="{1 - .45*k:.2f}"/>')
    return "".join(out)


def converge(fg, fg2):  # many lines gather into one point, one line leaves
    out = []
    for y in (22, 36, 50, 64, 78):
        out.append(f'<path d="M12 {y} C30 {y} 40 50 58 50" fill="none" stroke="{fg}" stroke-width="5" stroke-linecap="round" opacity="{1 if y == 50 else .5}"/>')
    out.append(f'<path d="M58 50 H90" stroke="{fg}" stroke-width="9" stroke-linecap="round"/>')
    out.append(f'<circle cx="58" cy="50" r="9" fill="{fg}"/>')
    return "".join(out)


def grid_settle(fg, fg2):
    out = []
    for r in range(3):
        for c in range(3):
            k = (4 - (r + c)) / 4  # 1 at top-left, 0 at bottom-right
            x, y = 22 + c * 28, 22 + r * 28
            out.append(f'<rect x="{x-10}" y="{y-10}" width="20" height="20" rx="5" fill="{fg}" opacity="{1 - .5*k:.2f}" transform="rotate({40*k:.1f} {x} {y}) translate({-5*k:.1f} {-5*k:.1f})"/>')
    return "".join(out)


def lasso(fg, fg2):  # a line that becomes a loop
    d = "M10 82 H50 A30 30 0 1 0 20 52"
    d = "M8 84 H50 A32 32 0 1 0 50 20 A32 32 0 0 0 50 84"
    return f'<path d="M8 84 H50" stroke="{fg}" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="52" r="32" fill="none" stroke="{fg}" stroke-width="10"/>'


def five_arc(fg, fg2):  # the app's current mark, for reference
    cols = ["#37D8C9", "#B688FE", "#6EB9F7", "#F7907A", "#E8DFC9"]
    out = []
    for i in range(5):
        out.append(f'<path d="{arc(34, -90 + i*72 + 12, -90 + (i+1)*72 - 12)}" fill="none" stroke="{cols[i]}" stroke-width="10" stroke-linecap="round"/>')
    return "".join(out)


def spark_gap(fg, fg2):  # two hemispheres with a point of focus between them
    return (f'<path d="{arc(34, 110, 250)}" fill="none" stroke="{fg}" stroke-width="10" stroke-linecap="round"/>'
            f'<path d="{arc(34, -70, 70)}" fill="none" stroke="{fg}" stroke-width="10" stroke-linecap="round"/>'
            f'<circle cx="50" cy="50" r="10" fill="{fg}"/>')


def jar(fg, fg2):
    out = [f'<circle cx="50" cy="50" r="36" fill="none" stroke="{fg}" stroke-width="7"/>']
    for row, (y, xs) in enumerate([(72, (38, 50, 62)), (61, (32, 44, 56, 68))]):
        for x in xs:
            out.append(f'<circle cx="{x}" cy="{y}" r="5" fill="{fg}"/>')
    for (x, y, o) in [(44, 40, .5), (60, 30, .35)]:
        out.append(f'<circle cx="{x}" cy="{y}" r="4.5" fill="{fg}" opacity="{o}"/>')
    return "".join(out)


CANDIDATES = [
    ("01 Still point — ring + resting disc", still_point), ("02 Re-centre — disc off centre", recentre),
    ("03 Wave m — second arch lower, flat foot", wave_m), ("04 Damped wave", damped),
    ("05 Tumble — block comes to rest", tumble), ("06 Node M — five nodes", node_m),
    ("07 Bead — ring closes on a node", bead), ("08 Halves — hemispheres aligning", halves),
    ("09 Scatter ring — disorder to order", scatter_ring), ("10 Converge — many lines, one path", converge),
    ("11 Grid settle", grid_settle), ("12 Lasso — line becomes loop", lasso),
    ("13 Spark gap — focus between halves", spark_gap), ("14 Mind jar — settled", jar),
    ("15 Current app mark (reference)", five_arc),
]


def svg(fn, size, fg=FG, bg=None):
    rect = f'<rect width="100" height="100" fill="{bg}"/>' if bg else ""
    return f'<svg viewBox="0 0 100 100" width="{size}" height="{size}">{rect}{fn(fg, FG2)}</svg>'


def icon(fn, size, fg=FG, bg=INK):  # symbol inside a squircle-ish rounded square at 62% scale
    return (f'<svg viewBox="0 0 100 100" width="{size}" height="{size}"><rect width="100" height="100" rx="22.4" fill="{bg}"/>'
            f'<g transform="translate(19 19) scale(.62)">{fn(fg, FG2)}</g></svg>')


cells = []
for name, fn in CANDIDATES:
    cells.append(f'''<div class="c"><div class="big">{svg(fn, 170)}</div>
      <div class="row">{icon(fn, 60)}{icon(fn, 29)}{icon(fn, 20)}{icon(fn, 29, fg=INK, bg="#F5F2E9")}{icon(fn, 29, fg="#fff", bg="#7a7a7a")}</div>
      <p>{name}</p></div>''')
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
body{{margin:0;background:#070b12;font:14px/1.4 Inter,sans-serif;color:#cfd6e4}}
.g{{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;padding:24px}}
.c{{background:{INK};border-radius:14px;padding:16px}} .big{{display:flex;justify-content:center;padding:6px 0 10px}}
.row{{display:flex;gap:12px;align-items:center;justify-content:center;background:#1b2436;border-radius:10px;padding:10px}}
p{{margin:10px 0 0;text-align:center}}</style></head><body><div class="g">{"".join(cells)}</div></body></html>'''
open(os.path.join(HERE, "sketches", "sheet.html"), "w").write(html)
