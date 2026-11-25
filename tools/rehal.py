"""Final symbol of «وِرد»: الرَّحْل — the folding Quran stand holding an open mushaf.

Construction (1000-unit grid, y down):
  * two identical boards of width t cross at X with angle `a` to the horizontal;
    each board is one straight strip cut by two horizontals: the top cut (y_top)
    and the ground (y_ground) — this is what makes it a stand, not a letter X;
  * board "/" passes over board "\" (interlace gap g) — the over/under of Islamic
    tadfeer geometry;
  * the open mushaf: two page wedges resting on the upper arms with the same gap
    g, thickening from the spine to the fore-edge and overhanging the stand.
"""
import math
import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from marks import diff, inter, polygon, to_d, transform, union  # noqa: E402
import pathops  # noqa: E402

FULL = dict(X=(500, 700), a=35, t=94, y_top=420, y_ground=830, g=20,
            page_th0=58, page_th1=90, page_over=110, page_bulge=12)
# optical-size variant for 20–40 px: heavier strokes, no interlace, wider gaps
SMALL = dict(X=(500, 700), a=35, t=128, y_top=420, y_ground=830, g=0, page_gap=44,
             page_th0=96, page_th1=122, page_over=80, page_bulge=0)


def strip(X, u, w, L=2000):
    n = (-u[1], u[0])
    h = w / 2
    p0 = (X[0] - u[0] * L, X[1] - u[1] * L)
    p1 = (X[0] + u[0] * L, X[1] + u[1] * L)
    return polygon([(p0[0] + n[0] * h, p0[1] + n[1] * h), (p1[0] + n[0] * h, p1[1] + n[1] * h),
                    (p1[0] - n[0] * h, p1[1] - n[1] * h), (p0[0] - n[0] * h, p0[1] - n[1] * h)])


def band_y(y0, y1):
    return polygon([(-5000, y0), (5000, y0), (5000, y1), (-5000, y1)])


def rehal(**kw):
    g = {**FULL, **kw}
    X, a, t = g["X"], math.radians(g["a"]), g["t"]
    u1 = (math.cos(a), -math.sin(a))      # board "/" : up-right
    u2 = (-math.cos(a), -math.sin(a))     # board "\" : up-left
    clip = band_y(g["y_top"], g["y_ground"])
    b1 = inter(strip(X, u1, t), clip)
    b2 = inter(strip(X, u2, t), clip)
    if g["g"]:
        b2 = diff(b2, strip(X, u1, t + 2 * g["g"]))
    stand = union(b1, b2)

    gap = g.get("page_gap", g["g"])
    pages = []
    for u, n in ((u1, (-math.sin(a), -math.cos(a))), (u2, (math.sin(a), -math.cos(a)))):
        off = t / 2 + gap
        sx = 1 if u[0] > 0 else -1
        s0 = (off * math.sin(a) + gap / 2) / math.cos(a)
        # arm tip along the arm's top edge: where it meets y_top
        base = (X[0] + n[0] * off, X[1] + n[1] * off)
        s_tip = (base[1] - g["y_top"]) / math.sin(a)
        s1 = s_tip + g["page_over"]
        P0 = (base[0] + u[0] * s0, base[1] + u[1] * s0)
        P1 = (base[0] + u[0] * s1, base[1] + u[1] * s1)
        Q1 = (P1[0] + n[0] * g["page_th1"], P1[1] + n[1] * g["page_th1"])
        # spine end: vertical cut on the bisector so both pages meet in a clean gutter
        Q0 = (P0[0], P0[1] - g["page_th0"] / math.cos(a))
        p = pathops.Path()
        p.moveTo(*P0)
        p.lineTo(*P1)
        p.lineTo(*Q1)
        mid = ((Q1[0] + Q0[0]) / 2 + n[0] * g["page_bulge"], (Q1[1] + Q0[1]) / 2 + n[1] * g["page_bulge"])
        p.quadTo(*mid, *Q0)
        p.close()
        pages.append(p)
    book = union(*pages)
    return stand, book, g


def fitted(stand, book, box=1000, size=1000, oy=0.0):
    both = union(stand, book)
    x0, y0, x1, y1 = both.bounds
    s = size / max(x1 - x0, y1 - y0)
    dx = box / 2 - (x0 + x1) / 2 * s
    dy = box / 2 - (y0 + y1) / 2 * s + oy
    return transform(stand, s, dx, dy), transform(book, s, dx, dy), (s, dx, dy)


def svg(stand, book, c_stand, c_book, box=1000, bg=None, extra=""):
    b = f'<rect width="{box}" height="{box}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {box} {box}" width="{box}" height="{box}">{b}'
            f'<path d="{to_d(stand)}" fill="{c_stand}"/><path d="{to_d(book)}" fill="{c_book}"/>{extra}</svg>')
