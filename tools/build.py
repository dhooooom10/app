"""Build every production file of the «وِرد» identity into wird-brand/.

python3 tools/build.py            (fonts are read from wird-brand/tokens/fonts)
"""
import io
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "wird-brand"))
sys.path.insert(0, HERE)
from PIL import Image  # noqa: E402

from brand import FULL, PALETTE, col, icon_svg, lockup, symbol, symbol_raw, text_path, to_d, union  # noqa: E402
from brand import FONTS, transform, d_to_path  # noqa: E402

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
    json.dump(JOBS, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    os.remove(jf)
    JOBS = []


# ------------------------------------------------------------------ logos
def build_logos():
    t_fit = symbol()[2]["scale"] * FULL["t"]          # one board width = clear-space unit x
    for kind in ("horizontal", "vertical", "symbol"):
        for way in ("color", "reverse", "white", "black"):
            pad = t_fit if kind == "symbol" else None
            svg, W, H = lockup(kind, way, pad=pad)
            name = f"wird-{kind}-{way}"
            p = os.path.join(ROOT, "logo", kind, name + ".svg")
            write(p, svg)
            s = 4096 / max(W, H)
            png(p, p.replace(".svg", ".png"), W * s, H * s)
    # wordmark alone (useful for headers), colour + mono
    for way in ("color", "white", "black"):
        svg, W, H = lockup("wordmark", way)
        p = os.path.join(ROOT, "logo", "wordmark", f"wird-wordmark-{way}.svg")
        write(p, svg)
        s = 4096 / max(W, H)
        png(p, p.replace(".svg", ".png"), W * s, H * s)


def label(text, x, y, size=18, fill="#56625D", anchor="start", font="IBMPlexSans-500.ttf"):
    d, w, _, _ = text_path(text, os.path.join(FONTS, font), size)
    if anchor == "middle":
        x -= w / 2
    elif anchor == "end":
        x -= w
    return f'<path d="{d}" transform="translate({x:.1f},{y:.1f})" fill="{fill}"/>'


def build_grid():
    """Construction drawing of the symbol in its native 1000-unit coordinates."""
    import math
    st, bk, g = symbol_raw()
    X, a, t = g["X"], math.radians(g["a"]), g["t"]
    b = union(st, bk).bounds
    m = 120
    x0, y0, x1, y1 = b[0] - m, b[1] - m - 40, b[2] + m, b[3] + m
    W, H = x1 - x0, y1 - y0
    grid = []
    gx = math.floor(x0 / 25) * 25
    while gx <= x1:
        major = gx % 100 == 0
        grid.append(f'<line x1="{gx}" y1="{y0}" x2="{gx}" y2="{y1}" stroke="{"#C9D3CE" if major else "#E3E8E5"}" stroke-width="{1.2 if major else 0.7}"/>')
        gx += 25
    gy = math.floor(y0 / 25) * 25
    while gy <= y1:
        major = gy % 100 == 0
        grid.append(f'<line x1="{x0}" y1="{gy}" x2="{x1}" y2="{gy}" stroke="{"#C9D3CE" if major else "#E3E8E5"}" stroke-width="{1.2 if major else 0.7}"/>')
        gy += 25
    G = "#14634F"
    gold = "#8A6D3B"
    guides = []
    L = 700
    for u in ((math.cos(a), -math.sin(a)), (-math.cos(a), -math.sin(a))):
        guides.append(f'<line x1="{X[0]-u[0]*L}" y1="{X[1]-u[1]*L}" x2="{X[0]+u[0]*L}" y2="{X[1]+u[1]*L}" stroke="{G}" stroke-width="1.5" stroke-dasharray="8 6"/>')
    for yy, name in ((g["y_top"], "top cut"), (g["y_ground"], "ground")):
        guides.append(f'<line x1="{x0}" y1="{yy}" x2="{x1}" y2="{yy}" stroke="{gold}" stroke-width="1.5"/>')
        guides.append(label(name, x0 + 14, yy - 10, 17, gold))
    guides.append(f'<line x1="{X[0]}" y1="{y0}" x2="{X[0]}" y2="{y1}" stroke="{G}" stroke-width="1" stroke-dasharray="3 5"/>')
    guides.append(f'<circle cx="{X[0]}" cy="{X[1]}" r="9" fill="none" stroke="{gold}" stroke-width="2.5"/>')
    guides.append(label("X", X[0] + 16, X[1] + 34, 20, gold))
    # angle arc
    r = 150
    ax, ay = X[0] + r, X[1]
    ex, ey = X[0] + r * math.cos(a), X[1] - r * math.sin(a)
    guides.append(f'<path d="M{ax} {ay} A{r} {r} 0 0 0 {ex:.1f} {ey:.1f}" fill="none" stroke="{gold}" stroke-width="2"/>')
    guides.append(f'<line x1="{X[0]}" y1="{X[1]}" x2="{X[0]+r+40}" y2="{X[1]}" stroke="{gold}" stroke-width="1"/>')
    guides.append(label(f"{g['a']}°", X[0] + r + 12, X[1] - 30, 20, gold))
    notes = [f"t = {g['t']}  (board width · clear-space unit x)", f"g = {g['g']}  (interlace and page gap)",
             f"pages {g['page_th0']} to {g['page_th1']}  ·  overhang {g['page_over']}",
             "grid 25 / 100 units  ·  all edges straight lines; page top: one quadratic"]
    for i, n in enumerate(notes):
        guides.append(label(n, x0 + 14, y0 + 34 + i * 26, 17, "#2A3430"))
    body = (f'<path d="{to_d(st)}" fill="#0D3B30" fill-opacity="0.88"/>'
            f'<path d="{to_d(bk)}" fill="#8A6D3B" fill-opacity="0.9"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {W} {H}" width="{W}" height="{H}">'
           f'<title>وِرد — construction grid</title><rect x="{x0}" y="{y0}" width="{W}" height="{H}" fill="#FBF8F2"/>'
           + "".join(grid) + body + "".join(guides) + "</svg>")
    p = os.path.join(ROOT, "logo", "construction", "wird-symbol-construction-grid.svg")
    write(p, svg)
    png(p, p.replace(".svg", ".png"), W * 2, H * 2, transparent=False)


# ------------------------------------------------------------------ icons
def ico_svg(path, size, small, **kw):
    svg, _ = icon_svg(size=size, small=small, **kw)
    write(path, svg)
    return path


def build_ios():
    base = os.path.join(ROOT, "icon", "ios")
    one = os.path.join(base, "AppIcon.appiconset")
    allsz = os.path.join(base, "AppIcon-AllSizes.appiconset")
    src = os.path.join(ROOT, "icon", "src")
    master = ico_svg(os.path.join(src, "icon-master-1024.svg"), 1024, False)
    master_s = ico_svg(os.path.join(src, "icon-small-optical-1024.svg"), 1024, True)
    dark = ico_svg(os.path.join(src, "icon-ios-dark-1024.svg"), 1024, False, transparent=True)
    tinted = ico_svg(os.path.join(src, "icon-ios-tinted-1024.svg"), 1024, False, transparent=True,
                     c_st="#FFFFFF", c_pg="#BDBDBD")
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


def vector_drawable(st, bk, c_st, c_pg, vp=108):
    def p(path, color):
        return f'    <path android:fillColor="{color}" android:pathData="{to_d(path)}"/>\n'
    return ('<?xml version="1.0" encoding="utf-8"?>\n'
            f'<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="{vp}dp" '
            f'android:height="{vp}dp" android:viewportWidth="{vp}" android:viewportHeight="{vp}">\n'
            + p(st, c_st) + p(bk, c_pg) + "</vector>\n")


def build_android():
    base = os.path.join(ROOT, "icon", "android", "res")
    src = os.path.join(ROOT, "icon", "src")
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    # adaptive foreground: symbol inside the 66dp safe circle of the 108dp canvas (width 54% fits the circle)
    fg = ico_svg(os.path.join(src, "android-foreground-108.svg"), 1080, False, transparent=True, width_frac=0.54)
    fg_s = ico_svg(os.path.join(src, "android-foreground-small-108.svg"), 1080, True, transparent=True, width_frac=0.56)
    mono = ico_svg(os.path.join(src, "android-monochrome-108.svg"), 1080, True, transparent=True, width_frac=0.54,
                   c_st="#FFFFFF", c_pg="#FFFFFF")
    bgp = os.path.join(src, "android-background-108.svg")
    write(bgp, f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080" width="1080" height="1080"><rect width="1080" height="1080" fill="{PALETTE["mushaf-green"]}"/></svg>')
    legacy = ico_svg(os.path.join(src, "android-legacy.svg"), 1024, False, rounded=0.18, width_frac=0.62)
    legacy_s = ico_svg(os.path.join(src, "android-legacy-small.svg"), 1024, True, rounded=0.18, width_frac=0.64)
    roundi = ico_svg(os.path.join(src, "android-round.svg"), 1024, False, rounded=0.5, width_frac=0.56)
    for d, k in dens.items():
        folder = os.path.join(base, f"mipmap-{d}")
        L, A = int(48 * k), int(108 * k)
        png(legacy_s if L <= 72 else legacy, os.path.join(folder, "ic_launcher.png"), L, L)
        png(roundi, os.path.join(folder, "ic_launcher_round.png"), L, L)
        png(fg_s if A <= 162 else fg, os.path.join(folder, "ic_launcher_foreground.png"), A, A)
        png(bgp, os.path.join(folder, "ic_launcher_background.png"), A, A, transparent=False)
        png(mono, os.path.join(folder, "ic_launcher_monochrome.png"), A, A)
    # vector drawables (crisp at every density) + adaptive icon XML with Android 13 themed icon
    _, (st, bk) = icon_svg(size=108, small=False, transparent=True, width_frac=0.54)
    _, (sts, bks) = icon_svg(size=108, small=True, transparent=True, width_frac=0.54)
    write(os.path.join(base, "drawable", "ic_launcher_foreground.xml"),
          vector_drawable(st, bk, PALETTE["ivory"], PALETTE["matte-gold"]))
    write(os.path.join(base, "drawable", "ic_launcher_monochrome.xml"), vector_drawable(sts, bks, "#FFFFFFFF", "#FFFFFFFF"))
    write(os.path.join(base, "values", "ic_launcher_background.xml"),
          f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{PALETTE["mushaf-green"]}</color>\n</resources>\n')
    adaptive = ('<?xml version="1.0" encoding="utf-8"?>\n'
                '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                '    <background android:drawable="@color/ic_launcher_background"/>\n'
                '    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
                '    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>\n'
                '</adaptive-icon>\n')
    write(os.path.join(base, "mipmap-anydpi-v26", "ic_launcher.xml"), adaptive)
    write(os.path.join(base, "mipmap-anydpi-v26", "ic_launcher_round.xml"), adaptive)
    play = ico_svg(os.path.join(src, "playstore-512.svg"), 512, False, width_frac=0.60)
    png(play, os.path.join(ROOT, "icon", "android", "playstore-icon-512.png"), 512, 512, transparent=False)


def build_web():
    base = os.path.join(ROOT, "icon", "web")
    src = os.path.join(ROOT, "icon", "src")
    full = ico_svg(os.path.join(src, "web-rounded.svg"), 512, False, rounded=0.22, width_frac=0.64)
    small = ico_svg(os.path.join(src, "web-rounded-small.svg"), 512, True, rounded=0.2, width_frac=0.74)
    square = os.path.join(src, "icon-master-1024.svg")
    maskable = ico_svg(os.path.join(src, "web-maskable.svg"), 512, False, width_frac=0.52)
    shutil.copy(small, os.path.join(base, "favicon.svg")) if os.path.isdir(base) else None
    os.makedirs(base, exist_ok=True)
    shutil.copy(small, os.path.join(base, "favicon.svg"))
    png(full, os.path.join(base, "icon-192.png"), 192, 192)
    png(full, os.path.join(base, "icon-512.png"), 512, 512)
    png(maskable, os.path.join(base, "icon-maskable-512.png"), 512, 512, transparent=False)
    png(square, os.path.join(base, "apple-touch-icon.png"), 180, 180, transparent=False)
    for s in (16, 32, 48):
        png(small, os.path.join(base, f".fav-{s}.png"), s, s)
    write(os.path.join(base, "site.webmanifest"), json.dumps({
        "name": "وِرد | القرآن الكريم", "short_name": "وِرد", "lang": "ar", "dir": "rtl",
        "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                  {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                  {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
        "theme_color": PALETTE["mushaf-green"], "background_color": PALETTE["ivory"], "display": "standalone"},
        ensure_ascii=False, indent=2))


def finish_web_and_ios():
    base = os.path.join(ROOT, "icon", "web")
    imgs = [Image.open(os.path.join(base, f".fav-{s}.png")).convert("RGBA") for s in (16, 32, 48)]
    imgs[2].save(os.path.join(base, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=imgs[:2])
    for s in (16, 32, 48):
        os.remove(os.path.join(base, f".fav-{s}.png"))
    # iOS app icons must be opaque (no alpha channel) — except the dark/tinted appearances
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
    finish_web_and_ios()
    print("done")
