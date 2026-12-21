"""OKLCH -> sRGB hex (same maths as the app's scripts/palette.mjs) and WCAG contrast."""
import math


def _lin(L, C, h):
    a = C * math.cos(math.radians(h)); b = C * math.sin(math.radians(h))
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]


def oklch(L, C, h):
    """Hex for an OKLCH colour, reducing chroma until it fits sRGB."""
    c = C
    rgb = _lin(L, c, h)
    while not all(-1e-4 <= v <= 1 + 1e-4 for v in rgb) and c > 0:
        c = max(0, c - 0.002); rgb = _lin(L, c, h)
    enc = lambda v: 12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055
    return "#" + "".join(f"{round(min(1, max(0, enc(min(1, max(0, v))))) * 255):02X}" for v in rgb)


def luminance(hex_):
    r, g, b = (int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a, b):
    x, y = sorted([luminance(a), luminance(b)], reverse=True)
    return (x + 0.05) / (y + 0.05)
