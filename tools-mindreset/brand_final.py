"""Stage 2: the final MIND RESET mark (direction K) and its logo files.

    python3 tools-mindreset/brand_final.py

Writes mind-reset-brand/logo/ (symbol, horizontal, horizontal-rtl, vertical, symbol-small) in five colourways
(color-on-dark, color-on-light, white, black, mono) as SVG (paths only, text outlined) and transparent PNG with a
4096 px long side, plus mind-reset-brand/guide/img/{construction,lockups,clearspace,sizes}.png.
"""
import json
import math
import os
import subprocess

import brains_round5  # noqa: F401  registers K (wordmark style, fonts)
from brain6 import (ORDER, PEARL_V, CORAL_V, RX, RY, SKILL_DARK, SKILL_LIGHT, draw, fit_transform, on_ellipse,
                    top_strokes)
from marks import outline, text_svg, wordmark

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), "mind-reset-brand")
LOGO = os.path.join(ROOT, "logo")
IMG = os.path.join(ROOT, "guide", "img")
TMP = "/tmp/claude-0/s/848717869348/scratchpad/brand"
for d in (LOGO, IMG, TMP):
    os.makedirs(d, exist_ok=True)

FONTS = os.path.join(HERE, "fonts")
NAVY, NAVY_SURFACE, PAPER = "#0E1624", "#182030", "#F9F7F1"
TEXT_DARK, MUTED_DARK = "#F5F2E9", "#BCB7A9"      # app darkScheme text / textMuted
TEXT_LIGHT, MUTED_LIGHT = "#161F30", "#505866"    # app lightScheme text / textMuted
TEAL = "#37D8C9"

SW, GAP = 8.0, 6.0                                 # main mark: stroke and minimum visible gap, in a 100 box
SMALL = dict(sw=10.5, gap=7.0, pv=[0.08, 0.28, 0.48], cv=[0.6, 0.86], r=6.5, back_r=5.5)   # ≤ 40 px


def one(c):
    return {k: c for k in ORDER}


COLORWAYS = {
    "color-on-dark": dict(sym=SKILL_DARK, text=TEXT_DARK, tag=MUTED_DARK, preview=NAVY),
    "color-on-light": dict(sym=SKILL_LIGHT, text=TEXT_LIGHT, tag=MUTED_LIGHT, preview=PAPER),
    "white": dict(sym=one("#FFFFFF"), text="#FFFFFF", tag="#FFFFFF", preview="#2A2F38"),
    "black": dict(sym=one("#000000"), text="#000000", tag="#000000", preview="#FFFFFF"),
    "mono": dict(sym=one(TEAL), text=TEAL, tag=TEAL, preview=NAVY),
}


def symbol(colors, small=False):
    if small:
        return draw(top_strokes(**SMALL), colors, SMALL["sw"])
    return draw(top_strokes(sw=SW, gap=GAP), colors, SW)


def tag_fit(color, width):
    """Arabic tagline set to exactly the wordmark's width: the two languages share one measure."""
    _, (x0, _, x1, _) = outline("أعد تشغيل عقلك", "IBMPlexSansArabic-400.ttf", 100)
    size = 100 * width / (x1 - x0)
    d, w, (y0, y1) = text_svg("أعد تشغيل عقلك", "IBMPlexSansArabic-400.ttf", size, 0, 0, color)
    return f'<g transform="translate(0 {-y0:.2f})">{d}</g>', w, y1 - y0


def text_block(cw, s):
    """Wordmark over the tagline, both the same width. Returns (svg, w, h)."""
    wm, ww, wh = wordmark("K", cw["text"], size=s * 0.34)
    tg, tw, th = tag_fit(cw["tag"], ww)
    lead = s * 0.16
    return f'{wm}<g transform="translate(0 {wh + lead:.2f})">{tg}</g>', ww, wh + lead + th


def lockup(kind, cw, s=200.0):
    """kind: symbol | symbol-small | horizontal | horizontal-rtl | vertical. Returns (inner_svg, w, h)."""
    sym = lambda sz, x, y, small=False: (f'<svg viewBox="0 0 100 100" x="{x:.2f}" y="{y:.2f}" width="{sz:.2f}" '
                                         f'height="{sz:.2f}">{symbol(cw["sym"], small)}</svg>')
    if kind in ("symbol", "symbol-small"):
        return sym(100, 0, 0, kind == "symbol-small"), 100, 100
    tb, tw, th = text_block(cw, s)
    if kind == "vertical":
        ss = s * 1.3
        gap = s * 0.24
        w = max(ss, tw)
        return (sym(ss, (w - ss) / 2, 0) + f'<g transform="translate({(w - tw) / 2:.2f} {ss + gap:.2f})">{tb}</g>',
                w, ss + gap + th)
    gap = s * 0.2
    y = (s - th) / 2
    if kind == "horizontal":
        return sym(s, 0, 0) + f'<g transform="translate({s + gap:.2f} {y:.2f})">{tb}</g>', s + gap + tw, s
    # horizontal-rtl: for Arabic-first layouts the symbol leads from the right
    return f'<g transform="translate(0 {y:.2f})">{tb}</g>' + sym(s, tw + gap, 0), s + gap + tw, s


def svg_doc(inner, w, h, pad=0.0, bg=None):
    W, H = w + 2 * pad, h + 2 * pad
    back = f'<rect x="{-pad:.2f}" y="{-pad:.2f}" width="{W:.2f}" height="{H:.2f}" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad:.2f} {-pad:.2f} {W:.2f} {H:.2f}" '
            f'width="{W:.0f}" height="{H:.0f}">{back}{inner}</svg>'), W, H


def render(jobs):
    jf = os.path.join(TMP, "jobs.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)


def write(name, text):
    p = os.path.join(TMP, name)
    open(p, "w").write(text)
    return p


# ── Construction drawing ─────────────────────────────────────────────────────
def construction():
    raw = top_strokes(sw=SW, gap=GAP, raw=True)
    k, cx, cy = fit_transform(raw, SW)
    T = lambda p: (50 + (p[0] - cx) * k, 50 + (p[1] - cy) * k)
    ink, guide, acc = "#5C6880", "#7E8DA8", "#FCBE54"
    g = []
    # base ellipse of each hemisphere edge
    E = [T(on_ellipse(i / 120)) for i in range(121)]
    E += [T((100 - x, y)) for x, y in [on_ellipse(i / 120) for i in range(120, -1, -1)]]
    g.append(f'<path d="M{" L".join(f"{x:.2f} {y:.2f}" for x, y in E)}" fill="none" stroke="{guide}" stroke-width=".35" stroke-dasharray="1.2 1.2"/>')
    # axes
    g.append(f'<path d="M50 -6 V106 M-6 {T((0, 50))[1]:.2f} H106" stroke="{ink}" stroke-width=".3"/>')
    # valleys and lobe arcs
    for vs in (PEARL_V, CORAL_V):
        for side in (1, -1):
            for a, b in zip(vs, vs[1:]):
                p, q = on_ellipse(a), on_ellipse(b)
                if side < 0:
                    p, q = (100 - p[0], p[1]), (100 - q[0], q[1])
                P, Q = T(p), T(q)
                c = math.dist(P, Q)
                h = 0.3 * c
                R = (c * c / 4 + h * h) / (2 * h)
                mx, my = (P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2
                nx, ny = (Q[1] - P[1]) / c, -(Q[0] - P[0]) / c
                if nx * (mx - 50) + ny * (my - 50) < 0:
                    nx, ny = -nx, -ny
                oc = (mx - nx * (R - h), my - ny * (R - h))
                g.append(f'<circle cx="{oc[0]:.2f}" cy="{oc[1]:.2f}" r="{R:.2f}" fill="none" stroke="{ink}" stroke-width=".25"/>')
            for v in vs:
                p = on_ellipse(v)
                P = T(p if side > 0 else (100 - p[0], p[1]))
                g.append(f'<circle cx="{P[0]:.2f}" cy="{P[1]:.2f}" r=".9" fill="{acc}"/>')
    strokes = draw(top_strokes(sw=SW, gap=GAP), SKILL_DARK, SW).replace('stroke="#', 'stroke-opacity=".9" stroke="#')
    labels = [
        (f"{RX * 2:.0f} × {RY * 2:.0f}", "قطع ناقص الأساس", 52, -8),
        ("8", "سماكة الخط", 104, 30),
        ("≥ 6", "أقل فجوة ظاهرة", 104, 46),
        ("0.3 × الوتر", "انتفاخ كل فص", 104, 62),
        ("6.5 / 5.5", "نصف قطر الثنيتين", 104, 78),
    ]
    lab = "".join(f'<text x="{x}" y="{y}" fill="#F5F2E9" font-size="3.4" font-family="PlexL, Plex" font-weight="600">{a}</text>'
                  f'<text x="{x}" y="{y + 4.2}" fill="#9AA6BA" font-size="3" font-family="Plex">{b}</text>'
                  for a, b, x, y in labels)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -16 150 128" width="1500" height="1280">'
            f'<rect x="-14" y="-16" width="150" height="128" fill="{NAVY}"/>{"".join(g)}{strokes}{lab}</svg>')


FONT_CSS = f"""@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-400.ttf)}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-600.ttf);font-weight:600}}
@font-face{{font-family:PlexL;src:url(file://{FONTS}/IBMPlexSans-400.ttf)}}
@font-face{{font-family:PlexL;src:url(file://{FONTS}/IBMPlexSans-600.ttf);font-weight:600}}"""


def page(body, w, h, bg=NAVY, dir="rtl"):
    return (f'<!doctype html><html dir="{dir}"><head><meta charset="utf-8"><style>{FONT_CSS}'
            f'html,body{{margin:0;width:{w}px;height:{h}px;background:{bg};font-family:Plex,PlexL;color:#F5F2E9}}'
            f'</style></head><body>{body}</body></html>')


if __name__ == "__main__":
    jobs, made = [], []
    kinds = ["symbol", "symbol-small", "horizontal", "horizontal-rtl", "vertical"]
    for kind in kinds:
        for cname, cw in COLORWAYS.items():
            inner, w, h = lockup(kind, cw)
            doc, W, H = svg_doc(inner, w, h)
            base = f"{kind}-{cname}"
            open(os.path.join(LOGO, base + ".svg"), "w").write(doc)
            sc = 4096 / max(W, H)
            jobs.append({"in": os.path.join(LOGO, base + ".svg"), "out": os.path.join(LOGO, base + ".png"),
                         "w": round(W * sc), "h": round(H * sc), "scale": 1, "transparent": True})
            made.append(base)
    render(jobs)

    # guide images ────────────────────────────────────────────────────────────
    gj = [{"in": write("construction.html", page(construction(), 1500, 1280, dir="ltr")), "out": os.path.join(IMG, "construction.png"),
           "w": 1500, "h": 1280, "scale": 1}]
    # lockup sheet: every lockup in its two main colourways
    cells = []
    for kind in ["horizontal", "horizontal-rtl", "vertical", "symbol"]:
        for cname in ["color-on-dark", "color-on-light"]:
            cw = COLORWAYS[cname]
            inner, w, h = lockup(kind, cw)
            doc, _, _ = svg_doc(inner, w, h)
            cells.append(f'<div class="c" style="background:{cw["preview"]}"><div class="a">{doc.replace("<svg ", "<svg style=\"max-width:100%;max-height:100%\" ", 1)}</div>'
                         f'<p style="color:{cw["tag"]}">{kind} · {cname}</p></div>')
    sheet = page(f'<style>.g{{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:30px}}.c{{border-radius:18px;height:300px;display:flex;flex-direction:column;align-items:center;justify-content:center}}'
                 f'.a{{width:78%;height:200px;display:flex;align-items:center;justify-content:center}}p{{font:14px PlexL;margin:12px 0 0;direction:ltr}}</style><div class="g">{"".join(cells)}</div>', 1600, 1340)
    gj.append({"in": write("lockups.html", sheet), "out": os.path.join(IMG, "lockups.png"), "w": 1600, "h": 1340, "scale": 1})
    # colourways of the horizontal lockup
    cells = []
    for cname, cw in COLORWAYS.items():
        inner, w, h = lockup("horizontal", cw)
        doc, _, _ = svg_doc(inner, w, h)
        cells.append(f'<div class="c" style="background:{cw["preview"]}"><div class="a">{doc.replace("<svg ", "<svg style=\"max-width:100%;max-height:100%\" ", 1)}</div>'
                     f'<p style="color:{"#9AA6BA" if cname != "black" else "#555"}">{cname}</p></div>')
    sheet = page(f'<style>.g{{display:grid;grid-template-columns:1fr;gap:16px;padding:30px}}.c{{border-radius:16px;height:190px;display:flex;flex-direction:column;align-items:center;justify-content:center}}'
                 f'.a{{width:60%;height:130px;display:flex;align-items:center;justify-content:center}}p{{font:13px PlexL;margin:8px 0 0;direction:ltr}}</style><div class="g">{"".join(cells)}</div>', 1200, 1110)
    gj.append({"in": write("colourways.html", sheet), "out": os.path.join(IMG, "colourways.png"), "w": 1200, "h": 1110, "scale": 1})
    # clear space: x = a quarter of the symbol height, on every side
    cw = COLORWAYS["color-on-dark"]
    inner, w, h = lockup("horizontal", cw)
    x = 200 * 0.25
    box = (f'<rect x="{-x}" y="{-x}" width="{w + 2 * x}" height="{h + 2 * x}" fill="none" stroke="#FCBE54" stroke-width="2" stroke-dasharray="8 6"/>'
           f'<rect x="0" y="0" width="{w}" height="{h}" fill="none" stroke="#5C6880" stroke-width="1.5"/>'
           f'<rect x="{-x}" y="0" width="{x}" height="{x}" fill="#FCBE54" opacity=".35"/><text x="{-x / 2}" y="{x / 2 + 7}" fill="#FCBE54" font-size="22" text-anchor="middle" font-family="PlexL" font-weight="600">x</text>'
           f'<rect x="0" y="{-x}" width="{x}" height="{x}" fill="#FCBE54" opacity=".35"/><text x="{x / 2}" y="{-x / 2 + 7}" fill="#FCBE54" font-size="22" text-anchor="middle" font-family="PlexL" font-weight="600">x</text>')
    doc, W, H = svg_doc(box + inner, w, h, pad=x * 1.6, bg=NAVY)
    gj.append({"in": write("clearspace.html", page(doc.replace("<svg ", '<svg style="width:1400px;height:auto;display:block" ', 1), 1400, round(1400 * H / W))),
               "out": os.path.join(IMG, "clearspace.png"), "w": 1400, "h": round(1400 * H / W), "scale": 1})
    # sizes: standard vs small mark at the same pixel sizes
    rows = []
    for label, small in (("الرمز الأساسي", False), ("النسخة الصغيرة (40 بكسل فأقل)", True)):
        imgs = "".join(f'<div class="s"><svg viewBox="0 0 100 100" width="{px}" height="{px}">{symbol(SKILL_DARK, small)}</svg><span>{px}</span></div>'
                       for px in (128, 64, 40, 32, 24, 20, 16))
        rows.append(f'<div class="r"><b>{label}</b><div class="l">{imgs}</div></div>')
    gj.append({"in": write("sizes.html", page(f'<style>.r{{padding:26px 40px}}b{{font-size:22px;display:block;margin-bottom:16px}}.l{{display:flex;gap:34px;align-items:flex-end;direction:ltr}}'
                                               f'.s{{display:flex;flex-direction:column;align-items:center;gap:10px}}span{{font:13px PlexL;color:#9AA6BA}}</style>{"".join(rows)}', 1100, 520)),
               "out": os.path.join(IMG, "sizes.png"), "w": 1100, "h": 520, "scale": 2})
    render(gj)
    print(len(made), "logo files x2 (svg+png)")
