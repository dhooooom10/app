"""Export the ARTmimi logo system: logo/, logo-ar/, icon/ (+ construction grid)."""
import os, io, json, re
import cairosvg
from PIL import Image
import am, brand as B

R = am.ROOT

def export(svgtxt, base, px=4096):
    """Write base.svg, base.pdf and base.png (longest side = px, transparent)."""
    am.save(base + ".svg", svgtxt)
    cairosvg.svg2pdf(bytestring=svgtxt.encode(), write_to=base + ".pdf")
    m = re.search(r'viewBox="([\d.\- ]+)"', svgtxt); x, y, w, h = map(float, m.group(1).split())
    kw = {"output_width": px} if w >= h else {"output_height": px}
    cairosvg.svg2png(bytestring=svgtxt.encode(), write_to=base + ".png", **kw)

def png(svgtxt, path, w, h=None, flatten=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = cairosvg.svg2png(bytestring=svgtxt.encode(), output_width=w, output_height=h or w)
    im = Image.open(io.BytesIO(data)).convert("RGBA")
    if flatten:
        bg = Image.new("RGBA", im.size, flatten); bg.alpha_composite(im); im = bg.convert("RGB")
    im.save(path); return im

def logos():
    files = []
    for way in B.WAYS:
        for kind in ("horizontal", "vertical", "wordmark", "bilingual"):
            export(B.lockup_svg(kind, way, "en"), f"{R}/logo/{kind}/artmimi-{kind}-{way}")
        export(B.symbol_svg(way), f"{R}/logo/symbol/artmimi-symbol-{way}")
        for kind in ("horizontal", "vertical", "wordmark"):
            export(B.lockup_svg(kind, way, "ar"), f"{R}/logo-ar/{kind}/artmimi-ar-{kind}-{way}")
    for way in ("reverse", "color"):
        export(B.tile_svg(way, radius=50), f"{R}/logo/avatar/artmimi-avatar-{way}")
        export(B.tile_svg(way, radius=22), f"{R}/logo/avatar/artmimi-tile-{way}")
    for way in ("reverse", "color", "black", "white"):
        export(B.seal_svg(way), f"{R}/logo/seal/artmimi-seal-{way}")

def construction():
    x, y, w, h = B.SYM_BOX
    g = ""
    for gx in range(0, 120, 4):
        g += f'<line x1="{gx}" y1="0" x2="{gx}" y2="100" stroke="#19C3F0" stroke-width=".15" opacity=".6"/>'
    for gy in range(0, 104, 4):
        g += f'<line x1="0" y1="{gy}" x2="120" y2="{gy}" stroke="#19C3F0" stroke-width=".15" opacity=".6"/>'
    # key guides
    for gx in (14, 43, 72, 103):
        g += f'<line x1="{gx}" y1="2" x2="{gx}" y2="98" stroke="#E0457B" stroke-width=".35" stroke-dasharray="1 1"/>'
    for gy in (22, 55, 80):
        g += f'<line x1="2" y1="{gy}" x2="118" y2="{gy}" stroke="#E0457B" stroke-width=".35" stroke-dasharray="1 1"/>'
    body = B.symbol_body("#0E1116", "#7D601A")
    lab = lambda t, x_, y_: f'<path d="{am.text(t, "IBMPlexSans-500", 3.2, x0=x_, y0=y_)[0]}" fill="#E0457B"/>'
    labs = lab("u = 4", 2, 98) + lab("stroke 1.25u", 20, 98) + lab("node r 1.75u", 50, 98) + lab("new node r 2u", 80, 98)
    labs += lab("x: 14 · 43 · 72 · 103", 2, 6) + lab("y: 22 · 55 · 80", 70, 6)
    # clear-space box (= one node diameter + link = 2u... use 'x' = node diameter 14)
    cs = 14
    clear = f'<rect x="{x - cs}" y="{y - cs}" width="{w + 2*cs}" height="{h + 2*cs}" fill="none" stroke="#7D601A" stroke-width=".5" stroke-dasharray="2 1.5"/>'
    svg = am.svg(g + clear + body + labs, (-14, -10, 148, 116), bg="#FFFFFF")
    export(svg, f"{R}/logo/construction/artmimi-symbol-construction", 3000)

def icons():
    ico = f"{R}/icon"
    big = B.tile_svg("reverse", radius=0)
    small = B.tile_svg("reverse", radius=0, small=True)
    rounded = lambda r: B.tile_svg("reverse", radius=r)
    # web
    am.save(f"{ico}/web/favicon.svg", B.tile_svg("reverse", radius=22, small=True))
    ims = [png(B.tile_svg("reverse", radius=22, small=True), f"{ico}/web/_f{s}.png", s) for s in (16, 32, 48)]
    ims[2].save(f"{ico}/web/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=ims[:2])
    for s in (16, 32, 48): os.remove(f"{ico}/web/_f{s}.png")
    png(big, f"{ico}/web/apple-touch-icon.png", 180, flatten="#0E1116")
    png(rounded(22), f"{ico}/web/icon-192.png", 192); png(rounded(22), f"{ico}/web/icon-512.png", 512)
    # maskable: symbol inside the 80% safe zone
    x, y, w, h = B.SYM_BOX
    mbody = f'<rect width="100" height="100" fill="#0E1116"/><g transform="translate(50 50) scale(.5) translate({-(x+w/2)} {-(y+h/2)})">{B.symbol_body("#F1EFEA", "#D9AE4E")}</g>'
    png(am.svg(mbody, (0, 0, 100, 100)), f"{ico}/web/icon-maskable-512.png", 512)
    am.save(f"{ico}/web/site.webmanifest", json.dumps({"name": "ARTmimi · آرت ميمي", "short_name": "ARTmimi",
        "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
                  {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
        "theme_color": "#0E1116", "background_color": "#0E1116", "display": "standalone"}, ensure_ascii=False, indent=2))
    # app store icons (no alpha, square — the OS applies the mask)
    png(big, f"{ico}/app/ios-app-icon-1024.png", 1024, flatten="#0E1116")
    png(big, f"{ico}/app/google-play-icon-512.png", 512, flatten="#0E1116")
    am.save(f"{ico}/app/app-icon-source.svg", big)
    # social avatars (platform crops are circular; symbol sits inside the circle safe area)
    av = am.svg(mbody.replace("scale(.5)", "scale(.56)"), (0, 0, 100, 100))
    for name, s in [("instagram", 320), ("tiktok", 200), ("x-twitter", 400), ("snapchat", 320), ("linkedin", 400), ("youtube", 800), ("whatsapp-business", 640), ("master", 1080)]:
        png(av, f"{ico}/social/avatar-{name}-{s}.png", s, flatten="#0E1116")

if __name__ == "__main__":
    logos(); construction(); icons()
    n = sum(len(f) for _, _, f in os.walk(R + "/logo")) + sum(len(f) for _, _, f in os.walk(R + "/logo-ar")) + sum(len(f) for _, _, f in os.walk(R + "/icon"))
    print("files:", n)
