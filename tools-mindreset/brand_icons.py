"""Stage 2: the MIND RESET app icon in every size and mask.

    python3 tools-mindreset/brand_icons.py

mind-reset-brand/icon/ios/AppIcon.appiconset    every iPhone/iPad size + 1024, with dark and tinted appearances
mind-reset-brand/icon/android/                  legacy + round mipmaps, adaptive foreground/background/monochrome,
                                                notification icon, Play Store 512
mind-reset-brand/icon/web/                      favicon.ico (16/32/48), 192, 512, maskable 512, apple-touch 180
Sizes of 40 px and below use the simplified small mark (brand_final.SMALL).
"""
import json
import os
import shutil

from PIL import Image

from brain6 import ORDER, SKILL_DARK
from brand_final import SMALL, SW, GAP, render, write
from brain6 import draw, top_strokes

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), "mind-reset-brand", "icon")
FIELD = "#182030"              # icon field: the app's dark surface tone, a step lighter than the #0E1624 background
SCALE = 0.62                   # symbol size inside a full-bleed icon
ADAPTIVE_SCALE = 0.56          # inside the 108 dp adaptive canvas: the mark stays within the 66 dp safe circle


def mark(colors, px):
    small = px <= 40
    return draw(top_strokes(**SMALL), colors, SMALL["sw"]) if small else draw(top_strokes(sw=SW, gap=GAP), colors, SW)


def icon_doc(px, bg=FIELD, colors=SKILL_DARK, scale=SCALE, shape="square", mark_px=None):
    off = (1 - scale) / 2 * 100
    back = {"square": f'<rect width="100" height="100" fill="{bg}"/>',
            "circle": f'<circle cx="50" cy="50" r="50" fill="{bg}"/>',
            "rounded": f'<rect width="100" height="100" rx="18" fill="{bg}"/>',
            "none": ""}[shape]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="{px}" height="{px}">{back}'
            f'<g transform="translate({off:.3f} {off:.3f}) scale({scale})">{mark(colors, mark_px or px * scale)}</g></svg>')


def job(name, doc, px, out, transparent):
    return {"in": write(name, doc), "out": out, "w": px, "h": px, "scale": 1, "transparent": transparent}


def one(c):
    return {k: c for k in ORDER}


if __name__ == "__main__":
    if os.path.isdir(ROOT):
        shutil.rmtree(ROOT)
    jobs, opaque = [], []

    # ── iOS ────────────────────────────────────────────────────────────────
    ios = os.path.join(ROOT, "ios", "AppIcon.appiconset")
    os.makedirs(ios)
    spec = [("iphone", 20, 2), ("iphone", 20, 3), ("iphone", 29, 2), ("iphone", 29, 3), ("iphone", 40, 2),
            ("iphone", 40, 3), ("iphone", 60, 2), ("iphone", 60, 3), ("ipad", 20, 1), ("ipad", 20, 2),
            ("ipad", 29, 1), ("ipad", 29, 2), ("ipad", 40, 1), ("ipad", 40, 2), ("ipad", 76, 1), ("ipad", 76, 2),
            ("ipad", 83.5, 2)]
    images, done = [], set()
    for idiom, pt, sc in spec:
        px = round(pt * sc)
        fn = f"AppIcon-{px}.png"
        if px not in done:
            done.add(px)
            out = os.path.join(ios, fn)
            jobs.append(job(f"ios-{px}.svg", icon_doc(px), px, out, False))
            opaque.append(out)
        images.append({"idiom": idiom, "size": f"{pt:g}x{pt:g}", "scale": f"{sc}x", "filename": fn})
    # 1024 marketing icon + iOS 18 dark and tinted appearances (single-size universal entries)
    for fn, doc, tr in [("AppIcon-1024.png", icon_doc(1024), False),
                        ("AppIcon-1024-dark.png", icon_doc(1024, shape="none"), True),
                        ("AppIcon-1024-tinted.png", icon_doc(1024, bg="#000000", colors=one("#FFFFFF")), False)]:
        out = os.path.join(ios, fn)
        jobs.append(job(fn.replace(".png", ".svg"), doc, 1024, out, tr))
        if not tr:
            opaque.append(out)
    images.append({"idiom": "ios-marketing", "size": "1024x1024", "scale": "1x", "filename": "AppIcon-1024.png"})
    images.append({"idiom": "universal", "platform": "ios", "size": "1024x1024", "filename": "AppIcon-1024.png"})
    images.append({"idiom": "universal", "platform": "ios", "size": "1024x1024", "filename": "AppIcon-1024-dark.png",
                   "appearances": [{"appearance": "luminosity", "value": "dark"}]})
    images.append({"idiom": "universal", "platform": "ios", "size": "1024x1024", "filename": "AppIcon-1024-tinted.png",
                   "appearances": [{"appearance": "luminosity", "value": "tinted"}]})
    json.dump({"images": images, "info": {"author": "xcode", "version": 1}},
              open(os.path.join(ios, "Contents.json"), "w"), indent=2)

    # ── Android ────────────────────────────────────────────────────────────
    andr = os.path.join(ROOT, "android")
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for d, k in dens.items():
        md = os.path.join(andr, f"mipmap-{d}")
        os.makedirs(md)
        lp, ap = round(48 * k), round(108 * k)
        jobs.append(job(f"a-{d}-l.svg", icon_doc(lp, shape="rounded"), lp, os.path.join(md, "ic_launcher.png"), True))
        jobs.append(job(f"a-{d}-r.svg", icon_doc(lp, shape="circle"), lp, os.path.join(md, "ic_launcher_round.png"), True))
        jobs.append(job(f"a-{d}-fg.svg", icon_doc(ap, shape="none", scale=ADAPTIVE_SCALE, mark_px=ap * ADAPTIVE_SCALE),
                        ap, os.path.join(md, "ic_launcher_foreground.png"), True))
        jobs.append(job(f"a-{d}-bg.svg", f'<svg xmlns="http://www.w3.org/2000/svg" width="{ap}" height="{ap}"><rect width="100%" height="100%" fill="{FIELD}"/></svg>',
                        ap, os.path.join(md, "ic_launcher_background.png"), False))
        jobs.append(job(f"a-{d}-mono.svg", icon_doc(ap, shape="none", colors=one("#FFFFFF"), scale=ADAPTIVE_SCALE,
                                                    mark_px=ap * ADAPTIVE_SCALE),
                        ap, os.path.join(md, "ic_launcher_monochrome.png"), True))
        dd = os.path.join(andr, f"drawable-{d}")
        os.makedirs(dd)
        npx = round(24 * k)
        jobs.append(job(f"a-{d}-n.svg", icon_doc(npx, shape="none", colors=one("#FFFFFF"), scale=0.92, mark_px=npx),
                        npx, os.path.join(dd, "ic_stat_notify.png"), True))
    any_ = os.path.join(andr, "mipmap-anydpi-v26")
    os.makedirs(any_)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@mipmap/ic_launcher_background"/>\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
           '    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>\n</adaptive-icon>\n')
    for n in ("ic_launcher.xml", "ic_launcher_round.xml"):
        open(os.path.join(any_, n), "w").write(xml)
    os.makedirs(os.path.join(andr, "values"))
    open(os.path.join(andr, "values", "ic_launcher_background.xml"), "w").write(
        f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{FIELD}</color>\n</resources>\n')
    jobs.append(job("play.svg", icon_doc(512), 512, os.path.join(andr, "play-store-512.png"), False))
    opaque.append(os.path.join(andr, "play-store-512.png"))

    # ── Web ────────────────────────────────────────────────────────────────
    web = os.path.join(ROOT, "web")
    os.makedirs(web)
    for px in (16, 32, 48):
        jobs.append(job(f"fav-{px}.svg", icon_doc(px, shape="rounded", scale=0.8), px,
                        os.path.join(web, f"favicon-{px}.png"), True))
    for px, name, shape, sc in [(180, "apple-touch-icon.png", "square", SCALE), (192, "icon-192.png", "rounded", SCALE),
                                (512, "icon-512.png", "rounded", SCALE), (512, "icon-512-maskable.png", "square", 0.66)]:
        jobs.append(job(f"web-{name}.svg", icon_doc(px, shape=shape, scale=sc), px, os.path.join(web, name),
                        shape != "square"))
        if shape == "square":
            opaque.append(os.path.join(web, name))
    open(os.path.join(web, "icon.svg"), "w").write(icon_doc(512, shape="rounded"))
    json.dump({"name": "MIND RESET", "short_name": "MIND RESET", "background_color": "#0E1624", "theme_color": "#0E1624",
               "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
                         {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                         {"src": "icon-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]},
              open(os.path.join(web, "site.webmanifest"), "w"), indent=2, ensure_ascii=False)

    render(jobs)
    # iOS and store icons must have no alpha channel
    for p in opaque:
        Image.open(p).convert("RGB").save(p)
    ims = [Image.open(os.path.join(web, f"favicon-{px}.png")).convert("RGBA") for px in (16, 32, 48)]
    ims[2].save(os.path.join(web, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=ims[:2])
    n = sum(len(fs) for _, _, fs in os.walk(ROOT))
    print(n, "files in", ROOT)
