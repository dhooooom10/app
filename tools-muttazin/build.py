"""Build every production file of «متّزن | Muttazin» into muttazin-brand/ (logos, construction grid, icons).

python3 tools-muttazin/build.py
"""
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from PIL import Image  # noqa: E402

import brand  # noqa: E402
from brand import BRAND, GEOM, ROOT, FONTS, lockup, icon_svg, symbol_raw, symbol_pieces  # noqa: E402
from geom import to_d, transform, union, text_outline  # noqa: E402

JOBS = []


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def png(svg_path, out, w, h, transparent=True, bg=None):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    JOBS.append({"in": svg_path, "out": out, "w": int(round(w)), "h": int(round(h)), "transparent": transparent,
                 **({"bg": bg} if bg else {})})


def flush():
    global JOBS
    if not JOBS:
        return
    jf = os.path.join(ROOT, ".jobs.json")
    with open(jf, "w") as f:
        json.dump(JOBS, f)
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    os.remove(jf)
    JOBS = []


# ------------------------------------------------------------------ logos
def build_logos():
    for kind in ("horizontal", "vertical", "symbol"):
        for way in ("color", "reverse", "white", "black"):
            svg, W, H = lockup(kind, way)
            p = os.path.join(ROOT, "logo", kind, f"muttazin-{kind}-{way}.svg")
            write(p, svg)
            s = 4096 / max(W, H)
            png(p, p.replace(".svg", ".png"), W * s, H * s)
    for way in ("color", "reverse", "white", "black"):
        svg, W, H = lockup("wordmark", way)
        p = os.path.join(ROOT, "logo", "wordmark", f"muttazin-wordmark-{way}.svg")
        write(p, svg)
        s = 4096 / max(W, H)
        png(p, p.replace(".svg", ".png"), W * s, H * s)


def label(text, x, y, size=18, fill="#4A5061", font="Inter.ttf", wght=500, anchor="start"):
    if not text:
        return ""
    p, w = text_outline(text, os.path.join(FONTS, font), size, wght)
    if anchor == "middle":
        x -= w / 2
    elif anchor == "end":
        x -= w
    return f'<path d="{to_d(transform(p, 1, x, y))}" fill="{fill}"/>'


def build_grid():
    """Construction drawing in native units: two rounded squares, radius = ¼ side, overlap 210."""
    a, b, o = symbol_raw()
    ab, bb, ob = a.bounds, b.bounds, o.bounds
    m = 150
    x0, y0, x1, y1 = min(ab[0], bb[0]) - m - 190, ab[1] - m - 330, ab[2] + m + 190, bb[3] + m + 190
    W, H = x1 - x0, y1 - y0
    lines = []
    gx = int(x0 // 10 * 10)
    while gx <= x1:
        if gx % 10 == 0:
            major = gx % 50 == 0
            lines.append(f'<line x1="{gx}" y1="{y0}" x2="{gx}" y2="{y1}" stroke="{"#D5D8DF" if major else "#ECEDF1"}" stroke-width="{1.1 if major else .6}"/>')
        gx += 10
    gy = int(y0 // 10 * 10)
    while gy <= y1:
        major = gy % 50 == 0
        lines.append(f'<line x1="{x0}" y1="{gy}" x2="{x1}" y2="{gy}" stroke="{"#D5D8DF" if major else "#ECEDF1"}" stroke-width="{1.1 if major else .6}"/>')
        gy += 10
    G, T = "#B26F0E", "#0E6A86"
    sa, sb, ov = GEOM["sa"], GEOM["sb"], GEOM["ov"]
    X = sb / 2
    body = (f'<path d="{to_d(a)}" fill="{BRAND["gold"]}" fill-opacity=".55"/>'
            f'<path d="{to_d(b)}" fill="{BRAND["turq"]}" fill-opacity=".55"/>'
            f'<path d="{to_d(o)}" fill="{BRAND["night"]}" fill-opacity=".85"/>')
    g = []
    # radius circles
    ra, rb = sa * .25, sb * .25
    g.append(f'<circle cx="{ab[2]-ra}" cy="{ab[1]+ra}" r="{ra}" fill="none" stroke="{G}" stroke-width="2" stroke-dasharray="6 5"/>')
    g.append(f'<circle cx="{bb[0]+rb}" cy="{bb[3]-rb}" r="{rb}" fill="none" stroke="{T}" stroke-width="2" stroke-dasharray="6 5"/>')
    # dimension lines
    def dim(xa, ya, xb, yb, text, col, off=0, vertical=False):
        out = [f'<line x1="{xa}" y1="{ya}" x2="{xb}" y2="{yb}" stroke="{col}" stroke-width="2"/>']
        for (px, py) in ((xa, ya), (xb, yb)):
            if vertical:
                out.append(f'<line x1="{px-10}" y1="{py}" x2="{px+10}" y2="{py}" stroke="{col}" stroke-width="2"/>')
            else:
                out.append(f'<line x1="{px}" y1="{py-10}" x2="{px}" y2="{py+10}" stroke="{col}" stroke-width="2"/>')
        if vertical:
            out.append(label(text, xa + 16, (ya + yb) / 2 + 7, 20, col))
        else:
            out.append(label(text, (xa + xb) / 2, ya - 14, 20, col, anchor="middle"))
        return "".join(out)
    g.append(dim(ab[0], ab[1] - 60, ab[2], ab[1] - 60, f"A = {sa}  · income", G))
    g.append(dim(bb[0], bb[3] + 70, bb[2], bb[3] + 70, f"B = {sb}  · spending", T))
    g.append(dim(ob[0], ob[1], ob[2], ob[1], "", "#0C0F16"))
    g.append(label(f"overlap = {ov}", ob[0] + 18, ob[1] + 40, 19, "#FFF8EC"))
    g.append(dim(ab[2] + 60, ab[1], ab[2] + 60, ab[1] + ra, "r = A/4", G, vertical=True))
    # clear space box (x = B/2 = 190)
    ux0, uy0, ux1, uy1 = bb[0] - X, ab[1] - X, ab[2] + X, bb[3] + X
    g.append(f'<rect x="{ux0}" y="{uy0}" width="{ux1-ux0}" height="{uy1-uy0}" fill="none" stroke="#8A90A0" stroke-width="2" stroke-dasharray="10 8"/>')
    g.append(f'<rect x="{bb[0]-X}" y="{bb[3]}" width="{X}" height="{X}" fill="{BRAND["turq"]}" fill-opacity=".18" stroke="{T}" stroke-width="1.5"/>')
    g.append(label("x = B/2", bb[0] - X + 8, bb[3] + X / 2 + 7, 18, T))
    notes = ["Muttazin symbol — construction", "A, B: squares, corner radius = side / 4", "B sits inside A's reach: B = 0.76 A",
             "overlap 210 on both axes  ·  grid 10 / 50 units", "clear space: x = B / 2 on every side"]
    for i, n in enumerate(notes):
        g.append(label(n, x0 + 24, y0 + 40 + i * 28, 19 if i else 22, "#1B2130" if i == 0 else "#4A5061", wght=600 if i == 0 else 500))
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {W} {H}" width="{W}" height="{H}"><title>متّزن — شبكة البناء</title>'
           f'<rect x="{x0}" y="{y0}" width="{W}" height="{H}" fill="#FAF9F6"/>' + "".join(lines) + body + "".join(g) + "</svg>")
    p = os.path.join(ROOT, "logo", "construction", "muttazin-symbol-construction-grid.svg")
    write(p, svg)
    png(p, p.replace(".svg", ".png"), W * 2, H * 2, transparent=False)


# ------------------------------------------------------------------ icons
def ico(path, size=1024, **kw):
    svg, _ = icon_svg(size=size, **kw)
    write(path, svg)
    return path


def build_ios():
    base = os.path.join(ROOT, "icon", "ios")
    one = os.path.join(base, "AppIcon.appiconset")
    allsz = os.path.join(base, "AppIcon-AllSizes.appiconset")
    src = os.path.join(ROOT, "icon", "src")
    master = ico(os.path.join(src, "icon-master-1024.svg"))
    master_s = ico(os.path.join(src, "icon-small-optical-1024.svg"), small=True)
    dark = ico(os.path.join(src, "icon-ios-dark-1024.svg"), bg=None)
    tint = dict(a="#FFFFFF", b="#A8A8A8", o="#5C5C5C", word="#fff", sub="#fff", dot="#fff", mono=False)
    tinted = ico(os.path.join(src, "icon-ios-tinted-1024.svg"), bg=None, way=tint)
    png(master, os.path.join(one, "AppIcon-1024.png"), 1024, 1024, transparent=False)
    png(dark, os.path.join(one, "AppIcon-1024-dark.png"), 1024, 1024)
    png(tinted, os.path.join(one, "AppIcon-1024-tinted.png"), 1024, 1024)
    write(os.path.join(one, "Contents.json"), json.dumps({
        "images": [
            {"filename": "AppIcon-1024.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"},
            {"appearances": [{"appearance": "luminosity", "value": "dark"}], "filename": "AppIcon-1024-dark.png",
             "idiom": "universal", "platform": "ios", "size": "1024x1024"},
            {"appearances": [{"appearance": "luminosity", "value": "tinted"}], "filename": "AppIcon-1024-tinted.png",
             "idiom": "universal", "platform": "ios", "size": "1024x1024"}],
        "info": {"author": "xcode", "version": 1}}, indent=2))
    spec = [("iphone", 20, 2), ("iphone", 20, 3), ("iphone", 29, 2), ("iphone", 29, 3), ("iphone", 40, 2),
            ("iphone", 40, 3), ("iphone", 60, 2), ("iphone", 60, 3), ("ipad", 20, 1), ("ipad", 20, 2),
            ("ipad", 29, 1), ("ipad", 29, 2), ("ipad", 40, 1), ("ipad", 40, 2), ("ipad", 76, 1), ("ipad", 76, 2),
            ("ipad", 83.5, 2), ("ios-marketing", 1024, 1)]
    images = []
    for idiom, pt, sc in spec:
        px = int(round(pt * sc))
        ptn = f"{pt:g}"
        fn = f"AppIcon-{ptn}x{ptn}@{sc}x.png"
        png(master_s if px <= 64 else master, os.path.join(allsz, fn), px, px, transparent=False)
        images.append({"filename": fn, "idiom": idiom, "scale": f"{sc}x", "size": f"{ptn}x{ptn}"})
    write(os.path.join(allsz, "Contents.json"), json.dumps({"images": images, "info": {"author": "xcode", "version": 1}}, indent=2))


def _argb(h):
    return "#FF" + h.lstrip("#").upper()


def vector_drawable(size_dp=108, circle_fit=0.60, mono=False):
    """Android VectorDrawable of the foreground (gradients via aapt:attr; API 24+)."""
    _, (s, dx, dy) = icon_svg(size=size_dp, bg=None, circle_fit=circle_fit)
    a, b, o = (transform(p, s, dx, dy) for p in symbol_pieces(mono))
    out = ['<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" '
           'xmlns:aapt="http://schemas.android.com/aapt"\n    android:width="108dp" android:height="108dp" '
           'android:viewportWidth="108" android:viewportHeight="108">\n']
    for p, fill in ((a, ("gold-hi", "gold-lo")), (b, ("turq-hi", "turq-lo")), (o, BRAND["ivory"])):
        d = to_d(p, 3)
        if mono:
            out.append(f'    <path android:fillColor="#FFFFFFFF" android:pathData="{d}"/>\n')
        elif isinstance(fill, tuple):
            bx = p.bounds
            out.append(f'    <path android:pathData="{d}">\n      <aapt:attr name="android:fillColor">\n'
                       f'        <gradient android:type="linear" android:startX="{bx[0]:.2f}" android:startY="{bx[1]:.2f}" '
                       f'android:endX="{bx[2]:.2f}" android:endY="{bx[3]:.2f}">\n'
                       f'          <item android:offset="0" android:color="{_argb(BRAND[fill[0]])}"/>\n'
                       f'          <item android:offset="1" android:color="{_argb(BRAND[fill[1]])}"/>\n'
                       f'        </gradient>\n      </aapt:attr>\n    </path>\n')
        else:
            out.append(f'    <path android:fillColor="{_argb(fill)}" android:pathData="{d}"/>\n')
    out.append("</vector>\n")
    return "".join(out)


def build_android():
    base = os.path.join(ROOT, "icon", "android", "res")
    src = os.path.join(ROOT, "icon", "src")
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    # adaptive foreground: farthest point of the symbol inside the 66dp safe circle (with margin → 60/108)
    fg = ico(os.path.join(src, "android-foreground-108.svg"), 1080, bg=None, circle_fit=0.60)
    monoway = dict(a="#FFFFFF", b="#FFFFFF", o="#FFFFFF", word="#fff", sub="#fff", dot="#fff", mono=True)
    mono = ico(os.path.join(src, "android-monochrome-108.svg"), 1080, bg=None, circle_fit=0.60, way=monoway)
    bgp = os.path.join(src, "android-background-108.svg")
    write(bgp, f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080"><defs>'
               f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{BRAND["night-2"]}"/><stop offset="1" stop-color="{BRAND["night"]}"/></linearGradient>'
               f'</defs><rect width="1080" height="1080" fill="url(#g)"/></svg>')
    legacy = ico(os.path.join(src, "android-legacy.svg"), 1024, radius=0.18, frac=0.60)
    legacy_s = ico(os.path.join(src, "android-legacy-small.svg"), 1024, radius=0.18, frac=0.60, small=True)
    roundi = ico(os.path.join(src, "android-round.svg"), 1024, radius=0.5, circle_fit=0.80)
    for d, k in dens.items():
        folder = os.path.join(base, f"mipmap-{d}")
        L, A = int(48 * k), int(108 * k)
        png(legacy_s if L <= 72 else legacy, os.path.join(folder, "ic_launcher.png"), L, L)
        png(roundi, os.path.join(folder, "ic_launcher_round.png"), L, L)
        png(fg, os.path.join(folder, "ic_launcher_foreground.png"), A, A)
        png(bgp, os.path.join(folder, "ic_launcher_background.png"), A, A, transparent=False)
        png(mono, os.path.join(folder, "ic_launcher_monochrome.png"), A, A)
    write(os.path.join(base, "drawable", "ic_launcher_foreground.xml"), vector_drawable())
    write(os.path.join(base, "drawable", "ic_launcher_monochrome.xml"), vector_drawable(mono=True))
    write(os.path.join(base, "drawable", "ic_launcher_background.xml"),
          '<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android">\n'
          f'    <gradient android:angle="270" android:startColor="{_argb(BRAND["night-2"])}" android:endColor="{_argb(BRAND["night"])}"/>\n</shape>\n')
    write(os.path.join(base, "values", "ic_launcher_background.xml"),
          f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{BRAND["night"]}</color>\n</resources>\n')
    adaptive = ('<?xml version="1.0" encoding="utf-8"?>\n'
                '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                '    <background android:drawable="@drawable/ic_launcher_background"/>\n'
                '    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
                '    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>\n'
                '</adaptive-icon>\n')
    write(os.path.join(base, "mipmap-anydpi-v26", "ic_launcher.xml"), adaptive)
    write(os.path.join(base, "mipmap-anydpi-v26", "ic_launcher_round.xml"), adaptive)
    play = ico(os.path.join(src, "playstore-512.svg"), 512, frac=0.60)
    png(play, os.path.join(ROOT, "icon", "android", "playstore-icon-512.png"), 512, 512, transparent=False)


def build_web():
    base = os.path.join(ROOT, "icon", "web")
    src = os.path.join(ROOT, "icon", "src")
    os.makedirs(base, exist_ok=True)
    full = ico(os.path.join(src, "web-rounded.svg"), 512, radius=0.22, frac=0.62)
    small = ico(os.path.join(src, "web-rounded-small.svg"), 512, radius=0.2, frac=0.66, small=True)
    maskable = ico(os.path.join(src, "web-maskable.svg"), 512, circle_fit=0.70)
    square = os.path.join(src, "icon-master-1024.svg")
    shutil.copy(small, os.path.join(base, "favicon.svg"))
    png(full, os.path.join(base, "icon-192.png"), 192, 192)
    png(full, os.path.join(base, "icon-512.png"), 512, 512)
    png(maskable, os.path.join(base, "icon-maskable-512.png"), 512, 512, transparent=False)
    png(square, os.path.join(base, "apple-touch-icon.png"), 180, 180, transparent=False)
    for s in (16, 32, 48):
        png(small, os.path.join(base, f".fav-{s}.png"), s, s)
    write(os.path.join(base, "site.webmanifest"), json.dumps({
        "name": "متّزن | Muttazin", "short_name": "متّزن", "lang": "ar", "dir": "rtl",
        "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                  {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                  {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
        "theme_color": BRAND["night"], "background_color": BRAND["night"], "display": "standalone"},
        ensure_ascii=False, indent=2))


def finish():
    base = os.path.join(ROOT, "icon", "web")
    imgs = [Image.open(os.path.join(base, f".fav-{s}.png")).convert("RGBA") for s in (16, 32, 48)]
    imgs[2].save(os.path.join(base, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=imgs[:2])
    for s in (16, 32, 48):
        os.remove(os.path.join(base, f".fav-{s}.png"))
    for folder in ("AppIcon.appiconset", "AppIcon-AllSizes.appiconset"):
        d = os.path.join(ROOT, "icon", "ios", folder)
        for f in os.listdir(d):
            if f.endswith(".png") and "dark" not in f and "tinted" not in f:
                Image.open(os.path.join(d, f)).convert("RGB").save(os.path.join(d, f))
    for f in ("apple-touch-icon.png", "icon-maskable-512.png"):
        Image.open(os.path.join(base, f)).convert("RGB").save(os.path.join(base, f))
    p = os.path.join(ROOT, "icon", "android", "playstore-icon-512.png")
    Image.open(p).convert("RGB").save(p)


if __name__ == "__main__":
    build_logos()
    build_grid()
    build_ios()
    build_android()
    build_web()
    flush()
    finish()
    print("done")
