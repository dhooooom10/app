"""Geometry helpers for the «صرفي» identity (1000-unit grid, y down). Fill paths only."""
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
        if pt is None:
            return None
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




def text_outline(text, font, size, wght=None, tracking=0.0, features=None, x0=0.0, y0=0.0):
    """Shape `text` with HarfBuzz (variable-font aware) and return (pathops.Path, advance width).
    Baseline at y0, origin at the left end; y grows downwards."""
    import uharfbuzz as hb
    from fontTools.ttLib import TTFont
    from fontTools.pens.transformPen import TransformPen
    blob = hb.Blob.from_file_path(font)
    face = hb.Face(blob)
    f = hb.Font(face)
    tt = TTFont(font)
    loc = {}
    if wght is not None and "fvar" in tt:
        loc = {"wght": wght}
        f.set_variations(loc)
    gs = tt.getGlyphSet(location=loc) if loc else tt.getGlyphSet()
    upem = tt["head"].unitsPerEm
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(f, buf, features or {"kern": True, "liga": True})
    order = tt.getGlyphOrder()
    s = size / upem
    x = 0.0
    out = pathops.Path()
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        gs[order[info.codepoint]].draw(TransformPen(out.getPen(glyphSet=gs), (s, 0, 0, -s, x0 + x + pos.x_offset * s, y0 - pos.y_offset * s)))
        x += pos.x_advance * s + (tracking * size if pos.x_advance else 0)
    try:
        out.simplify(fix_winding=True)
    except pathops.PathOpsError:
        pass
    return out, x


def fit_box(path, x, y, w, h, align="center"):
    """Scale+translate a path to fit inside the box (keeps aspect)."""
    b = path.bounds
    bw, bh = b[2] - b[0], b[3] - b[1]
    s = min(w / bw, h / bh)
    dx = x + (w - bw * s) / 2 - b[0] * s if align == "center" else (x - b[0] * s if align == "left" else x + w - bw * s - b[0] * s)
    dy = y + (h - bh * s) / 2 - b[1] * s
    return transform(path, s, dx, dy)
