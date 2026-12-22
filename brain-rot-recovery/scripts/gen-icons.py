"""Draws the MIND RESET app icons from the brand mark (src/ui/Brand.tsx BrandRing): a ring of five
segments, one per skill colour, on Deep Navy. Run: python3 scripts/gen-icons.py (needs Pillow)."""
import math

from PIL import Image, ImageDraw

NAVY = (0x0E, 0x16, 0x24)
PAPER = (0xF9, 0xF7, 0xF1)
# Category colours on dark (palette.generated.ts, dark.skill) and on light (light.skill).
DARK = ['#B4E373', '#BF9BFE', '#71BFFF', '#FD9A73', '#E7DDC8']
LIGHT = ['#4D7002', '#7444B4', '#1666AA', '#A4512E', '#6A5742']
SS = 4  # supersampling


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def ring(size, diameter, stroke, colors, bg=None):
    """Five arcs of 72° with round caps and clear gaps, starting at 12 o'clock, clockwise."""
    S = size * SS
    im = Image.new('RGBA', (S, S), bg + (255,) if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = diameter * SS / 2 - stroke * SS / 2
    c = S / 2
    w = stroke * SS
    # Visible gap of 12° plus the angle the two round caps add (as in BrandRing), so segments never touch.
    half = (12 + math.degrees(w / r)) / 2
    for i, col in enumerate(colors):
        rgb = hexrgb(col) if isinstance(col, str) else col
        a0 = -90 + i * 72 + half
        a1 = -90 + (i + 1) * 72 - half
        box = [c - r - w / 2, c - r - w / 2, c + r + w / 2, c + r + w / 2]
        d.arc(box, a0, a1, fill=rgb + (255,), width=int(w))
        for a in (a0, a1):
            x = c + r * math.cos(math.radians(a))
            y = c + r * math.sin(math.radians(a))
            d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=rgb + (255,))
    return im.resize((size, size), Image.LANCZOS)


def save(im, path, mode):
    (im.convert(mode) if mode == 'RGB' else im).save(path)


# iOS / store icon: navy square, ring at ~58% of the canvas.
save(ring(1024, 600, 92, DARK, NAVY), 'assets/icon.png', 'RGB')
# Android adaptive: navy background layer, ring inside the 66% safe zone on the foreground.
Image.new('RGB', (1024, 1024), NAVY).save('assets/android-icon-background.png')
save(ring(1024, 520, 80, DARK), 'assets/android-icon-foreground.png', 'RGBA')
save(ring(1024, 520, 80, ['#FFFFFF'] * 5), 'assets/android-icon-monochrome.png', 'RGBA')
# Splash marks (light and dark), notification (white silhouette), favicon.
save(ring(512, 440, 66, LIGHT), 'assets/splash-icon.png', 'RGBA')
save(ring(512, 440, 66, DARK), 'assets/splash-icon-dark.png', 'RGBA')
save(ring(96, 80, 12, ['#FFFFFF'] * 5), 'assets/notification-icon.png', 'RGBA')
save(ring(48, 40, 6, DARK, NAVY), 'assets/favicon.png', 'RGB')
print('icons written')
