"""Supporting elements: seamless node-mesh pattern (pattern/) and the 12-icon set (icons/)."""
import random, math, io, os
import cairosvg
from PIL import Image
import am, brand as B
from build import export, png

R = am.ROOT

# ───────────────────────── pattern ─────────────────────────
def mesh(W=400, n=22, seed=11):
    rnd = random.Random(seed)
    cols = int(math.sqrt(n)) + 1; cell = W / cols
    pts = []
    for i in range(cols):
        for j in range(cols):
            if len(pts) >= n + 3: break
            pts.append((i * cell + rnd.uniform(.2, .8) * cell, j * cell + rnd.uniform(.2, .8) * cell))
    def tdist(a, b):
        dx = min(abs(a[0]-b[0]), W-abs(a[0]-b[0])); dy = min(abs(a[1]-b[1]), W-abs(a[1]-b[1])); return math.hypot(dx, dy)
    edges = set()
    for i, p in enumerate(pts):
        near = sorted(range(len(pts)), key=lambda j: tdist(p, pts[j]))[1:3]
        for j in near: edges.add(tuple(sorted((i, j))))
    targets = [(.2*W, .3*W), (.72*W, .18*W), (.5*W, .78*W)]
    gold = {min(range(len(pts)), key=lambda j: math.hypot(pts[j][0]-tx, pts[j][1]-ty)) for tx, ty in targets}
    return pts, edges, gold

def pattern_svg(dark=True, W=400):
    pts, edges, gold = mesh(W)
    bg = B.C["silicon"] if dark else B.C["paper"]
    ln = B.C["ash"] if dark else B.C["slate"]
    gc = B.C["gold"] if dark else B.C["gold_deep"]
    s = ""
    for ox in (-W, 0, W):          # draw wrapped copies so edges cross the tile border seamlessly
        for oy in (-W, 0, W):
            for i, j in edges:
                a, b = pts[i], pts[j]
                # choose the shortest wrapped image of b relative to a
                bx = min((b[0] + k * W for k in (-1, 0, 1)), key=lambda v: abs(v - a[0]))
                by = min((b[1] + k * W for k in (-1, 0, 1)), key=lambda v: abs(v - a[1]))
                s += f'<line x1="{a[0]+ox:.1f}" y1="{a[1]+oy:.1f}" x2="{bx+ox:.1f}" y2="{by+oy:.1f}" stroke="{ln}" stroke-opacity=".32" stroke-width="2"/>'
            for k, (x, y) in enumerate(pts):
                c = gc if k in gold else ln; op = 1 if k in gold else .55
                s += f'<circle cx="{x+ox:.1f}" cy="{y+oy:.1f}" r="{6 if k in gold else 4.5}" fill="{c}" fill-opacity="{op}"/>'
    return am.svg(f'<rect x="0" y="0" width="{W}" height="{W}" fill="{bg}"/>' + s, (0, 0, W, W))

def pattern():
    for dark in (True, False):
        name = "dark" if dark else "light"
        t = pattern_svg(dark)
        am.save(f"{R}/pattern/artmimi-mesh-{name}-tile.svg", t)
        png(t, f"{R}/pattern/artmimi-mesh-{name}-tile-1024.png", 1024)
        tile = Image.open(f"{R}/pattern/artmimi-mesh-{name}-tile-1024.png")
        big = Image.new("RGB", (3072, 3072))
        for i in range(3):
            for j in range(3): big.paste(tile, (i * 1024, j * 1024))
        big.resize((1536, 1536)).save(f"{R}/pattern/artmimi-mesh-{name}-3x3-seamless-check.png")
    # monogram repeat: the symbol on a strict lattice (for tape, lining paper)
    x, y, w, h = B.SYM_BOX
    body = f'<rect width="240" height="160" fill="{B.C["paper"]}"/>'
    for (tx, ty) in ((20, 20), (140, 100), (140, -60), (20, 180), (-100, 100)):
        body += f'<g transform="translate({tx} {ty}) scale(.75) translate({-x} {-y})">{B.symbol_body(B.C["silicon"], B.C["gold_deep"])}</g>'
    t = am.svg(body, (0, 0, 240, 160))
    am.save(f"{R}/pattern/artmimi-symbol-repeat-tile.svg", t)
    png(t, f"{R}/pattern/artmimi-symbol-repeat-tile-1200.png", 1200, 800)

# ───────────────────────── icons ─────────────────────────
# 24×24 grid, 1.75 stroke, round caps/joins; signature: one terminal of each icon ends in a node (r 1.6), in accent.
ICONS = {
 "home":      ('M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z', (12, 4)),
 "apps":      ('M5 5 h5 v5 h-5 Z M14 5 h5 v5 h-5 Z M5 14 h5 v5 h-5 Z M14 14 h5 v5 h-5 Z', (16.5, 16.5)),
 "search":    ('M10.5 4.5 a6 6 0 1 1 0 12 a6 6 0 1 1 0 -12 Z M15 15 L20 20', (20, 20)),
 "profile":   ('M12 4 a4 4 0 1 1 0 8 a4 4 0 1 1 0 -8 Z M4.5 20 c1.2-3.6 4-5.5 7.5-5.5 s6.3 1.9 7.5 5.5', (19.5, 20)),
 "settings":  ('M4 7 H13 M17 7 H20 M4 17 H7 M11 17 H20 M15 4.5 v5 M9 14.5 v5', (15, 7)),
 "bell":      ('M6 16 V11 a6 6 0 0 1 12 0 V16 L19.5 18 H4.5 Z M10 20.5 h4', (12, 5)),
 "chat":      ('M4 6 a2 2 0 0 1 2 -2 H18 a2 2 0 0 1 2 2 V14 a2 2 0 0 1 -2 2 H10 L5.5 19.5 V16 H6 a2 2 0 0 1 -2 -2 Z', (9, 10)),
 "download":  ('M12 4 V15 M7.5 10.5 L12 15 L16.5 10.5 M5 20 H19', (12, 4)),
 "shield":    ('M12 3.5 L19 6.5 V11.5 c0 4.4-3 7.6-7 9 c-4-1.4-7-4.6-7-9 V6.5 Z M9 12 l2.2 2.2 L15.5 9.8', (15.5, 9.8)),
 "wallet":    ('M4 7 a2 2 0 0 1 2 -2 H17 V8 M4 7 V18 a2 2 0 0 0 2 2 H20 V8 H6 a2 2 0 0 1 -2 -2 Z M16 14 h0.01', (16, 14)),
 "game":      ('M7 8 H17 a4 4 0 0 1 4 4 v1 a4 4 0 0 1 -7 2.6 L13 14.5 H11 L10 15.6 A4 4 0 0 1 3 13 v-1 a4 4 0 0 1 4 -4 Z M7 10.5 v3 M5.5 12 h3', (16.5, 11.5)),
 "book":      ('M12 6.5 C10 5 7 4.5 4 5 V18.5 C7 18 10 18.5 12 20 C14 18.5 17 18 20 18.5 V5 C17 4.5 14 5 12 6.5 Z M12 6.5 V20', (12, 6.5)),
}
NAMES_AR = {"home": "الرئيسية", "apps": "التطبيقات", "search": "بحث", "profile": "الملف", "settings": "الإعدادات", "bell": "التنبيهات",
            "chat": "محادثة", "download": "تحميل", "shield": "الأمان", "wallet": "المحفظة", "game": "الألعاب", "book": "القراءة"}

def icon_svg(name, ink=B.C["silicon"], acc=B.C["gold_deep"], sw=1.75):
    d, node = ICONS[name]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">'
            f'<path d="{d}" fill="none" stroke="{ink}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="{node[0]}" cy="{node[1]}" r="1.6" fill="{acc}"/></svg>')

def icons():
    for n in ICONS:
        am.save(f"{R}/icons/svg/am-icon-{n}.svg", icon_svg(n))
        am.save(f"{R}/icons/svg-reverse/am-icon-{n}.svg", icon_svg(n, B.C["paper"], B.C["gold"]))
        png(icon_svg(n), f"{R}/icons/png/am-icon-{n}-96.png", 96)
    # specimen sheet
    cells = ""
    for i, n in enumerate(ICONS):
        x = 40 + (i % 6) * 190; y = 40 + (i // 6) * 210
        inner = icon_svg(n).split(">", 1)[1].rsplit("</svg>", 1)[0]
        lab = am.text(NAMES_AR[n], "IBMPlexSansArabic-500", 18)
        lw = lab[2][2] - lab[2][0]
        cells += (f'<rect x="{x}" y="{y}" width="160" height="180" rx="16" fill="#fff"/>'
                  f'<g transform="translate({x+44} {y+28}) scale(3)">{inner}</g>'
                  f'<path d="{lab[0]}" fill="{B.C["slate"]}" transform="translate({x+80-lw/2-lab[2][0]:.1f} {y+158})"/>')
    sheet = am.svg(f'<rect width="1200" height="480" fill="{B.C["paper"]}"/>' + cells, (0, 0, 1200, 480))
    am.save(f"{R}/icons/am-icons-sheet.svg", sheet); png(sheet, f"{R}/icons/am-icons-sheet.png", 2400, 960)

if __name__ == "__main__":
    pattern(); icons(); print("ok")
