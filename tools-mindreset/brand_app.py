"""Stage 3 (brand/v1): the mark and the logo reveal as data for the app.

    MR_APP=<checkout>/brain-rot-recovery python3 tools-mindreset/brand_app.py

Writes <MR_APP>/src/ui/brandMark.json, read by src/ui/Brand.tsx (static mark), src/ui/BrandSplash.tsx (the animated
logo) and scripts/gen-icons.py (app icon, splash and notification images). Everything is in the mark's 100 x 100 box:
- mark / small: the four strokes as polylines (round caps and joins), stroke width; small is for 40 px and below
- reveal.from: for each stroke, the app's former five-segment ring arc resampled to the stroke's own vertices, so the
  reveal interpolates point by point and its last frame is the static mark (same pairing as motion.py's Lottie)
- reveal.logic: the fifth (blue) ring arc, which trims toward its middle and fades
- timing: the same numbers as motion.py (ms)
- words: wordmark and Arabic tagline as outlines (IBM Plex Sans, IBM Plex Sans Arabic), the lockup construction
Colours are not stored: the app colours the strokes from its tokens (focus = primary, the others their skill colour).
"""
import json
import os
import re
import sys

import motion
from brain6 import top_strokes
from brand_final import GAP, SMALL, SW, tag_fit
from marks import wordmark

APP = os.environ.get("MR_APP") or sys.exit("Set MR_APP to the brain-rot-recovery folder of a brand/v1 checkout.")
OUT = os.path.join(APP, "src", "ui", "brandMark.json")


def r2(pts):
    return [[round(x, 2), round(y, 2)] for x, y in pts]


def outlines(svg):
    """'<g transform="translate(0 Y)"><path transform="translate(X 0)" d="..." .../></g>' -> [{x, y, d}]"""
    out = []
    for g in re.finditer(r'<g transform="translate\(0 ([-\d.]+)\)">(.*?)</g>', svg, re.S):
        ty = float(g.group(1))
        for p in re.finditer(r'<path transform="translate\(([-\d.]+) ([-\d.]+)\)" d="([^"]+)"', g.group(2)):
            out.append({"x": round(float(p.group(1)), 2), "y": round(ty + float(p.group(2)), 2), "d": p.group(3)})
    assert out, "no outlines parsed"
    return out


def words(size=34.0):
    """Wordmark over the tagline, the same width (brand_final.text_block), at the lockup's proportions."""
    wm, ww, wh = wordmark("K", "#000", size=size)
    tg, tw, th = tag_fit("#000", ww)
    lead = size / 0.34 * 0.16
    tag = outlines(tg)
    for p in tag:
        p["y"] = round(p["y"] + wh + lead, 2)
    return {"width": round(ww, 2), "height": round(wh + lead + th, 2), "wordmarkHeight": round(wh, 2),
            "wordmark": outlines(wm), "tagline": tag}


def main():
    mark = top_strokes(sw=SW, gap=GAP)
    small = top_strokes(**SMALL)
    ring, ring_sw = motion.app_ring()
    starts = motion.starts()
    keys = [k for k in motion.ORDER if k in mark]
    frm = {}
    for k in keys:
        a, b = motion.pair(ring[k], mark[k])
        assert len(a) == len(b)
        frm[k] = r2(a)
    data = {
        "_source": "tools-mindreset/brand_app.py (MIND RESET brand). Do not edit by hand.",
        "box": 100,
        "order": keys,
        "mark": {"strokeWidth": SW, "strokes": {k: r2(motion.dedupe(mark[k])) for k in keys}},
        "small": {"strokeWidth": SMALL["sw"], "maxSize": 40, "strokes": {k: r2(motion.dedupe(small[k])) for k in keys}},
        "reveal": {"ringWidth": round(ring_sw, 3), "from": frm, "logic": r2(motion.dedupe(ring["logic"]))},
        "timing": {
            "hold": motion.HOLD, "fold": motion.FOLD, "exit": motion.APPEAR, "starts": starts,
            "short": {"stagger": motion.STAGGER, "draw": motion.NORMAL, "fade": motion.FAST},
            "reduced": motion.FAST, "soundAt": motion.SOUND_AT,
            "wordsIn": motion.WORD_IN, "wordsFor": motion.APPEAR,
        },
        "words": words(),
    }
    with open(OUT, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    n = sum(len(v) for v in data["mark"]["strokes"].values())
    print(f"wrote {OUT}: {os.path.getsize(OUT) // 1024} KB, {n} mark points, starts {starts}")


if __name__ == "__main__":
    main()
