"""Category identities: colour + shape + background pattern for the five game categories.

The shapes and patterns are the app's own (src/ui/CategoryArt.tsx), exported here as clean SVG so the brand
files and the app stay one system; colours come from the app's palette.generated.ts (dark is primary).

    python3 tools-mindreset/categories.py   ->  mind-reset-brand/categories/*.svg, sheet.png
"""
import json
import os
import subprocess

from color import contrast
from directions import CVD

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "mind-reset-brand", "categories")
SRC = os.path.join(HERE, "sketches", ".src_ui")
FONTS = os.path.join(HERE, "fonts")

ORDER = ["focus", "memory", "logic", "speed", "deep"]
NAMES = {"focus": ("التركيز", "Focus"), "memory": ("الذاكرة", "Memory"), "logic": ("المنطق", "Logic"),
         "speed": ("سرعة المعالجة", "Processing speed"), "deep": ("التركيز العميق", "Deep focus")}
# palette.generated.ts
DARK = dict(bg="#0E1624", surface="#182030", text="#F5F2E9",
            skill=dict(focus="#37D8C9", memory="#BF9BFE", logic="#71BFFF", speed="#FC9382", deep="#E7DDC8"),
            soft=dict(focus="#063836", memory="#332647", logic="#163045", speed="#44241F", deep="#322D22"),
            block=dict(focus="#37D8C9", memory="#B688FE", logic="#6BB9F8", speed="#FA8978", deep="#E7DDC8"))
LIGHT = dict(bg="#F9F7F1", surface="#FEFDFB", text="#161F30",
             skill=dict(focus="#02736E", memory="#7444B4", logic="#1666AA", speed="#A1523E", deep="#6A5742"),
             soft=dict(focus="#CEF0ED", memory="#EEE7FF", logic="#DBEEFE", speed="#FFE4DF", deep="#F0EBE0"),
             block=dict(focus="#37D8C9", memory="#B688FE", logic="#6BB9F8", speed="#FA8978", deep="#E2D6BE"))
INK = "#0E1624"   # onSkillBlock, both schemes


def glyph(skill, color="currentColor", sw=2.2):
    """CategoryGlyph geometry (24 x 24), as paths."""
    st = f'fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"'
    if skill == "focus":
        return (f'<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" {st}/>'
                f'<path d="M7.8 12a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0" {st}/>'
                f'<path d="M10.6 12a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0 -2.8 0Z" fill="{color}"/>')
    if skill == "memory":
        r = lambda x, y: f"M{x + 2} {y}h3.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1 -2 2h-3.5a2 2 0 0 1 -2 -2v-3.5a2 2 0 0 1 2 -2Z"
        return (f'<path d="{r(3, 3)}" fill="{color}"/><path d="{r(13.5, 3)}" {st}/>'
                f'<path d="{r(3, 13.5)}" {st}/><path d="{r(13.5, 13.5)}" fill="{color}"/>')
    if skill == "logic":
        return (f'<path d="M12 3 L21 19 H3 Z" {st}/>'
                f'<path d="M12 10 L15.5 16 H8.5 Z" fill="{color}"/>')
    if skill == "speed":
        return (f'<path d="M5 5 L12 12 L5 19" {st}/>'
                f'<path d="M12 5 L19 12 L12 19" {st} opacity="0.55"/>')
    return (f'<path d="M8.4 8a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0 -7.2 0Z" fill="{color}"/>'
            f'<path d="M3.5 15.5 Q7.75 12.5 12 15.5 T20.5 15.5" {st}/>'
            f'<path d="M3.5 19.5 Q7.75 16.5 12 19.5 T20.5 19.5" {st} opacity="0.5"/>')


# CategoryPattern cells (one seamless period each); the app draws them at 1 px, 16 % opacity, in the ink colour.
# speed: the app rotates vertical lines by 35 deg; here the same 18-unit spacing at a rational slope
# (4x + 3y = 90 k, about 37 deg off vertical) so the cell tiles without seams.
PATTERN = {
    "focus": (60, 60, lambda c: f'<path d="M8 30a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M20 30a10 10 0 1 0 20 0a10 10 0 1 0 -20 0" fill="none" stroke="{c}" stroke-width="1"/>'),
    "memory": (22, 22, lambda c: f'<path d="M9.4 11a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z" fill="{c}"/>'),
    "logic": (40, 34.64, lambda c: f'<path d="M0 34.64 L20 0 L40 34.64 Z" fill="none" stroke="{c}" stroke-width="1"/>'),
    "speed": (22.5, 30, lambda c: "".join(
        f'<path d="M{(k * 90 - 3 * y0) / 4:.3f} {y0} L{(k * 90 - 3 * y1) / 4:.3f} {y1}" stroke="{c}" stroke-width="1"/>'
        for k in (0, 1, 2) for y0, y1 in [(-4, 34)])),
    "deep": (80, 24, lambda c: f'<path d="M0 12 Q20 4 40 12 T80 12" fill="none" stroke="{c}" stroke-width="1"/>'),
}


def pattern_def(skill, color, opacity, pid):
    w, h, body = PATTERN[skill]
    return (f'<pattern id="{pid}" width="{w}" height="{h}" patternUnits="userSpaceOnUse">'
            f'<g opacity="{opacity}">{body(color)}</g></pattern>')


def tile(skill, scheme=DARK, w=112, h=124, label=False):
    """CategoryTile: flat skillBlock colour, ink pattern at 16 %, ink glyph 32 at 12 padding (as in the app)."""
    pid = f"pat-{skill}"
    lab = (f'<text x="{w - 12}" y="{h - 16}" direction="rtl" text-anchor="start" font-family="Plex" font-weight="600" '
           f'font-size="{15 if len(NAMES[skill][0]) < 10 else 13}" fill="{INK}">{NAMES[skill][0]}</text>') if label else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{pattern_def(skill, INK, 0.16, pid)}<clipPath id="c-{skill}"><rect width="{w}" height="{h}" rx="22"/></clipPath></defs>'
            f'<g clip-path="url(#c-{skill})"><rect width="{w}" height="{h}" fill="{scheme["block"][skill]}"/>'
            f'<rect width="{w}" height="{h}" fill="url(#{pid})"/></g>'
            f'<g transform="translate({w - 12 - 32} 12) scale({32 / 24})">{glyph(skill, INK)}</g>{lab}</svg>')


def pattern_svg(skill, color="currentColor"):
    w, h, body = PATTERN[skill]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'{body(color)}</svg>\n')


def _simulate(hex_, key):
    """Apply a CVD matrix in linear RGB (as the SVG filters do) and return OKLab."""
    lin = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    rgb = [lin(int(hex_[i:i + 2], 16) / 255) for i in (1, 3, 5)]
    if key != "normal":
        m = [float(x) for x in CVD[key].split()]
        rgb = [max(0.0, min(1.0, sum(m[r * 5 + c] * rgb[c] for c in range(3)))) for r in range(3)]
    r, g, b = rgb
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m_ = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s_ = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m_ - 0.0040720468 * s_,
            1.9779984951 * l - 2.4285922050 * m_ + 0.4505937099 * s_,
            0.0259040371 * l + 0.7827717662 * m_ - 0.8086757660 * s_)


def separation(key, colours):
    """Smallest OKLab distance (x100) between any two of the colours under a simulation, and that pair."""
    best = (1e9, None)
    for i, a in enumerate(ORDER):
        for b in ORDER[i + 1:]:
            pa, pb = _simulate(colours[a], key), _simulate(colours[b], key)
            d = 100 * sum((x - y) ** 2 for x, y in zip(pa, pb)) ** 0.5
            best = min(best, (d, (a, b)))
    return best


SEP = {k: separation(k, DARK["block"])[0] for k in ("normal", "gray", "protan", "deutan", "tritan")}


FONT_CSS = "".join(f"@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-{w}.ttf);font-weight:{w}}}" for w in (400, 500, 600, 700))
CVD_DEFS = "<svg width='0' height='0' style='position:absolute'><defs>" + "".join(
    f"<filter id='{k}'><feColorMatrix type='matrix' values='{v}'/></filter>" for k, v in CVD.items()) + "</defs></svg>"


def sheet():
    def row(title, filt, scheme=DARK, bg=DARK["bg"]):
        style = f' style="filter:url(#{filt})"' if filt else ""
        tiles = "".join(f'<div class="t">{tile(k, scheme, label=True)}</div>' for k in ORDER)
        dist = f'<span class="d">أقرب لونين: ΔE {SEP[filt or "normal"]:.0f}</span>' if scheme is DARK else ""
        return (f'<div class="row" style="background:{bg}"><div class="lab" style="color:{scheme["text"]}">{title}{dist}</div>'
                f'<div class="tiles"{style}>{tiles}</div></div>')
    rows = (row("رؤية عادية · داكن", None) + row("رمادي", "gray") + row("Protanopia", "protan") +
            row("Deuteranopia", "deutan") + row("Tritanopia", "tritan") +
            row("رؤية عادية · فاتح", None, LIGHT, LIGHT["bg"]))
    # glyph + pattern + text colour on surfaces, both schemes
    chips = ""
    for sc, nm in ((DARK, "داكن"), (LIGHT, "فاتح")):
        items = "".join(
            f'<div class="chip" style="background:{sc["soft"][k]};color:{sc["skill"][k]}">'
            f'<svg width="28" height="28" viewBox="0 0 24 24">{glyph(k, sc["skill"][k])}</svg>'
            f'<span>{NAMES[k][0]}</span><i>{contrast(sc["skill"][k], sc["soft"][k]):.1f}:1</i></div>' for k in ORDER)
        chips += f'<div class="row" style="background:{sc["bg"]}"><div class="lab" style="color:{sc["text"]}">الشارة · {nm}</div><div class="tiles">{items}</div></div>'
    pats = "".join(
        f'<div class="p"><svg width="280" height="120"><defs>{pattern_def(k, DARK["skill"][k], 0.9, "pp" + k)}</defs>'
        f'<rect width="280" height="120" rx="14" fill="{DARK["surface"]}"/><rect width="280" height="120" rx="14" fill="url(#pp{k})"/></svg>'
        f'<p>{NAMES[k][0]} · {NAMES[k][1]} · {k}-pattern.svg</p></div>' for k in ORDER)
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;background:#070B12;color:#E6EAF2;font-family:Plex;padding:34px 40px;width:1520px}}
h1{{font-size:30px;margin:0 0 6px}} .sub{{color:#9AA6BA;margin:0 0 20px;font-size:17px}}
.row{{display:flex;align-items:center;gap:20px;border-radius:16px;padding:14px 20px;margin-bottom:12px}}
.lab{{width:200px;font-weight:600;font-size:17px;display:flex;flex-direction:column}} .d{{font-weight:400;font-size:13px;opacity:.7;margin-top:4px}} .tiles{{display:flex;gap:18px}}
.chip{{display:flex;align-items:center;gap:10px;border-radius:999px;padding:8px 16px 8px 18px;font-weight:600;font-size:16px}} .chip i{{font-style:normal;font-weight:400;font-size:13px;opacity:.8}}
.pats{{display:flex;gap:16px;margin-top:8px;justify-content:flex-start}} .p p{{font-size:13px}} .p p{{margin:8px 0 0;color:#9AA6BA;text-align:center}}
</style></head><body dir="rtl">{CVD_DEFS}<h1>هوية الفئات الخمس</h1>
<p class="sub">لون وشكل ونمط لكل فئة. الشكل والنمط يحملان المعنى، فتبقى الفئات مميّزة بالرمادي وفي كل أنواع عمى الألوان. المحاكاة: Machado وآخرون 2009 بشدة كاملة.</p>
{rows}{chips}<div class="pats">{pats}</div></body></html>"""
    os.makedirs(SRC, exist_ok=True)
    p = os.path.join(SRC, "categories-sheet.html")
    open(p, "w").write(html)
    return p


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for k in ORDER:
        open(os.path.join(OUT, f"{k}-glyph.svg"), "w").write(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">{glyph(k)}</svg>\n')
        open(os.path.join(OUT, f"{k}-pattern.svg"), "w").write(pattern_svg(k))
        open(os.path.join(OUT, f"{k}-tile.svg"), "w").write(tile(k, DARK) + "\n")
        open(os.path.join(OUT, f"{k}-tile-light.svg"), "w").write(tile(k, LIGHT) + "\n")
    json.dump({"source": "brain-rot-recovery/src/theme/palette.generated.ts + src/ui/CategoryArt.tsx",
               "categories": {k: {"name_ar": NAMES[k][0], "name_en": NAMES[k][1],
                                  "dark": {"skill": DARK["skill"][k], "soft": DARK["soft"][k], "block": DARK["block"][k]},
                                  "light": {"skill": LIGHT["skill"][k], "soft": LIGHT["soft"][k], "block": LIGHT["block"][k]},
                                  "on_block": INK,
                                  "contrast": {"dark_skill_on_bg": round(contrast(DARK["skill"][k], DARK["bg"]), 2),
                                               "dark_skill_on_soft": round(contrast(DARK["skill"][k], DARK["soft"][k]), 2),
                                               "ink_on_block_dark": round(contrast(INK, DARK["block"][k]), 2),
                                               "light_skill_on_bg": round(contrast(LIGHT["skill"][k], LIGHT["bg"]), 2),
                                               "light_skill_on_soft": round(contrast(LIGHT["skill"][k], LIGHT["soft"][k]), 2),
                                               "ink_on_block_light": round(contrast(INK, LIGHT["block"][k]), 2)}}
                              for k in ORDER}},
              open(os.path.join(OUT, "categories.json"), "w"), ensure_ascii=False, indent=1)
    sep = {k: dict(zip(("min_oklab_x100", "closest_pair"), separation(k, DARK["block"]))) for k in SEP}
    d = json.load(open(os.path.join(OUT, "categories.json")))
    d["block_colour_separation_dark"] = sep
    json.dump(d, open(os.path.join(OUT, "categories.json"), "w"), ensure_ascii=False, indent=1)
    for k, v in sep.items():
        print(k, round(v["min_oklab_x100"], 1), v["closest_pair"])
    jf = os.path.join(SRC, "jobs-categories.json")
    json.dump([{"in": sheet(), "out": os.path.join(OUT, "sheet.png"), "w": 1600, "h": 1500, "scale": 1}], open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    print("ok")
