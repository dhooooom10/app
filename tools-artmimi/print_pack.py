"""print/ and packaging/ — CMYK print-ready PDFs (3 mm bleed + crop marks) and merch mockups.
Route: all-paths SVG (mm) → svglib → recolour every RGB to the palette's CMYK build → ReportLab PDF.
"""
import os, re, json, math, random, subprocess
import am, brand as B
from svglib.svglib import svg2rlg
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Group
from reportlab.lib.colors import CMYKColor, CMYKColorSep, Color
from reportlab.pdfgen import canvas as rlcanvas
from reportlab.lib.units import mm

# renderer state defaults → CMYK black, so even the initial graphics state carries no RGB operator
from reportlab.graphics import shapes as _shapes
_shapes.STATE_DEFAULTS["fillColor"] = CMYKColor(0, 0, 0, 1)
_shapes.STATE_DEFAULTS["strokeColor"] = CMYKColor(0, 0, 0, 1)

R = am.ROOT
TOK = json.load(open(f"{R}/tokens/colors.json"))["colors"]
C = B.C
DIE = "#FF00FF"  # dieline marker colour → spot separation «Dieline»
BLEED = 3.0
CMYK = {v["hex"].upper(): CMYKColor(*[c / 100 for c in v["cmyk"]], spotName=None) for v in TOK.values()}
CMYK[DIE] = CMYKColorSep(0, 1, 0, 0, spotName="Dieline", density=1)

# ───────────────────────── SVG helpers (units = mm) ─────────────────────────
def txt(s, font, size, x, y, col, anchor="start"):
    d, adv, bb = am.text(s, font, size)
    w = bb[2] - bb[0]
    dx = {"start": x - bb[0], "end": x - bb[2], "middle": x - (bb[0] + w / 2)}[anchor]
    return f'<path d="{d}" fill="{col}" transform="translate({dx:.3f} {y:.3f})"/>'

def place(body, bb, x, y, w=None, h=None, anchor="tl"):
    """Place a body with bbox (x0,y0,x1,y1) scaled to width w or height h. anchor: tl, tc, cc, tr."""
    bw, bh = bb[2] - bb[0], bb[3] - bb[1]
    s = (w / bw) if w else (h / bh)
    W, H = bw * s, bh * s
    ox = {"tl": x, "tc": x - W / 2, "cc": x - W / 2, "tr": x - W}[anchor]
    oy = {"tl": y, "tc": y, "cc": y - H / 2, "tr": y}[anchor]
    return f'<g transform="translate({ox:.3f} {oy:.3f}) scale({s:.5f}) translate({-bb[0]:.3f} {-bb[1]:.3f})">{body}</g>', W, H

def sym(x, y, h, ink, acc, anchor="tl"):
    sx, sy, sw, sh = B.SYM_BOX
    return place(B.symbol_body(ink, acc), (sx, sy, sx + sw, sy + sh), x, y, h=h, anchor=anchor)

def lock(kind, way, lang, x, y, w=None, h=None, anchor="tl"):
    body, (lx, ly, lw, lh) = B.lockup(kind, way, lang)
    return place(body, (lx, ly, lx + lw, ly + lh), x, y, w, h, anchor)

def wm(lang, ink, acc, x, y, w=None, h=None, anchor="tl"):
    body, bb = (B.wordmark_en if lang == "en" else B.wordmark_ar)(ink, acc)
    return place(body, bb, x, y, w, h, anchor)

def mesh(x0, y0, w, h, ink, acc, seed=3, step=22, r=1.3, sw=0.5, accent_every=7):
    """Brand pattern: a calm lattice network (nodes on a jittered grid, linked to right/down neighbours)."""
    rnd = random.Random(seed)
    cols, rows = int(w // step) + 2, int(h // step) + 2
    pts = {}
    for i in range(cols):
        for j in range(rows):
            pts[i, j] = (x0 + i * step + rnd.uniform(-step * .22, step * .22), y0 + j * step + rnd.uniform(-step * .22, step * .22))
    s = []
    for (i, j), p in pts.items():
        for di, dj in ((1, 0), (0, 1), (1, 1)):
            q = pts.get((i + di, j + dj))
            if q and rnd.random() < (0.55 if (di, dj) != (1, 1) else 0.18):
                s.append(f'<line x1="{p[0]:.2f}" y1="{p[1]:.2f}" x2="{q[0]:.2f}" y2="{q[1]:.2f}" stroke="{ink}" stroke-width="{sw}"/>')
    k = 0
    for (i, j), p in pts.items():
        k += 1
        hot = (k % accent_every == 0)
        s.append(f'<circle cx="{p[0]:.2f}" cy="{p[1]:.2f}" r="{r * (1.5 if hot else 1):.2f}" fill="{acc if hot else ink}"/>')
    return "".join(s)

def clip(body, x, y, w, h, cid):
    return f'<defs><clipPath id="{cid}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath></defs><g clip-path="url(#{cid})">{body}</g>'

def page_svg(w, h, body, bleed=BLEED):
    """SVG whose viewBox covers trim + bleed; trim origin at (0,0)."""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w + 2*bleed}mm" height="{h + 2*bleed}mm" '
            f'viewBox="{-bleed} {-bleed} {w + 2*bleed} {h + 2*bleed}">{body}</svg>')

# ───────────────────────── SVG → CMYK PDF ─────────────────────────
def _hex(col):
    r, g, b = [round(v * 255) for v in col.rgb()]
    return f"#{r:02X}{g:02X}{b:02X}"

def recolor(node, seen):
    if type(node).__name__ == "ClippingPath" or getattr(node, "isClipPath", False):
        return  # clip geometry is never painted
    for attr in ("fillColor", "strokeColor"):
        col = getattr(node, attr, None)
        if col is None or isinstance(col, CMYKColor):
            continue
        hx = _hex(col)
        if hx == "#000000" and attr == "fillColor":
            # SVG default fill on an open, zero-area line path (e.g. the symbol's dotted link) — paints nothing
            try:
                x0, y0, x1, y1 = node.getBounds()
            except Exception:
                x0 = y0 = x1 = y1 = 0
            if abs(x1 - x0) < 1e-3 or abs(y1 - y0) < 1e-3:
                setattr(node, attr, None); continue
        if hx not in CMYK:
            raise ValueError(f"Unknown colour {hx} on {type(node).__name__} — not in the brand palette")
        seen.add(hx); setattr(node, attr, CMYK[hx])
    if isinstance(node, Group) or hasattr(node, "contents"):
        for ch in getattr(node, "contents", []):
            recolor(ch, seen)

def to_pdf(pages, w, h, out, bleed=BLEED, marks=True):
    """pages: list of SVG strings (trim w×h mm, with bleed). Writes a CMYK PDF with crop marks."""
    os.makedirs(os.path.dirname(out), exist_ok=True)
    slug = 10 if marks else 0  # mm around bleed for marks
    PW, PH = (w + 2 * bleed + 2 * slug) * mm, (h + 2 * bleed + 2 * slug) * mm
    c = rlcanvas.Canvas(out, pagesize=(PW, PH), pageCompression=0)
    c.setTitle(os.path.basename(out)); c.setAuthor("ARTmimi"); c.setCreator("ARTmimi brand toolkit")
    seen = set()
    for i, svg in enumerate(pages):
        tmp = f"/tmp/claude-0/_pp_{os.getpid()}.svg"; am.save(tmp, svg)
        d = svg2rlg(tmp)
        recolor(d, seen)
        renderPDF.draw(d, c, slug * mm, slug * mm)
        if marks:
            reg = CMYKColor(1, 1, 1, 1)  # registration-style marks
            c.setStrokeColor(reg); c.setLineWidth(0.25)
            x0, y0 = (slug + bleed) * mm, (slug + bleed) * mm
            x1, y1 = x0 + w * mm, y0 + h * mm
            L, off = 6 * mm, (bleed + 1) * mm
            for (x, y, sx, sy) in ((x0, y0, -1, -1), (x1, y0, 1, -1), (x0, y1, -1, 1), (x1, y1, 1, 1)):
                c.line(x + sx * off, y, x + sx * (off + L), y)
                c.line(x, y + sy * off, x, y + sy * (off + L))
        c.showPage()
    c.save()
    return seen

def preview(pdf, png, dpi=60):
    base = png[:-4]
    subprocess.run(["pdftocairo", "-png", "-r", str(dpi), "-singlefile", pdf, base], check=True)

def check_cmyk(pdf):
    raw = open(pdf, "rb").read()
    streams = re.findall(rb"stream\r?\n(.*?)endstream", raw, re.S)
    ops = b"\n".join(streams)
    rgb = len(re.findall(rb"(?<![A-Za-z])(rg|RG)(?![A-Za-z])", ops))
    k = len(re.findall(rb"(?<![A-Za-z])(k|K)(?![A-Za-z])", ops))
    sep = len(re.findall(rb"(?<![A-Za-z])(scn|SCN|sc|SC)(?![A-Za-z])", ops))
    return {"rgb_ops": rgb, "cmyk_ops": k, "spot_ops": sep}

# ───────────────────────── pieces ─────────────────────────
S, G, P, GD, GR, MI, SL, AS, WH = C["silicon"], C["gold"], C["paper"], C["gold_deep"], C["graphite"], C["mist"], C["slate"], C["ash"], C["white"]
AR_B, AR_M, AR_R = "IBMPlexSansArabic-700", "IBMPlexSansArabic-500", "IBMPlexSansArabic-400"
EN_B, EN_M, EN_R = "IBMPlexSans-600", "IBMPlexSans-500", "IBMPlexSans-400"
MONO = "IBMPlexMono-400"

def bg(w, h, col, b=BLEED):
    return f'<rect x="{-b}" y="{-b}" width="{w + 2*b}" height="{h + 2*b}" fill="{col}"/>'

def card_front():
    w, h = 90, 50
    body = bg(w, h, S)
    body += clip(mesh(-3, -3, 96, 56, GR, GR, seed=11, step=9, r=0.55, sw=0.22, accent_every=999), -3, -3, 96, 56, "cf")
    g, W, H = lock("bilingual", "reverse", "en", w / 2, h / 2, w=58, anchor="cc")
    return page_svg(w, h, body + g)

def card_back():
    w, h = 90, 50
    body = bg(w, h, P)
    m = 7
    # Arabic column (right)
    body += txt("الاسم", AR_B, 4.6, w - m, 12.5, S, "end")
    body += txt("المسمى الوظيفي", AR_R, 2.6, w - m, 17.2, SL, "end")
    # English column (left)
    body += txt("Name", "InterTight-700", 4.2, m, 12.0, S, "start")
    body += txt("Job Title", EN_R, 2.5, m, 16.8, SL, "start")
    # divider + contact row
    body += f'<rect x="{m}" y="26" width="{w - 2*m}" height="0.25" fill="{MI}"/>'
    body += f'<circle cx="{m + 0.9}" cy="26.12" r="0.9" fill="{GD}"/><circle cx="{w - m - 0.9}" cy="26.12" r="0.9" fill="{GD}"/>'
    rows = [("+966 5X XXX XXXX", "الجوال"), ("name@artmimi.studio", "البريد"), ("artmimi.studio", "الموقع")]
    for i, (v, lab) in enumerate(rows):
        y = 32.5 + i * 4.6
        body += txt(v, MONO, 2.45, m, y, S, "start")
        body += txt(lab, AR_R, 2.3, w - m, y, SL, "end")
    g, _, _ = sym(w / 2, 32.0, 9.5, S, GD, anchor="tc")
    return page_svg(w, h, body + g)

def letterhead():
    w, h = 210, 297
    body = bg(w, h, WH)
    body += f'<rect x="-3" y="-3" width="216" height="9" fill="{S}"/>'
    g, _, _ = lock("horizontal", "color", "en", 18, 18, h=11)
    body += g
    g, _, _ = lock("horizontal", "color", "ar", 192, 18, h=11, anchor="tr")
    body += g
    body += f'<rect x="18" y="38" width="174" height="0.3" fill="{MI}"/>'
    # placeholder lines (body text area) — light mist bars
    for i in range(9):
        body += f'<rect x="18" y="{60 + i*8}" width="{174 if i % 4 != 3 else 110}" height="1.6" rx=".8" fill="{MI}"/>'
    # footer
    body += f'<rect x="18" y="268" width="174" height="0.3" fill="{MI}"/>'
    body += txt("ARTmimi Studio · Riyadh, Saudi Arabia", EN_R, 2.8, 18, 276, SL)
    body += txt("استوديو آرت ميمي · الرياض، المملكة العربية السعودية", AR_R, 2.9, 192, 276, SL, "end")
    body += txt("artmimi.studio   ·   hello@artmimi.studio   ·   +966 5X XXX XXXX", MONO, 2.6, 105, 284, S, "middle")
    body += f'<rect x="-3" y="291" width="216" height="9" fill="{G}"/>'
    return page_svg(w, h, body)

def rollup():
    w, h = 850, 2000
    body = bg(w, h, S)
    body += clip(mesh(-3, 1150, 860, 860, GR, G, seed=5, step=70, r=5, sw=2.2, accent_every=9), -3, 1150, 856, 853, "ru")
    g, _, _ = sym(w / 2, 230, 260, P, G, anchor="tc"); body += g
    g, _, _ = wm("en", P, G, w / 2, 600, w=560, anchor="tc"); body += g
    g, _, _ = wm("ar", P, G, w / 2, 760, w=440, anchor="tc"); body += g
    body += txt("تطبيقات تصلك بما يهمّك.", AR_B, 62, w / 2, 1010, P, "middle")
    body += txt("Apps that connect you to what matters.", "InterTight-500", 40, w / 2, 1085, AS, "middle")
    body += f'<rect x="0" y="1780" width="{w}" height="220" fill="{G}"/>'
    body += txt("artmimi.studio", "InterTight-700", 64, w / 2, 1905, S, "middle")
    return page_svg(w, h, body)

def booth():
    w, h = 3000, 2400
    body = bg(w, h, S)
    body += clip(mesh(1500, -3, 1510, 2410, GR, G, seed=9, step=150, r=11, sw=4.5, accent_every=8), 1500, -3, 1503, 2406, "bo")
    body += f'<rect x="1500" y="-3" width="6" height="2406" fill="{GR}"/>'
    g, _, _ = lock("bilingual", "reverse", "en", 190, 520, w=1150); body += g
    body += txt("تطبيقات تصلك بما يهمّك.", AR_B, 96, 1300, 1260, P, "end")
    body += txt("Apps that connect you to what matters.", "InterTight-500", 78, 190, 1400, AS)
    labels = [("ذِكر", "Faith"), ("لعب", "Play"), ("مال", "Money"), ("حياة", "Life")]
    for i, (a, e) in enumerate(labels):
        x = 190 + i * 300
        body += f'<rect x="{x}" y="1600" width="250" height="250" rx="56" fill="{GR}"/>'
        body += f'<circle cx="{x + 125}" cy="1700" r="22" fill="{G}"/>'
        body += txt(a, AR_B, 50, x + 125, 1795, P, "middle")
        body += txt(e, "InterTight-500", 34, x + 125, 1900, AS, "middle")
    body += txt("artmimi.studio", "InterTight-700", 90, 190, 2200, G)
    g, _, _ = sym(2250, 1200, 560, P, G, anchor="cc"); body += g
    return page_svg(w, h, body)

# packaging
def box():
    L, Wd, H, glue, tuck, dust = 160, 110, 60, 14, 22, 45
    X = [0, glue, glue + L, glue + L + Wd, glue + 2 * L + Wd, glue + 2 * L + 2 * Wd]
    top = tuck + Wd  # lid + tuck above the body
    Wt, Ht = X[-1], tuck + Wd + H + Wd
    y_body = top
    art = bg(Wt, Ht, S)
    art += clip(mesh(-3, -3, Wt + 6, Ht + 6, GR, GR, seed=2, step=18, r=1.1, sw=0.45, accent_every=999), -3, -3, Wt + 6, Ht + 6, "bx")
    # lid (on back panel X[3]..X[4]) — big symbol
    lx = X[3]; g, _, _ = sym(lx + L / 2, tuck + Wd / 2, 58, P, G, anchor="cc"); art += g
    # front panel: wordmarks
    g, _, _ = wm("en", P, G, X[1] + L / 2, y_body + 14, w=96, anchor="tc"); art += g
    g, _, _ = wm("ar", P, G, X[1] + L / 2, y_body + 36, w=70, anchor="tc"); art += g
    # side panels: gold band + label
    for xs in (X[2], X[4]):
        art += f'<rect x="{xs}" y="{y_body + H - 10}" width="{Wd}" height="10" fill="{G}"/>'
        art += txt("artmimi.studio", MONO, 4.2, xs + Wd / 2, y_body + 26, AS, "middle")
        art += txt("صُنع بهدوء في الرياض", AR_M, 5.2, xs + Wd / 2, y_body + 38, P, "middle")
    # back panel body text
    art += txt("Made in Riyadh · صُنع في الرياض", EN_R, 4, X[3] + L / 2, y_body + H / 2 + 2, AS, "middle")
    # dieline: cut (solid) and fold (dashed) in spot «Dieline»
    cut = (f"M{X[0]} {y_body + 6} L{X[1]} {y_body} L{X[1]} {y_body + H} L{X[0]} {y_body + H - 6} Z "  # glue flap
           f"M{X[3]} {y_body} V{tuck} M{X[4]} {y_body} V{tuck} "
           f"M{X[3]} {tuck} Q{X[3]} 0 {X[3] + 12} 0 H{X[4] - 12} Q{X[4]} 0 {X[4]} {tuck} "
           f"M{X[1]} {y_body + H} V{y_body + H + Wd} H{X[2]} V{y_body + H} "
           f"M{X[2]} {y_body} L{X[2] + 8} {y_body - dust} H{X[3] - 8} L{X[3]} {y_body} "
           f"M{X[4]} {y_body} L{X[4] + 8} {y_body - dust} H{X[5] - 8} L{X[5]} {y_body} "
           f"M{X[2]} {y_body + H} L{X[2] + 8} {y_body + H + dust} H{X[3] - 8} L{X[3]} {y_body + H} "
           f"M{X[4]} {y_body + H} L{X[4] + 8} {y_body + H + dust} H{X[5] - 8} L{X[5]} {y_body + H} "
           f"M{X[1]} {y_body} V{y_body} M{X[1]} {y_body} H{X[2]} M{X[5]} {y_body} V{y_body + H}")
    fold = (f"M{X[1]} {y_body} V{y_body + H} M{X[2]} {y_body} V{y_body + H} M{X[3]} {y_body} V{y_body + H} M{X[4]} {y_body} V{y_body + H} "
            f"M{X[3]} {y_body} H{X[4]} M{X[3]} {tuck} H{X[4]} M{X[1]} {y_body + H} H{X[2]} M{X[2]} {y_body} H{X[3]} M{X[4]} {y_body} H{X[5]} "
            f"M{X[2]} {y_body + H} H{X[3]} M{X[4]} {y_body + H} H{X[5]} M{X[3]} {y_body + H} H{X[4]}")
    die = (f'<path d="{cut}" fill="none" stroke="{DIE}" stroke-width="0.35"/>'
           f'<path d="{fold}" fill="none" stroke="{DIE}" stroke-width="0.35" stroke-dasharray="3 2"/>')
    # knock out areas outside the net (white) so the flat shows the shape; artwork still bleeds 3 mm past every cut edge
    return page_svg(Wt, Ht, art + die), Wt, Ht

def sticker_round():
    d = 60; body = f'<circle cx="30" cy="30" r="{30 + BLEED}" fill="{S}"/>'
    sx, sy, sw, sh = B.SYM_BOX
    body += f'<g transform="translate(30 30) scale(.3) translate(-100 -100)">{B.seal_body("reverse").replace(chr(34) + "none" + chr(34), chr(34) + S + chr(34))}</g>'
    body += f'<circle cx="30" cy="30" r="30" fill="none" stroke="{DIE}" stroke-width="0.3"/>'
    return page_svg(d, d, body)

def sticker_rect():
    w, h = 80, 40; body = bg(w, h, G)
    g, _, _ = lock("horizontal", "black", "en", w / 2, h / 2, w=62, anchor="cc"); body += g
    body += f'<rect x="0" y="0" width="{w}" height="{h}" rx="5" fill="none" stroke="{DIE}" stroke-width="0.3"/>'
    return page_svg(w, h, body)

def thanks():
    w, h = 105, 148
    front = bg(w, h, S)
    front += clip(mesh(-3, 88, 111, 63, GR, G, seed=4, step=11, r=0.8, sw=0.3, accent_every=11), -3, 88, 111, 63, "th")
    g, _, _ = sym(w / 2, 22, 22, P, G, anchor="tc"); front += g
    front += txt("شكراً لأنك جزء", AR_B, 8.4, w / 2, 62, P, "middle")
    front += txt("من رحلتنا.", AR_B, 8.4, w / 2, 74, P, "middle")
    back = bg(w, h, P)
    back += txt("Thank you for being part", "InterTight-700", 6.0, 12, 30, S)
    back += txt("of our journey.", "InterTight-700", 6.0, 12, 38.5, S)
    back += txt("We build calm, precise apps for faith,", EN_R, 3.4, 12, 52, SL)
    back += txt("play, money and everyday life.", EN_R, 3.4, 12, 57.5, SL)
    back += f'<rect x="12" y="70" width="81" height="0.3" fill="{MI}"/>'
    back += txt("نصنع تطبيقات هادئة ودقيقة", AR_R, 4.0, 93, 84, SL, "end")
    back += txt("للإيمان واللعب والمال والحياة اليومية.", AR_R, 4.0, 93, 91.5, SL, "end")
    back += txt("— فريق آرت ميمي", AR_M, 4.2, 93, 104, S, "end")
    g, _, _ = lock("horizontal", "color", "en", 12, 126, h=8); back += g
    back += txt("artmimi.studio", MONO, 3.0, 93, 132.5, GD, "end")
    return [page_svg(w, h, front), page_svg(w, h, back)], w, h

def tape():
    w, h = 500, 48
    body = bg(w, h, S)
    x = 18
    while x < w:
        g, W, _ = sym(x, 13, 22, P, G); body += g
        x += W + 18
        g, W, _ = wm("en", P, G, x, 17, h=13); body += g
        x += W + 18
        g, W, _ = wm("ar", P, G, x, 14.5, h=19); body += g
        x += W + 26
    return page_svg(w, h, body)

def tote():
    w, h = 297, 420
    body = bg(w, h, P)
    g, _, _ = sym(w / 2, 110, 120, S, GD, anchor="tc"); body += g
    g, _, _ = wm("en", S, GD, w / 2, 262, w=170, anchor="tc"); body += g
    g, _, _ = wm("ar", S, GD, w / 2, 312, w=124, anchor="tc"); body += g
    return page_svg(w, h, body)

def tee_chest():
    w = h = 90; body = bg(w, h, S)
    g, _, _ = sym(w / 2, 14, 30, P, G, anchor="tc"); body += g
    g, _, _ = wm("en", P, G, w / 2, 54, w=62, anchor="tc"); body += g
    return page_svg(w, h, body)

def tee_back():
    w, h = 280, 350; body = bg(w, h, S)
    body += clip(mesh(-3, -3, 286, 230, GR, G, seed=8, step=26, r=2.4, sw=0.9, accent_every=7), -3, -3, 286, 230, "tb")
    body += txt("نكتب الكود", AR_B, 30, w / 2, 270, P, "middle")
    body += txt("كما يُرسم الفن.", AR_B, 30, w / 2, 312, P, "middle")
    body += txt("CODE · CRAFT · CALM", "InterTight-700", 11, w / 2, 338, G, "middle")
    return page_svg(w, h, body)

def mug():
    w, h = 200, 90; body = bg(w, h, P)
    g, _, _ = sym(48, h / 2, 40, S, GD, anchor="cc"); body += g
    g, _, _ = wm("en", S, GD, 152, 26, w=78, anchor="tc"); body += g
    g, _, _ = wm("ar", S, GD, 152, 50, w=56, anchor="tc"); body += g
    body += f'<rect x="-3" y="{h - 8}" width="{w + 6}" height="11" fill="{S}"/>'
    return page_svg(w, h, body)

def notebook():
    w, h = 148, 210; body = bg(w, h, S)
    body += clip(mesh(-3, 120, 154, 93, GR, G, seed=6, step=13, r=1.0, sw=0.35, accent_every=9), -3, 120, 154, 93, "nb")
    g, _, _ = sym(18, 24, 22, P, G); body += g
    body += txt("دفتر الأفكار", AR_B, 9, w - 18, 84, P, "end")
    body += txt("Ideas notebook", "InterTight-500", 6, w - 18, 94, AS, "end")
    body += f'<rect x="18" y="186" width="10" height="10" rx="2" fill="{G}"/>'
    body += txt("artmimi.studio", MONO, 3.6, w - 18, 193, AS, "end")
    return page_svg(w, h, body)

# ───────────────────────── mockups (RGB renders) ─────────────────────────
def mockups():
    import cairosvg
    out = f"{R}/packaging/mockups"; os.makedirs(out, exist_ok=True)
    def iso(face, w, h, mat):
        return f'<g transform="matrix({mat})">{face}</g>'
    c30, s30 = math.cos(math.radians(30)), math.sin(math.radians(30))

    def render(name, body, W, H, bgc="#E7E5DF"):
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><rect width="{W}" height="{H}" fill="{bgc}"/>{body}</svg>'
        cairosvg.svg2png(bytestring=svg.encode(), write_to=f"{out}/{name}.png", output_width=1600)

    def shadow(cx, cy, rx, ry, o=.13):
        return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#000" opacity="{o}"/>'

    # box (isometric): top=lid symbol, left=front wordmarks, right=side band
    L, D_, Hh = 320, 220, 120
    lid = f'<rect width="{L}" height="{D_}" fill="{S}"/>' + clip(mesh(0, 0, L, D_, GR, GR, seed=2, step=36, r=2.2, sw=.9, accent_every=999), 0, 0, L, D_, 'lidc')
    g, _, _ = sym(L / 2, D_ / 2, 110, P, G, anchor="cc"); lid += g
    # isometric faces — all three affines checked for a positive determinant (no mirroring)
    TOP = (c30, s30, -c30, s30)        # x → (cos30, sin30), y → (-cos30, sin30)
    LEFT = (c30, s30, 0, 1)            # front face: x along the lid's x-axis, y straight down
    RIGHT = (c30, -s30, 0, 1)          # side face
    for m_ in (TOP, LEFT, RIGHT):
        assert m_[0] * m_[3] - m_[1] * m_[2] > 0, m_
    lid = f'<rect width="{L}" height="{D_}" fill="{GR}"/>' + clip(mesh(0, 0, L, D_, S, S, seed=2, step=36, r=2.2, sw=.9, accent_every=999), 0, 0, L, D_, 'lidc')
    g, _, _ = sym(L / 2, D_ / 2, 104, P, G, anchor="cc")
    # rotate -45° in lid space: content-up maps to screen-up and content-right to screen-right, so the symbol reads upright (only foreshortened)
    lid += f'<g transform="rotate(-45 {L/2} {D_/2})">{g}</g>'
    lid += f'<rect width="{L}" height="{D_}" fill="none" stroke="{P}" stroke-opacity=".35" stroke-width="1.2"/>'
    front = f'<rect width="{L}" height="{Hh}" fill="{S}"/>'
    g, _, _ = wm("en", P, G, L / 2, 22, w=150, anchor="tc"); front += g
    g, _, _ = wm("ar", P, G, L / 2, 64, w=104, anchor="tc"); front += g
    front += f'<rect y="{Hh - 12}" width="{L}" height="12" fill="{G}"/>'
    side = f'<rect width="{D_}" height="{Hh}" fill="#07090C"/><rect y="{Hh - 12}" width="{D_}" height="12" fill="#9C7D33"/>'
    side += txt("artmimi.studio", MONO, 9, D_ / 2, 58, AS, "middle")
    ox, oy = 900, 150
    mt = lambda m_: " ".join(f"{v:.5f}" for v in m_)
    body = shadow(ox + 60, oy + 548, 430, 44)
    body += f'<g transform="translate({ox} {oy}) scale(1.35)">'
    body += f'<g transform="matrix({mt(TOP)} 0 0)">{lid}</g>'
    body += f'<g transform="translate({-c30*D_} {s30*D_}) matrix({mt(LEFT)} 0 0)">{front}</g>'
    body += f'<g transform="translate({c30*L - c30*D_} {s30*L + s30*D_}) matrix({mt(RIGHT)} 0 0)">{side}</g></g>'
    # business cards next to the box
    cf = f'<rect width="180" height="100" rx="3" fill="{S}"/>'; g, _, _ = lock("bilingual", "reverse", "en", 90, 50, w=116, anchor="cc"); cf += g
    cb = f'<rect width="180" height="100" rx="3" fill="{P}"/>'
    cb += txt("الاسم", AR_B, 9, 166, 25, S, "end") + txt("Name", "InterTight-700", 8.4, 14, 24, S)
    cb += txt("+966 5X XXX XXXX", MONO, 5, 14, 66, S) + txt("artmimi.studio", MONO, 5, 14, 76, S)
    g, _, _ = sym(90, 62, 19, S, GD, anchor="tc"); cb += g
    body += shadow(330, 860, 250, 30, .10)
    body += f'<g transform="translate(110 560) rotate(-8) scale(1.45)">{cb}</g><g transform="translate(230 640) rotate(4) scale(1.45)">{cf}</g>'
    render("box-and-cards", body, 1600, 1000)

    # tote
    tote_b = shadow(800, 930, 300, 36)
    tote_b += f'<path d="M640 270 C640 120 960 120 960 270" fill="none" stroke="#B9B4AA" stroke-width="30"/><path d="M640 270 C640 120 960 120 960 270" fill="none" stroke="{P}" stroke-width="22"/>'
    tote_b += f'<path d="M520 270 H1080 L1110 900 H490 Z" fill="{P}"/><path d="M520 270 H1080 L1110 900 H490 Z" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="2"/>'
    g, _, _ = sym(800, 380, 190, S, GD, anchor="tc"); tote_b += g
    g, _, _ = wm("en", S, GD, 800, 630, w=280, anchor="tc"); tote_b += g
    g, _, _ = wm("ar", S, GD, 800, 720, w=200, anchor="tc"); tote_b += g
    render("tote", tote_b, 1600, 1000, "#D9D6CE")

    # t-shirt front + back
    tee = lambda: f'<path d="M-170 -260 L-60 -300 C-40 -250 40 -250 60 -300 L170 -260 L260 -130 L180 -80 L160 -140 L160 300 L-160 300 L-160 -140 L-180 -80 L-260 -130 Z" fill="{S}"/>'
    tb = shadow(470, 860, 220, 26) + shadow(1130, 860, 220, 26)
    t1 = tee(); g, _, _ = sym(-80 + 0, -170, 42, P, G); t1 += g
    g, _, _ = wm("en", P, G, -80, -118, w=86); t1 += g
    tb += f'<g transform="translate(470 520)">{t1}</g>'
    t2 = tee() + clip(mesh(-130, -230, 260, 200, GR, G, seed=8, step=26, r=2.4, sw=.9, accent_every=7), -130, -230, 260, 200, "mt")
    t2 += txt("نكتب الكود", AR_B, 34, 0, 40, P, "middle") + txt("كما يُرسم الفن.", AR_B, 34, 0, 90, P, "middle")
    t2 += txt("CODE · CRAFT · CALM", "InterTight-700", 13, 0, 122, G, "middle")
    tb += f'<g transform="translate(1130 520)">{t2}</g>'
    render("tshirt-front-back", tb, 1600, 1000)

    # mug
    mg = shadow(800, 860, 260, 30)
    mg += f'<path d="M1010 380 C1140 380 1140 640 1010 640" fill="none" stroke="#B9B4AA" stroke-width="48"/><path d="M1010 380 C1140 380 1140 640 1010 640" fill="none" stroke="{P}" stroke-width="38"/>'
    mg += f'<path d="M580 250 H1020 V780 C1020 830 980 850 940 850 H660 C620 850 580 830 580 780 Z" fill="{P}"/>'
    mg += f'<ellipse cx="800" cy="250" rx="220" ry="26" fill="#CFCBC2"/><ellipse cx="800" cy="250" rx="200" ry="20" fill="{S}"/>'
    g, _, _ = sym(800, 400, 150, S, GD, anchor="tc"); mg += g
    g, _, _ = wm("en", S, GD, 800, 610, w=250, anchor="tc"); mg += g
    mg += f'<path d="M580 760 H1020 V780 C1020 830 980 850 940 850 H660 C620 850 580 830 580 780 Z" fill="{S}"/>'
    mg += f'<path d="M580 250 H660 V850 C620 850 580 830 580 780 Z" fill="#000" opacity=".05"/>'
    render("mug", mg, 1600, 1000, "#D9D6CE")

    # notebook + stickers
    nb = shadow(560, 900, 260, 30)
    nbf = f'<rect width="400" height="568" rx="10" fill="{S}"/>' + clip(mesh(0, 330, 400, 238, GR, G, seed=6, step=34, r=2.6, sw=.9, accent_every=9), 0, 330, 400, 238, "nb2")
    g, _, _ = sym(50, 66, 58, P, G); nbf += g
    nbf += txt("دفتر الأفكار", AR_B, 24, 340, 230, P, "end") + txt("Ideas notebook", "InterTight-500", 16, 340, 258, AS, "end")
    nbf += f'<rect x="-6" y="0" width="14" height="568" rx="4" fill="{GR}"/><rect x="366" y="0" width="14" height="568" fill="{G}"/>'
    nb += f'<g transform="translate(360 300) rotate(-3)">{nbf}</g>'
    seal = B.seal_body("reverse")
    nb += shadow(1120, 470, 150, 18, .10) + f'<g transform="translate(980 200) scale(1.4)">{seal}</g>'
    st = f'<rect width="300" height="150" rx="18" fill="{G}"/>'; g, _, _ = lock("horizontal", "black", "en", 150, 75, w=230, anchor="cc"); st += g
    nb += shadow(1130, 820, 170, 16, .10) + f'<g transform="translate(980 640) rotate(6)">{st}</g>'
    render("notebook-and-stickers", nb, 1600, 1000)

# ───────────────────────── main ─────────────────────────
def main():
    report = {}
    def job(name, pages, w, h, folder):
        pdf = f"{R}/{folder}/{name}.pdf"
        to_pdf(pages if isinstance(pages, list) else [pages], w, h, pdf)
        preview(pdf, f"{R}/{folder}/previews/{name}.png", dpi=72 if max(w, h) < 400 else (8 if max(w, h) > 1500 else 20))
        report[f"{folder}/{name}.pdf"] = check_cmyk(pdf)
    os.makedirs(f"{R}/print/previews", exist_ok=True); os.makedirs(f"{R}/packaging/previews", exist_ok=True)
    job("business-card-90x50mm", [card_front(), card_back()], 90, 50, "print")
    job("letterhead-A4", letterhead(), 210, 297, "print")
    job("rollup-banner-850x2000mm", rollup(), 850, 2000, "print")
    job("booth-backwall-3000x2400mm", booth(), 3000, 2400, "print")
    b, Wt, Ht = box(); job(f"gift-box-dieline-{int(Wt)}x{int(Ht)}mm_box-160x110x60", b, Wt, Ht, "packaging")
    job("sticker-round-60mm", sticker_round(), 60, 60, "packaging")
    job("sticker-rect-80x40mm", sticker_rect(), 80, 40, "packaging")
    p, w, h = thanks(); job("thank-you-card-A6", p, w, h, "packaging")
    job("packing-tape-48mm_repeat-500mm", tape(), 500, 48, "packaging")
    job("tote-bag-print-A3", tote(), 297, 420, "packaging")
    job("tshirt-chest-print-90x90mm", tee_chest(), 90, 90, "packaging")
    job("tshirt-back-print-280x350mm", tee_back(), 280, 350, "packaging")
    job("mug-wrap-200x90mm", mug(), 200, 90, "packaging")
    job("notebook-cover-A5", notebook(), 148, 210, "packaging")
    mockups()
    am.save(f"{R}/print/cmyk-check.json", json.dumps(report, indent=2))
    for k, v in report.items(): print(k, v)

if __name__ == "__main__":
    main()
