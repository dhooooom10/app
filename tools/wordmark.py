"""«وِرد» wordmark: letters shaped by HarfBuzz from an OFL font, the font's own kasra replaced by a
drawn kasra placed clear of the waw's tail so it never touches or disappears at small sizes."""
import sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from textpath import _load, glyph_runs, text_path


def word_wird(font, size, kasra_dx=0.0, kasra_dy=0.10, kasra_len=0.19, kasra_w=0.07, kasra_ang=0.42):
    f, tt, gs, upem = _load(font)
    runs, width = glyph_runs("ورد", font, size)  # shape without the mark, then draw our own
    parts, waw_box = [], None
    for name, gx, gy, s in runs:
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        gs[name].draw(TransformPen(pen, (s, 0, 0, -s, gx, gy)))
        parts.append(pen.getCommands())
        bp = BoundsPen(gs)
        gs[name].draw(bp)
        if bp.bounds:
            x0, y0, x1, y1 = bp.bounds
            box = (gx + x0 * s, -y1 * s + gy, gx + x1 * s, -y0 * s + gy)
            if "0648" in name or "waw" in name.lower() or name == runs[-1][0]:
                waw_box = box
    # head of the waw sits on the right part of its box; kasra goes below the baseline under it
    x0, y0, x1, y1 = waw_box
    cx = x0 + (x1 - x0) * 0.5 + kasra_dx * size
    cy = y1 + kasra_dy * size
    L, w = kasra_len * size, kasra_w * size
    # a calligraphic kasra: parallelogram slanting down to the left (naskh pen angle)
    import math
    a = kasra_ang
    dx, dy = math.cos(a) * L / 2, math.sin(a) * L / 2
    pts = [(cx + dx, cy - dy - w / 2), (cx + dx, cy - dy + w / 2), (cx - dx, cy + dy + w / 2), (cx - dx, cy + dy - w / 2)]
    kas = "M" + "L".join(f"{p[0]:.2f} {p[1]:.2f}" for p in pts) + "Z"
    return " ".join(parts), kas, width, waw_box


if __name__ == "__main__":
    pass
