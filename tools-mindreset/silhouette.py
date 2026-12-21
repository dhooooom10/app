"""Figure silhouettes from app-icon images: background = bilinear blend of the four corner colours,
figure = pixels far from it, holes filled (so a head with dots inside counts as a whole head)."""
from PIL import Image, ImageDraw


def figure_mask(path, size=256, thresh=70, margin=0.06):
    im = Image.open(path).convert("RGB").resize((size, size))
    px = im.load()
    c = 6
    tl, tr, bl, br = px[c, c], px[size - 1 - c, c], px[c, size - 1 - c], px[size - 1 - c, size - 1 - c]
    m = Image.new("L", (size, size), 0)
    mp = m.load()
    lo, hi = int(size * margin), int(size * (1 - margin))
    for y in range(lo, hi):
        v = y / (size - 1)
        for x in range(lo, hi):
            u = x / (size - 1)
            bg = [tl[k] * (1 - u) * (1 - v) + tr[k] * u * (1 - v) + bl[k] * (1 - u) * v + br[k] * u * v for k in range(3)]
            p = px[x, y]
            if sum((p[k] - bg[k]) ** 2 for k in range(3)) ** 0.5 > thresh:
                mp[x, y] = 255
    # fill holes: flood the outside, everything not reached is figure
    flood = m.copy()
    ImageDraw.floodfill(flood, (0, 0), 128)
    fp = flood.load()
    for y in range(size):
        for x in range(size):
            if fp[x, y] == 0:
                mp[x, y] = 255
    return m
