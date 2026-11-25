"""Geometry for the three exploratory symbols of «وِرد».

Every mark is drawn on a 1000 x 1000 unit grid (y grows downwards) from a few
named parameters, then flattened to filled outlines with skia-pathops so the
exported SVG holds plain fill paths only (no strokes, no fonts).
"""
import math
import pathops

K = 0.5522847498  # cubic approximation constant for quarter circles


# ---------------------------------------------------------------- helpers
def arc_cubics(cx, cy, r, a0, a1):
    """Cubic segments approximating a circular arc (degrees, y-down, a1>a0 = clockwise on screen)."""
    segs = []
    n = max(1, int(math.ceil(abs(a1 - a0) / 90.0)))
    step = (a1 - a0) / n
    for i in range(n):
        t0 = math.radians(a0 + i * step)
        t1 = math.radians(a0 + (i + 1) * step)
        k = 4 / 3 * math.tan((t1 - t0) / 4)
        p0 = (cx + r * math.cos(t0), cy + r * math.sin(t0))
        p3 = (cx + r * math.cos(t1), cy + r * math.sin(t1))
        p1 = (p0[0] - k * r * math.sin(t0), p0[1] + k * r * math.cos(t0))
        p2 = (p3[0] + k * r * math.sin(t1), p3[1] - k * r * math.cos(t1))
        segs.append((p0, p1, p2, p3))
    return segs


def stroked(build, width, cap=pathops.LineCap.BUTT_CAP, join=pathops.LineJoin.ROUND_JOIN):
    p = pathops.Path()
    build(p)
    p.stroke(width, cap, join, 4)
    p.convertConicsToQuads()
    p.simplify(fix_winding=True)
    return p


def polygon(pts):
    p = pathops.Path()
    p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close()
    return p


def circle(cx, cy, r):
    p = pathops.Path()
    segs = arc_cubics(cx, cy, r, 0, 360)
    p.moveTo(*segs[0][0])
    for _, c1, c2, e in segs:
        p.cubicTo(*c1, *c2, *e)
    p.close()
    return p


def union(*paths):
    out = pathops.Path()
    for q in paths:
        out = pathops.op(out, q, pathops.PathOp.UNION)
    return out


def diff(a, b):
    return pathops.op(a, b, pathops.PathOp.DIFFERENCE)


def inter(a, b):
    return pathops.op(a, b, pathops.PathOp.INTERSECTION)


def to_d(path, nd=1):
    """pathops.Path -> SVG path data."""
    fmt = lambda v: (f"{v:.{nd}f}").rstrip("0").rstrip(".")
    out = []
    for verb, pts in path.segments:
        if verb == "moveTo":
            out.append("M" + " ".join(fmt(c) for c in pts[0]))
        elif verb == "lineTo":
            out.append("L" + " ".join(fmt(c) for c in pts[0]))
        elif verb == "curveTo":
            from fontTools.pens.basePen import decomposeSuperBezierSegment
            for c1, c2, e in (decomposeSuperBezierSegment(pts) if len(pts) > 3 else [pts]):
                out.append("C" + " ".join(fmt(v) for v in (*c1, *c2, *e)))
        elif verb == "qCurveTo":
            from fontTools.pens.basePen import decomposeQuadraticSegment
            for c, e in decomposeQuadraticSegment(pts):
                out.append("Q" + " ".join(fmt(v) for v in (*c, *e)))
        elif verb == "closePath":
            out.append("Z")
    return "".join(out)


def bounds(path):
    return path.bounds  # (xmin, ymin, xmax, ymax)


def translate(path, dx, dy):
    p = pathops.Path()
    pen = p.getPen()
    tp = _TPen(pen, dx, dy)
    path.draw(tp)
    return p


class _TPen:
    def __init__(self, pen, dx, dy, s=1.0):
        self.pen, self.dx, self.dy, self.s = pen, dx, dy, s

    def _t(self, pt):
        return (pt[0] * self.s + self.dx, pt[1] * self.s + self.dy)

    def moveTo(self, p):
        self.pen.moveTo(self._t(p))

    def lineTo(self, p):
        self.pen.lineTo(self._t(p))

    def curveTo(self, *ps):
        self.pen.curveTo(*[self._t(p) for p in ps])

    def qCurveTo(self, *ps):
        self.pen.qCurveTo(*[self._t(p) for p in ps])

    def closePath(self):
        self.pen.closePath()

    def endPath(self):
        self.pen.endPath()


class _RPen(_TPen):
    def __init__(self, pen, cx, cy, deg):
        super().__init__(pen, 0, 0)
        self.c, self.a = (cx, cy), math.radians(deg)

    def _t(self, pt):
        x, y = pt[0] - self.c[0], pt[1] - self.c[1]
        ca, sa = math.cos(self.a), math.sin(self.a)
        return (self.c[0] + x * ca - y * sa, self.c[1] + x * sa + y * ca)


def rotate(path, cx, cy, deg):
    p = pathops.Path()
    path.draw(_RPen(p.getPen(), cx, cy, deg))
    return p


def transform(path, s, dx, dy):
    p = pathops.Path()
    path.draw(_TPen(p.getPen(), dx, dy, s))
    return p


# ---------------------------------------------------- A · واو الشريط
A = dict(cx=540, cy=380, r=150, t=118, a_start=128, a_end=418,
         tail_end=(262, 868), tail_c1=170, tail_c2=(380, 760), notch=0.55, swallow=0.62)


def mark_A(**kw):
    g = {**A, **kw}
    cx, cy, r, t = g["cx"], g["cy"], g["r"], g["t"]
    segs = arc_cubics(cx, cy, r, g["a_start"], g["a_end"])
    p0 = segs[0][0]
    pe = segs[-1][3]
    th = math.radians(g["a_end"])
    tan = (-math.sin(th), math.cos(th))  # clockwise tangent at the exit
    ex, ey = g["tail_end"]
    c1 = (pe[0] + tan[0] * g["tail_c1"], pe[1] + tan[1] * g["tail_c1"])
    c2 = g["tail_c2"]

    def build(p):
        p.moveTo(*p0)
        for _, a, b, e in segs:
            p.cubicTo(*a, *b, *e)
        p.cubicTo(*c1, *c2, ex, ey)

    body = stroked(build, t)
    # swallow-tail (bookmark) end: direction of the last bezier segment
    dx, dy = ex - c2[0], ey - c2[1]
    L = math.hypot(dx, dy)
    d = (dx / L, dy / L)
    n = (-d[1], d[0])
    w = t / 2
    k = t * g["swallow"]
    A1 = (ex + n[0] * w, ey + n[1] * w)
    B1 = (ex - n[0] * w, ey - n[1] * w)
    A2 = (A1[0] + d[0] * k, A1[1] + d[1] * k)
    B2 = (B1[0] + d[0] * k, B1[1] + d[1] * k)
    M = (ex + d[0] * (k - t * g["notch"]), ey + d[1] * (k - t * g["notch"]))
    tail = polygon([A1, A2, M, B2, B1])
    return union(body, tail), dict(center=(cx, cy), r=r, t=t, p0=p0, pe=pe, c1=c1, c2=c2, end=(ex, ey))


# ---------------------------------------------------- B · الرَّحْل
B = dict(cx=500, cy=640, ang=38, up=150, down=200, t=84, ground=820, gap=18,
         leaf_w=96, leaf_gap=10, leaf_len=330, leaf_bow=34)


def mark_B(**kw):
    g = {**B, **kw}
    cx, cy, a, t = g["cx"], g["cy"], math.radians(g["ang"]), g["t"]
    u1 = (math.cos(a), -math.sin(a))      # board 1 goes up-right
    u2 = (-math.cos(a), -math.sin(a))     # board 2 goes up-left

    def board(u):
        top = (cx + u[0] * g["up"], cy + u[1] * g["up"])
        foot = (cx - u[0] * g["down"] * 1.6, cy - u[1] * g["down"] * 1.6)
        return stroked(lambda p: (p.moveTo(*foot), p.lineTo(*top)), t)

    ground = polygon([(0, 0), (1000, 0), (1000, g["ground"]), (0, g["ground"])])
    b1 = inter(board(u1), ground)
    b2 = inter(board(u2), ground)
    # interlace: board 1 passes over board 2 -> cut a gap around board 1 out of board 2
    halo = board(u1)
    halo_w = stroked(lambda p: (p.moveTo(cx - u1[0] * 400, cy - u1[1] * 400),
                                p.lineTo(cx + u1[0] * 400, cy + u1[1] * 400)), t + 2 * g["gap"])
    b2 = diff(b2, halo_w)
    frame = union(b1, b2)

    # open book resting in the V: two leaves parallel to the arms, inside the V
    leaves = []
    off = t / 2 + g["leaf_gap"] + g["leaf_w"] / 2
    for u, nrm in ((u1, (-math.sin(a), -math.cos(a))), (u2, (math.sin(a), -math.cos(a)))):
        s0 = off * math.tan(a) + g["leaf_gap"]
        s = (cx + nrm[0] * off + u[0] * s0, cy + nrm[1] * off + u[1] * s0)
        e = (s[0] + u[0] * g["leaf_len"], s[1] + u[1] * g["leaf_len"])
        mid = ((s[0] + e[0]) / 2 + nrm[0] * g["leaf_bow"], (s[1] + e[1]) / 2 + nrm[1] * g["leaf_bow"])
        leaves.append(stroked(lambda p, s=s, e=e, m=mid: (p.moveTo(*s), p.quadTo(*m, *e)), g["leaf_w"],
                              cap=pathops.LineCap.ROUND_CAP))
    book = union(*leaves)
    return frame, book


# ---------------------------------------------------- C · فجر الصفحات
C = dict(cx=500, base=700, R=330, gap=28, bands=(0.6,), band_w=24, tilt=0, dot=(500, 250), dot_r=58)


def mark_C(**kw):
    g = {**C, **kw}
    cx, by, R, h = g["cx"], g["base"], g["R"], g["gap"] / 2

    def sector(ox, a0, a1, rr):
        p = pathops.Path()
        p.moveTo(ox, by)
        segs = arc_cubics(ox, by, rr, a0, a1)
        p.lineTo(*segs[0][0])
        for _, c1, c2, e in segs:
            p.cubicTo(*c1, *c2, *e)
        p.close()
        return p

    left = sector(cx - h, 180, 270, R)
    right = sector(cx + h, 270, 360, R)
    leaves = union(left, right)
    for f in g["bands"]:
        ring = diff(union(circle(cx - h, by, R * f + g["band_w"] / 2), circle(cx + h, by, R * f + g["band_w"] / 2)),
                    union(circle(cx - h, by, R * f - g["band_w"] / 2), circle(cx + h, by, R * f - g["band_w"] / 2)))
        leaves = diff(leaves, ring)
    L = inter(leaves, polygon([(0, 0), (cx, 0), (cx, 1000), (0, 1000)]))
    Rt = inter(leaves, polygon([(cx, 0), (1000, 0), (1000, 1000), (cx, 1000)]))
    leaves = union(rotate(L, cx - h, by, g["tilt"]), rotate(Rt, cx + h, by, -g["tilt"]))
    # calligraphic nuqta (rhombus) — the unit of measure in Arabic calligraphy
    dx, dy = g["dot"]
    s = g["dot_r"]
    nuqta = polygon([(dx, dy - s), (dx + s, dy), (dx, dy + s), (dx - s, dy)])
    return leaves, nuqta


# ---------------------------------------------------- A (v2) · واو الشريط built from two tangent circular arcs
def band(cx, cy, r, w, a0, a1):
    """Annular sector: centre line radius r, width w, from a0 to a1 degrees (exact cubic arcs)."""
    p = pathops.Path()
    outer = arc_cubics(cx, cy, r + w / 2, a0, a1)
    inner = arc_cubics(cx, cy, r - w / 2, a1, a0)
    p.moveTo(*outer[0][0])
    for _, c1, c2, e in outer:
        p.cubicTo(*c1, *c2, *e)
    p.lineTo(*inner[0][0])
    for _, c1, c2, e in inner:
        p.cubicTo(*c1, *c2, *e)
    p.close()
    return p


A2 = dict(t=112, r1=124, a_start=72, a_exit=402, R2=640, sweep=27, swallow=0.70, notch=0.62)


def mark_A2(**kw):
    g = {**A2, **kw}
    t, r1, R2 = g["t"], g["r1"], g["R2"]
    c1 = (0.0, 0.0)
    th = math.radians(g["a_exit"])
    pe = (r1 * math.cos(th), r1 * math.sin(th))
    # second centre on the same normal, further away (same turning direction, larger radius)
    c2 = (pe[0] - math.cos(th) * R2, pe[1] - math.sin(th) * R2)
    head = union(band(*c1, r1, t, g["a_exit"] - 360, g["a_exit"] - 180), band(*c1, r1, t, g["a_exit"] - 180, g["a_exit"]))
    tail = band(*c2, R2, t, g["a_exit"], g["a_exit"] + g["sweep"])
    te = math.radians(g["a_exit"] + g["sweep"])
    end = (c2[0] + R2 * math.cos(te), c2[1] + R2 * math.sin(te))
    d = (-math.sin(te), math.cos(te))            # heading at the end
    n = (math.cos(te), math.sin(te))             # radial (normal)
    w = t / 2
    k = t * g["swallow"]
    A1 = (end[0] + n[0] * w, end[1] + n[1] * w)
    B1 = (end[0] - n[0] * w, end[1] - n[1] * w)
    A2_ = (A1[0] + d[0] * k, A1[1] + d[1] * k)
    B2 = (B1[0] + d[0] * k, B1[1] + d[1] * k)
    M = (end[0] + d[0] * (k - t * g["notch"]), end[1] + d[1] * (k - t * g["notch"]))
    tip = polygon([A1, A2_, M, B2, B1])
    shape = union(head, tail, tip)
    geo = dict(c1=c1, r1=r1, c2=c2, R2=R2, pe=pe, end=end, t=t, a_start=g["a_start"], a_exit=g["a_exit"],
               a_end=g["a_exit"] + g["sweep"])
    return shape, geo


def fit(path, box=1000, size=640, oy=0.0, ox=0.0):
    """Scale & centre a path so its larger side = size inside a box (optical offsets in units)."""
    x0, y0, x1, y1 = path.bounds
    s = size / max(x1 - x0, y1 - y0)
    dx = box / 2 - (x0 + x1) / 2 * s + ox
    dy = box / 2 - (y0 + y1) / 2 * s + oy
    return transform(path, s, dx, dy), (s, dx, dy)


def to_d(path, nd=1):  # noqa: F811  (override: go through the pen protocol, exact cubics)
    from fontTools.pens.svgPathPen import SVGPathPen
    pen = SVGPathPen(None, ntos=lambda v: (f"{v:.{nd}f}").rstrip("0").rstrip("."))
    path.draw(pen)
    return pen.getCommands()


# ---------------------------------------------------- C (v2) · ختم الكوفي المربّع
# right-to-left: و (head ring + tail that becomes the base line) · ر · د
KUFI = [
    "......XXX",
    ".XX...X.X",
    "..X.X.XXX",
    "XXX.X.X..",
    "....X.X..",
    "...XX.X..",
    "......X..",
    "XXXXXXX..",
]


def mark_C2(cell=78, pattern=KUFI, kasra=True):
    rows, cols = len(pattern), len(pattern[0])
    p = pathops.Path()
    shape = pathops.Path()
    for j, row in enumerate(pattern):
        for i, ch in enumerate(row):
            if ch == "X":
                shape = union(shape, polygon([(i * cell, j * cell), ((i + 1) * cell, j * cell),
                                              ((i + 1) * cell, (j + 1) * cell), (i * cell, (j + 1) * cell)]))
    acc = pathops.Path()
    if kasra:  # kasra under the waw: a slanted calligraphic stroke, one cell long
        cx, cy, L, w = 7.55 * cell, 4.6 * cell, cell * 1.0, cell * 0.62
        acc = polygon([(cx + L / 2, cy - L / 2 - w / 2), (cx + L / 2, cy - L / 2 + w / 2),
                       (cx - L / 2, cy + L / 2 + w / 2), (cx - L / 2, cy + L / 2 - w / 2)])
    return shape, acc, (cols * cell, rows * cell)


def teardrop(cx, cy, rc, tip_dist, tip_deg):
    """Circle + tangent triangle pointing at tip_deg (y-down degrees)."""
    ph = math.radians(tip_deg)
    T = (cx + tip_dist * math.cos(ph), cy + tip_dist * math.sin(ph))
    al = math.acos(rc / tip_dist)
    P1 = (cx + rc * math.cos(ph + al), cy + rc * math.sin(ph + al))
    P2 = (cx + rc * math.cos(ph - al), cy + rc * math.sin(ph - al))
    return union(circle(cx, cy, rc), polygon([P1, T, P2]))


A3 = dict(t=118, r1=126, a_exit=40, R2=700, sweep=29, swallow=0.72, notch=0.62,
          rc=50, c_dx=-14, c_dy=-16, tip=104, tip_deg=62)


def mark_A3(**kw):
    """Waw-ribbon v3: solid pear head with a calligraphic teardrop counter + ribbon tail."""
    g = {**A3, **kw}
    t, r1, R2 = g["t"], g["r1"], g["R2"]
    th = math.radians(g["a_exit"])
    pe = (r1 * math.cos(th), r1 * math.sin(th))
    c2 = (pe[0] - math.cos(th) * R2, pe[1] - math.sin(th) * R2)
    head = circle(0, 0, r1 + t / 2)
    tail = band(*c2, R2, t, g["a_exit"], g["a_exit"] + g["sweep"])
    te = math.radians(g["a_exit"] + g["sweep"])
    end = (c2[0] + R2 * math.cos(te), c2[1] + R2 * math.sin(te))
    d = (-math.sin(te), math.cos(te))
    n = (math.cos(te), math.sin(te))
    w, k = t / 2, t * g["swallow"]
    A1 = (end[0] + n[0] * w, end[1] + n[1] * w)
    B1 = (end[0] - n[0] * w, end[1] - n[1] * w)
    A2_ = (A1[0] + d[0] * k, A1[1] + d[1] * k)
    B2 = (B1[0] + d[0] * k, B1[1] + d[1] * k)
    M = (end[0] + d[0] * (k - t * g["notch"]), end[1] + d[1] * (k - t * g["notch"]))
    tip = polygon([A1, A2_, M, B2, B1])
    counter = teardrop(g["c_dx"], g["c_dy"], g["rc"], g["tip"], g["tip_deg"])
    shape = diff(union(head, tail, tip), counter)
    geo = dict(r_out=r1 + t / 2, c2=c2, R2=R2, pe=pe, end=end, t=t, counter=(g["c_dx"], g["c_dy"], g["rc"]),
               a_exit=g["a_exit"], a_end=g["a_exit"] + g["sweep"])
    return shape, geo
