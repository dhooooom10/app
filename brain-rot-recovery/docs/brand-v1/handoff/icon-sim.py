"""Simulation of the app icons as iOS and Android would mask and tint them, built from the files `expo prebuild`
generated (not a device screenshot). Usage: python3 -I docs/brand-v1/handoff/icon-sim.py <prebuild dir> <out.jpg>"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageChops

root, out = sys.argv[1], sys.argv[2]
ios = f"{root}/ios/MINDRESET/Images.xcassets/AppIcon.appiconset"
res = f"{root}/android/app/src/main/res"
FONT = str(__import__('pathlib').Path(__file__).resolve().parents[3] / 'assets/fonts/IBMPlexSansArabic_500Medium.ttf')
font = ImageFont.truetype(FONT, 22)
small = ImageFont.truetype(FONT, 17)
S = 180  # icon size on the sheet


def rounded_mask(size, radius):
    m = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1], radius=radius * 4, fill=255)
    return m.resize((size, size), Image.LANCZOS)


def circle_mask(size):
    m = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, size * 4 - 1, size * 4 - 1], fill=255)
    return m.resize((size, size), Image.LANCZOS)


def squircle_mask(size, n=4.0):
    big = size * 4
    m = Image.new("L", (big, big), 0)
    px = m.load()
    r = big / 2
    for y in range(big):
        for x in range(big):
            if abs((x - r) / r) ** n + abs((y - r) / r) ** n <= 1:
                px[x, y] = 255
    return m.resize((size, size), Image.LANCZOS)


def teardrop_mask(size):
    big = size * 4
    m = Image.new("L", (big, big), 0)
    d = ImageDraw.Draw(m)
    d.ellipse([0, 0, big - 1, big - 1], fill=255)
    d.rectangle([big // 2, big // 2, big - 1, big - 1], fill=255)
    return m.resize((size, size), Image.LANCZOS)


def ios_icon(path, bg=None):
    im = Image.open(path).convert("RGBA").resize((S, S), Image.LANCZOS)
    if bg is not None:
        base = Image.new("RGBA", (S, S), bg)
        base.alpha_composite(im)
        im = base
    im.putalpha(ImageChops.multiply(im.getchannel("A"), rounded_mask(S, int(S * 0.2237))))
    return im


def tinted(path, tint):
    g = Image.open(path).convert("L").resize((S, S), Image.LANCZOS)
    # iOS applies the tint to the luminance of the grayscale icon over a dark background.
    col = ImageOps.colorize(g, black=(18, 18, 22), white=tint)
    im = col.convert("RGBA")
    im.putalpha(rounded_mask(S, int(S * 0.2237)))
    return im


def adaptive(mask, mono=None):
    fg = Image.open(f"{res}/mipmap-xxxhdpi/ic_launcher_foreground.webp").convert("RGBA")
    bg = Image.open(f"{res}/mipmap-xxxhdpi/ic_launcher_background.webp").convert("RGBA")
    if mono:
        m = Image.open(f"{res}/mipmap-xxxhdpi/ic_launcher_monochrome.webp").convert("RGBA")
        layer = Image.new("RGBA", m.size, mono[0])
        ink = Image.new("RGBA", m.size, mono[1])
        layer.paste(ink, (0, 0), m.getchannel("A"))
        full = layer
    else:
        full = bg.copy()
        full.alpha_composite(fg)
    # The visible area of an adaptive icon is the middle 72 dp of its 108 dp layers.
    w = full.width
    inset = int(w * 18 / 108)
    vis = full.crop((inset, inset, w - inset, w - inset)).resize((S, S), Image.LANCZOS)
    vis.putalpha(mask)
    return vis


def sheet():
    W, H = 1500, 900
    out_im = Image.new("RGB", (W, H), (236, 233, 226))
    d = ImageDraw.Draw(out_im)
    d.text((40, 24), "محاكاة، لا لقطة جهاز: الأيقونات من ملفات expo prebuild بأقنعة الأنظمة وتلوينها", font=font, fill=(30, 36, 48))

    # Row 1: iOS on a light and a dark wallpaper.
    y = 80
    d.rounded_rectangle([30, y, W - 30, y + 330], radius=24, fill=(214, 220, 232))
    d.rounded_rectangle([760, y, W - 30, y + 330], radius=24, fill=(20, 22, 30))
    items = [
        (ios_icon(f"{ios}/App-Icon-1024x1024@1x.png"), "iOS فاتح", 60, (30, 36, 48)),
        (ios_icon(f"{ios}/App-Icon-tinted-1024x1024@1x.png"), "iOS ملف tinted كما هو", 290, (30, 36, 48)),
        (ios_icon(f"{ios}/App-Icon-1024x1024@1x.png"), "iOS فاتح على خلفية داكنة", 520, (30, 36, 48)),
        (ios_icon(f"{ios}/App-Icon-dark-1024x1024@1x.png", bg=(28, 28, 32, 255)), "iOS داكن", 800, (230, 230, 236)),
        (tinted(f"{ios}/App-Icon-tinted-1024x1024@1x.png", (110, 200, 255)), "iOS ملوّن: أزرق", 1030, (230, 230, 236)),
        (tinted(f"{ios}/App-Icon-tinted-1024x1024@1x.png", (255, 176, 90)), "iOS ملوّن: برتقالي", 1260, (230, 230, 236)),
    ]
    for im, label, x, col in items:
        out_im.paste(im, (x, y + 40), im)
        d.text((x, y + 40 + S + 14), label, font=small, fill=col)

    # Row 2: Android masks, themed icon and notification icon.
    y = 440
    d.rounded_rectangle([30, y, W - 30, y + 420], radius=24, fill=(240, 238, 234))
    masks = [
        (circle_mask(S), "أندرويد: دائرة"),
        (squircle_mask(S), "أندرويد: مربع منحني"),
        (rounded_mask(S, int(S * 0.18)), "أندرويد: مربع مستدير"),
        (teardrop_mask(S), "أندرويد: قطرة"),
    ]
    x = 60
    for m, label in masks:
        im = adaptive(m)
        out_im.paste(im, (x, y + 40), im)
        d.text((x, y + 40 + S + 14), label, font=small, fill=(30, 36, 48))
        x += 230
    themed = adaptive(circle_mask(S), mono=((214, 231, 255, 255), (32, 64, 110, 255)))
    out_im.paste(themed, (x, y + 40), themed)
    d.text((x, y + 40 + S + 14), "أندرويد 13: أيقونة بلون النظام", font=small, fill=(30, 36, 48))
    x += 230
    themed2 = adaptive(circle_mask(S), mono=((40, 52, 44, 255), (200, 236, 196, 255)))
    out_im.paste(themed2, (x, y + 40), themed2)
    d.text((x, y + 40 + S + 14), "بلون النظام، داكن", font=small, fill=(30, 36, 48))

    # Notification icon in a status bar, at 24 dp (x3).
    n = Image.open(f"{res}/drawable-xxxhdpi/notification_icon.png").convert("RGBA").resize((72, 72), Image.LANCZOS)
    bar_y = y + 300
    d.rounded_rectangle([60, bar_y, 700, bar_y + 96], radius=18, fill=(24, 28, 36))
    white = Image.new("RGBA", n.size, (240, 240, 244, 255))
    out_im.paste(white, (84, bar_y + 12), n.getchannel("A"))
    d.text((180, bar_y + 30), "أيقونة الإشعار في شريط الحالة (24dp)، محاكاة", font=small, fill=(220, 222, 228))
    out_im.save(out, quality=88)


sheet()
