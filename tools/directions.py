"""Build the three exploratory directions: symbol, icon, lockup and a test sheet each.

python3 directions.py <outdir> <fontsdir>
"""
import json
import subprocess
import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from marks import fit, mark_A2, mark_A3, mark_B, mark_C2, to_d, transform, union  # noqa: E402
from textpath import text_path  # noqa: E402
from wordmark import word_wird  # noqa: E402

OUT, FONTS = sys.argv[1], sys.argv[2]
HERE = __file__.rsplit("/", 1)[0]

COL = dict(green="#0D3B30", emerald="#14634F", gold="#B39256", ivory="#F4EEE2", ink="#18211E", white="#FFFFFF")


def sym_A():
    p, _ = mark_A3()
    p, _ = fit(p, size=1000)
    return [(p, "main")]


def sym_B():
    f, b = mark_B()
    both = union(f, b)
    x0, y0, x1, y1 = both.bounds
    s = 1000 / max(x1 - x0, y1 - y0)
    dx, dy = 500 - (x0 + x1) / 2 * s, 500 - (y0 + y1) / 2 * s
    return [(transform(f, s, dx, dy), "main"), (transform(b, s, dx, dy), "accent")]


def sym_C():
    k, a, (w, h) = mark_C2()
    s = 1000 / max(w, h)
    dx, dy = 500 - w * s / 2, 500 - h * s / 2
    return [(transform(k, s, dx, dy), "main"), (transform(a, s, dx, dy), "accent")]


DIRS = {
    "A": dict(fn=sym_A, title="واو الشريط", font="ElMessiri-700", icon_size=0.56, oy=0, ox=0),
    "B": dict(fn=sym_B, title="الرَّحْل", font="ElMessiri-700", icon_size=0.58, oy=0, ox=0),
    "C": dict(fn=sym_C, title="ختم الكوفي", font="ElMessiri-700", icon_size=0.54, oy=0, ox=0),
}


def g_sym(parts, main, accent, s=1.0, dx=0.0, dy=0.0):
    out = []
    for p, role in parts:
        out.append(f'<path d="{to_d(p)}" fill="{main if role == "main" else accent}"/>')
    return f'<g transform="translate({dx:.2f},{dy:.2f}) scale({s:.5f})">' + "".join(out) + "</g>"


def icon_svg(parts, cfg, bg=COL["green"], main=COL["ivory"], accent=COL["gold"], size=1024):
    s = size * cfg["icon_size"] / 1000
    off = (size - 1000 * s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
            f'<rect width="{size}" height="{size}" fill="{bg}"/>'
            + g_sym(parts, main, accent, s, off + cfg["ox"] * s, off + cfg["oy"] * s) + "</svg>")


def lockup_h(parts, cfg, ink, accent, sub_col):
    """Horizontal RTL lockup: [القرآن الكريم | وِرد  ◼symbol] — symbol on the right."""
    size = 300
    d, kas, w, box = word_wird(f"{FONTS}/{cfg['font']}.ttf", size)
    sub, sw, _, _ = text_path("القرآن الكريم", f"{FONTS}/IBMPlexSansArabic-500.ttf", 92)
    sym_h = 330
    gap1, gap2 = 90, 70
    total = sw + gap2 + 4 + gap2 + w + gap1 + sym_h
    x = 0
    o = [f'<path d="{sub}" transform="translate({x},40)" fill="{sub_col}"/>']
    x += sw + gap2
    o.append(f'<rect x="{x}" y="-170" width="4" height="250" fill="{accent}"/>')
    x += 4 + gap2
    o.append(f'<g transform="translate({x},0)"><path d="{d}" fill="{ink}"/><path d="{kas}" fill="{accent}"/></g>')
    x += w + gap1
    o.append(g_sym(parts, ink, accent, sym_h / 1000, x, -sym_h * 0.62))
    return "".join(o), total


def sheet(key, cfg):
    parts = cfg["fn"]()
    icon = icon_svg(parts, cfg)
    open(f"{OUT}/dir{key}_icon.svg", "w").write(icon)
    mono_w = icon_svg(parts, cfg, bg="#111111", main="#FFFFFF", accent="#FFFFFF")
    mono_b = icon_svg(parts, cfg, bg="#FFFFFF", main="#111111", accent="#111111")
    lock, lw = lockup_h(parts, cfg, COL["green"], COL["gold"], COL["emerald"])
    sym_big = g_sym(parts, COL["ivory"], COL["gold"], 0.62, 190, 190)
    data = dict(key=key, title=cfg["title"])
    html = TEMPLATE.replace("%ICON%", icon).replace("%MONOW%", mono_w).replace("%MONOB%", mono_b) \
        .replace("%LOCK%", f'<svg viewBox="-20 -260 {lw + 40} 420" width="760">{lock}</svg>') \
        .replace("%BIG%", f'<svg viewBox="0 0 1000 1000" width="440" height="440"><rect width="1000" height="1000" fill="{COL["green"]}"/>{sym_big}</svg>') \
        .replace("%TITLE%", cfg["title"]).replace("%KEY%", key).replace("%FONTS%", FONTS)
    open(f"{OUT}/dir{key}_sheet.html", "w").write(html)
    subprocess.run(["node", f"{HERE}/render.js", f"{OUT}/dir{key}_sheet.html", f"{OUT}/dir{key}_sheet.png", "1600", "1240"], check=True)
    return data


TEMPLATE = r"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{font-family:Plex;src:url(file://%FONTS%/IBMPlexSansArabic-400.ttf)}
@font-face{font-family:Plex;font-weight:600;src:url(file://%FONTS%/IBMPlexSansArabic-600.ttf)}
@font-face{font-family:PlexL;src:url(file://%FONTS%/IBMPlexSans-500.ttf)}
body{margin:0;background:#EFE9DD;font-family:Plex,PlexL;color:#18211E;width:1600px;height:1240px}
.wrap{padding:48px 56px;display:grid;grid-template-columns:440px 1fr;gap:40px}
h1{font-size:30px;margin:0 0 4px;font-weight:600}.k{font-family:PlexL;color:#14634F;font-size:15px;letter-spacing:.08em}
.lab{font-size:15px;color:#4E5B55;margin:0 0 12px}
.card{background:#FBF8F2;border-radius:14px;padding:24px 28px;margin-bottom:24px}
.row{display:flex;gap:26px;align-items:flex-end;flex-wrap:wrap;direction:ltr}
.cap{font-family:PlexL;font-size:13px;color:#4E5B55;text-align:center;margin-top:6px}
.ic svg{display:block;width:100%;height:auto}
.sq{border-radius:22.37%;overflow:hidden}.ci{border-radius:50%;overflow:hidden}
.td{border-radius:50% 50% 50% 14%;overflow:hidden}.rs{border-radius:16%;overflow:hidden}
.ad{position:relative;width:160px;height:160px;overflow:hidden;border-radius:10px}
.ad .safe{position:absolute;inset:calc(160px*21/108);border:2px dashed #E9C46A;border-radius:50%}
.ad .vis{position:absolute;inset:calc(160px*18/108);border:1.5px solid rgba(255,255,255,.7);border-radius:50%}
.gs{filter:grayscale(1)}
</style></head><body><div class="wrap">
<div><div class="k">DIRECTION %KEY%</div><h1>%TITLE%</h1><div style="margin-top:20px">%BIG%</div>
<div class="card" style="margin-top:24px"><p class="lab">النسخة الأحادية والرمادية</p><div class="row">
<div><div class="ic sq" style="width:110px">%MONOW%</div><div class="cap">white</div></div>
<div><div class="ic sq" style="width:110px">%MONOB%</div><div class="cap">black</div></div>
<div><div class="ic sq gs" style="width:110px">%ICON%</div><div class="cap">grayscale</div></div></div></div></div>
<div>
<div class="card"><p class="lab">الأيقونة بالمقاسات الفعلية (px) داخل قناع iOS</p><div class="row">
<div><div class="ic sq" style="width:256px">%ICON%</div><div class="cap">1024 (shown 256)</div></div>
<div><div class="ic sq" style="width:180px">%ICON%</div><div class="cap">180</div></div>
<div><div class="ic sq" style="width:120px">%ICON%</div><div class="cap">120</div></div>
<div><div class="ic sq" style="width:60px">%ICON%</div><div class="cap">60</div></div>
<div><div class="ic sq" style="width:40px">%ICON%</div><div class="cap">40</div></div>
<div><div class="ic sq" style="width:29px">%ICON%</div><div class="cap">29</div></div>
<div><div class="ic sq" style="width:20px">%ICON%</div><div class="cap">20</div></div></div></div>
<div class="card"><p class="lab">الأقنعة: iOS · دائرة · قطرة · مربع مدوّر · Adaptive 108dp (الدائرة المتقطعة = 66dp آمنة)</p><div class="row">
<div><div class="ic sq" style="width:150px">%ICON%</div><div class="cap">iOS</div></div>
<div><div class="ic ci" style="width:150px">%ICON%</div><div class="cap">circle</div></div>
<div><div class="ic td" style="width:150px">%ICON%</div><div class="cap">teardrop</div></div>
<div><div class="ic rs" style="width:150px">%ICON%</div><div class="cap">squircle-ish</div></div>
<div><div class="ad ic">%ICON%<div class="vis"></div><div class="safe"></div></div><div class="cap">adaptive</div></div></div></div>
<div class="card"><p class="lab">الشعار الأفقي (مبدئي)</p><div style="direction:ltr">%LOCK%</div></div>
</div></div></body></html>"""

if __name__ == "__main__":
    res = [sheet(k, c) for k, c in DIRS.items()]
    print(json.dumps(res, ensure_ascii=False))
