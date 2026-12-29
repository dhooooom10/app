"""Draws the MIND RESET app icons from the brand mark: the four strokes of src/ui/brandMark.json (the same geometry as
src/ui/Brand.tsx), coloured from src/theme/palette.generated.ts the way markColors() does (Focus = primary, the others
their skill colour). Layout follows the brand files (mind-reset-brand/icon): the mark at 62 % of a full-bleed icon on
the dark surface tone, at 56 % of the Android adaptive canvas (inside the 66 dp safe circle), the simplified small mark
wherever it is shown at 40 px or less. Run: python3 scripts/gen-icons.py (needs Pillow)."""
import json
import os
import re

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO = json.load(open(os.path.join(ROOT, 'src/ui/brandMark.json')))
PALETTE = open(os.path.join(ROOT, 'src/theme/palette.generated.ts')).read()
SS = 4  # supersampling
SCALE = 0.62  # mark inside a full-bleed icon
ADAPTIVE_SCALE = 0.56  # mark inside the 108 dp adaptive canvas


def scheme(name):
    """primary, surface and skill colours of darkScheme / lightScheme."""
    body = re.search(r'export const %s = \{(.*?)\n\}( as const)?;' % name, PALETTE, re.S).group(1)
    top = dict(re.findall(r"^  (\w+): '(#[0-9A-F]{6})'", body, re.M))
    skill = dict(re.findall(r"^    (\w+): '(#[0-9A-F]{6})'", re.search(r'\n  skill: \{(.*?)\n  \}', body, re.S).group(1), re.M))
    return top, skill


def mark_colors(name):
    top, skill = scheme(name)
    return {'focus': top['primary'], 'memory': skill['memory'], 'speed': skill['speed'], 'deep': skill['deep']}


DARK_TOP, _ = scheme('darkScheme')
FIELD = DARK_TOP['surface']  # icon field: the dark surface tone, a step lighter than the background
DARK = mark_colors('darkScheme')
WHITE = {k: '#FFFFFF' for k in GEO['order']}


def rgb(h):
    return tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))


def icon(size, colors, scale, bg=None, mark_px=None):
    """The mark centred at `scale` of a size x size canvas; the small mark when it shows at 40 px or less."""
    small = (mark_px or size * scale) <= GEO['small']['maxSize']
    g = GEO['small'] if small else GEO['mark']
    S = size * SS
    im = Image.new('RGBA', (S, S), rgb(bg) + (255,) if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = S * scale / GEO['box']
    off = S * (1 - scale) / 2
    w = g['strokeWidth'] * k
    for key in GEO['order']:
        pts = [(off + x * k, off + y * k) for x, y in g['strokes'][key]]
        col = rgb(colors[key]) + (255,)
        for p, q in zip(pts, pts[1:]):
            d.line([p, q], fill=col, width=round(w))
        for x, y in pts:  # round joins and caps
            d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=col)
    return im.resize((size, size), Image.LANCZOS)


def save(im, name, mode='RGBA'):
    path = os.path.join(ROOT, 'assets', name)
    (im.convert('RGB') if mode == 'RGB' else im).save(path, optimize=True)


# iOS: the coloured mark on the dark field (no transparency: Apple rejects it), plus the dark appearance (mark on
# transparent, the system adds its own dark backdrop) and the tinted one (white mark on black, the system tints it).
save(icon(1024, DARK, SCALE, FIELD), 'icon.png', 'RGB')
save(icon(1024, DARK, SCALE), 'icon-dark.png')
save(icon(1024, WHITE, SCALE, '#000000'), 'icon-tinted.png', 'RGB')
# Android adaptive: the field as the background layer, the mark in the safe zone on the foreground, white for themed icons.
save(Image.new('RGB', (1024, 1024), rgb(FIELD)), 'android-icon-background.png', 'RGB')
save(icon(1024, DARK, ADAPTIVE_SCALE), 'android-icon-foreground.png')
save(icon(1024, WHITE, ADAPTIVE_SCALE), 'android-icon-monochrome.png')
# Native splash: the background only (an empty image), so the in-app logo animation starts on the same frame.
save(Image.new('RGBA', (512, 512), (0, 0, 0, 0)), 'splash-blank.png')
# Notification (white silhouette, shown at 24 dp) and favicon: the small mark.
save(icon(96, WHITE, 0.92, mark_px=24), 'notification-icon.png')
save(icon(48, DARK, SCALE, FIELD), 'favicon.png', 'RGB')
print('icons written')
