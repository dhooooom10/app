"""Shape text with HarfBuzz and return it as SVG outline paths (no font needed at render time).

Usage as a module:
    d, w, asc, desc = text_path("وِرد", "fonts/ReemKufi-700.ttf", size=200)
The path's origin is the left end of the baseline; y grows downwards (SVG).
"""
import functools
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen


@functools.lru_cache(maxsize=None)
def _load(path):
    blob = hb.Blob.from_file_path(path)
    face = hb.Face(blob)
    font = hb.Font(face)
    tt = TTFont(path)
    return font, tt, tt.getGlyphSet(), tt["head"].unitsPerEm


def shape(text, path, features=None, direction=None):
    font, tt, gs, upem = _load(path)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    if direction:
        buf.direction = direction
    hb.shape(font, buf, features or {"kern": True, "liga": True})
    return buf.glyph_infos, buf.glyph_positions


def glyph_runs(text, path, size, tracking=0.0, features=None):
    """Return [(glyph_name, x, y, scale)] in visual left-to-right order."""
    font, tt, gs, upem = _load(path)
    infos, poss = shape(text, path, features)
    order = tt.getGlyphOrder()
    s = size / upem
    x = 0.0
    out = []
    for info, pos in zip(infos, poss):
        out.append((order[info.codepoint], x + pos.x_offset * s, -pos.y_offset * s, s))
        x += pos.x_advance * s + (tracking * size if pos.x_advance else 0)
    return out, x


def text_path(text, path, size, tracking=0.0, features=None, x0=0.0, y0=0.0):
    """SVG path data for the shaped text, baseline at y0, starting at x0."""
    font, tt, gs, upem = _load(path)
    runs, width = glyph_runs(text, path, size, tracking, features)
    parts = []
    for name, gx, gy, s in runs:
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        tpen = TransformPen(pen, (s, 0, 0, -s, x0 + gx, y0 + gy))
        gs[name].draw(tpen)
        parts.append(pen.getCommands())
    hhea = tt["hhea"]
    asc = hhea.ascent * size / upem
    desc = -hhea.descent * size / upem
    return " ".join(p for p in parts if p), width, asc, desc


def glyph_paths(text, path, size, x0=0.0, y0=0.0, features=None):
    """One path per glyph (useful to recolour or replace a single mark)."""
    font, tt, gs, upem = _load(path)
    runs, width = glyph_runs(text, path, size, 0, features)
    res = []
    for name, gx, gy, s in runs:
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (s, 0, 0, -s, x0 + gx, y0 + gy)))
        res.append((name, pen.getCommands()))
    return res, width
