"""MIND RESET — the three creative directions: symbols, wordmarks and lockups, drawn as SVG paths.

Every symbol lives in a 100 x 100 box. Text is shaped with HarfBuzz and converted to outlines,
so no SVG here needs a font installed to render.
"""
import functools
import os

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

from textpath import _load, glyph_runs

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "fonts")

# Colours taken from the app's approved palette (src/theme/palette.generated.ts, dark scheme).
INK = "#0E1624"      # Deep Navy, bg
NAVY2 = "#192233"    # surface
TEAL = "#37D8C9"     # Neural Teal (primary, dark)
PURPLE = "#B688FE"   # Electric Purple (memory block)
PEARL = "#F5F2E9"    # Soft White (text on dark)
AMBER = "#FCBE54"    # Energy Amber (rewards only)
PAPER = "#F8F6F1"    # light bg
TEAL_D = "#00746C"   # teal for light backgrounds (approx. app light primary)
PURPLE_D = "#7C3BD0"
DEEP_TEAL = "#023837"    # A icon field: oklch(0.31 0.056 192)
DEEP_PURPLE = "#2D1A49"  # B icon field: oklch(0.27 0.085 300)
LIFTED = "#192437"       # C icon field: oklch(0.26 0.04 262)


# ── Symbols ─────────────────────────────────────────────────────────────────
def still_point(ring=TEAL, disc=PEARL, knock=None):
    """A — the still point: a closed ring and a disc that has come to rest at its lowest point.
    Ring: centre radius 36, stroke 9.5. Disc: radius 12.5, 4 units above the ring's inner edge."""
    R, sw, dr, gap = 36, 9.5, 12.5, 4
    cy = 50 + (R - sw / 2) - gap - dr
    return (f'<circle cx="50" cy="50" r="{R}" fill="none" stroke="{ring}" stroke-width="{sw}"/>'
            f'<circle cx="50" cy="{cy:.2f}" r="{dr}" fill="{disc}"/>')


def spark_m(stroke=PURPLE, node=PEARL, ground=INK):
    """B — the lit connection: an M drawn through five points (one per skill); the joint
    in the valley lights up. `ground` is the colour behind it (the node is cut out of the stroke)."""
    d = "M18 80 V26 L50 60 L82 26 V80"
    return (f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'
            f'<circle cx="18" cy="26" r="9" fill="{stroke}"/><circle cx="82" cy="26" r="9" fill="{stroke}"/>'
            f'<circle cx="50" cy="60" r="13.5" fill="{ground}"/><circle cx="50" cy="60" r="10" fill="{node}"/>')


def into_place(ghost=PURPLE, block=TEAL):
    """C — into place: a block tumbles in (two outline positions, 40 and 20 degrees) and lands square."""
    s, out = 32, []
    for (x, y, rot, sw) in [(29, 29, 40, 3.6), (45, 45, 20, 5.2)]:
        out.append(f'<rect x="{x - s / 2 + sw / 2}" y="{y - s / 2 + sw / 2}" width="{s - sw}" height="{s - sw}" '
                   f'rx="{s * .27 - sw / 2:.2f}" fill="none" stroke="{ghost}" stroke-width="{sw}" transform="rotate({rot} {x} {y})"/>')
    S = 36
    out.append(f'<rect x="{66 - S / 2}" y="{66 - S / 2}" width="{S}" height="{S}" rx="{S * .27:.2f}" fill="{block}"/>')
    return "".join(out)


# ── Text to outlines ─────────────────────────────────────────────────────────
def font(name):
    return os.path.join(FONTS, name)


@functools.lru_cache(maxsize=None)
def outline(text, fontfile, size, tracking=0.0):
    """Return (path_d, (xmin, ymin, xmax, ymax)) with the baseline at y=0, starting at x=0."""
    _, tt, gs, _ = _load(font(fontfile))
    runs, _ = glyph_runs(text, font(fontfile), size, tracking)
    parts, bp = [], BoundsPen(gs)
    for name, gx, gy, s in runs:
        pen = SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        t = (s, 0, 0, -s, gx, gy)
        gs[name].draw(TransformPen(pen, t))
        gs[name].draw(TransformPen(bp, t))
        parts.append(pen.getCommands())
    return " ".join(p for p in parts if p), bp.bounds


def text_svg(text, fontfile, size, x, y, fill, tracking=0.0, anchor="start"):
    d, (x0, y0, x1, y1) = outline(text, fontfile, size, tracking)
    w = x1 - x0
    dx = {"start": -x0, "middle": -x0 - w / 2, "end": -x0 - w}[anchor]
    return f'<path transform="translate({x + dx:.2f} {y:.2f})" d="{d}" fill="{fill}"/>', w, (y0, y1)


# ── Direction definitions ────────────────────────────────────────────────────
DIRS = {
    "A": dict(
        key="A", slug="still-point", ar="نقطة السكون", en="The Still Point",
        symbol=still_point, colors=[("Neural Teal", TEAL), ("Soft White", PEARL)],
        latin="IBMPlexSans-500.ttf", latin_light="IBMPlexSans-300.ttf", arabic="IBMPlexSansArabic-500.ttf",
        type_note="IBM Plex Sans Arabic + IBM Plex Sans",
        mono=lambda c: still_point(c, c),
        light=lambda: still_point(TEAL_D, INK),
        icon_bg=DEEP_TEAL, icon_symbol=lambda: still_point(TEAL, PEARL),
        idea_ar=("حلقة مغلقة تمثّل اليوم والجلسة، وفي داخلها قرص استقرّ في أدنى نقطة منها. "
                 "كالكرة في وعاء: مهما اهتزّت تعود إلى القاع وتسكن. هذا هو «إعادة التشغيل»: عودة العقل إلى توازنه، لا زرّ تشغيل. "
                 "الحلقة نفسها تصبح مؤشر تقدّم الجلسة اليومية في التطبيق، والقرص هو كرة التنفس في قسم العافية."),
        mood_ar="هادئ · متوازن · وظيفي",
        pro_ar="يخدم اللعب والهدوء معاً؛ الحلقة مؤشر تقدّم فعلي في التطبيق، ولا يعتمد على الاسم.",
        con_ar="يعيش في عائلة الدوائر المزدحمة؛ تميّزه من موضع القرص ولون الحقل.",
    ),
    "B": dict(
        key="B", slug="lit-connection", ar="الوصلة المضيئة", en="The Lit Connection",
        symbol=spark_m, colors=[("Electric Purple", PURPLE), ("Soft White", PEARL)],
        latin="Alexandria-600.ttf", latin_light="Alexandria-300.ttf", arabic="Alexandria-500.ttf",
        type_note="Alexandria (عربي ولاتيني)",
        mono=lambda c: spark_m(c, c),
        light=lambda: spark_m(PURPLE_D, INK, PAPER),
        icon_bg=DEEP_PURPLE, icon_symbol=lambda: spark_m(PURPLE, PEARL, DEEP_PURPLE),
        idea_ar=("حرف M مرسوم بخط واحد يمرّ بخمس نقاط، واحدة لكل مهارة. حين يكتمل المسار تضيء الوصلة في قاعه: "
                 "لحظة يتّصل فيها التفكير ويصفو. اتجاه حرفي جريء يقرأه الجمهور اللاتيني فوراً، "
                 "ويضع الاسم في قلب الرمز."),
        mood_ar="ذكي · واثق · مباشر",
        pro_ar="الاسم داخل الرمز؛ يُقرأ فوراً عند الجمهور اللاتيني، وحركته قوية.",
        con_ar="حرف لاتيني لا يقرؤه العربي رمزاً، وحروف M كثيرة، ويسقط الرمز إن تغيّر الاسم.",
    ),
    "C": dict(
        key="C", slug="into-place", ar="في مكانه", en="Into Place",
        symbol=into_place, colors=[("Electric Purple", PURPLE), ("Neural Teal", TEAL)],
        latin="ReadexPro-600.ttf", latin_light="ReadexPro-300.ttf", arabic="ReadexPro-500.ttf",
        type_note="Readex Pro (عربي ولاتيني)",
        mono=lambda c: into_place(c, c),
        light=lambda: into_place(PURPLE_D, TEAL_D),
        icon_bg=LIFTED, icon_symbol=lambda: into_place(PURPLE, TEAL),
        idea_ar=("مكعّب يتقلّب ثم يستقرّ مربّعاً في مكانه. الإطاران الفارغان هما الأفكار المشتّتة، والمربّع الممتلئ هو اللحظة "
                 "التي «تركب» فيها الأمور. البنفسجي (التفكير) يتحوّل إلى الفيروزي (الصفاء). "
                 "اتجاه مرح يقترب من روح الألعاب، ويحكي قصته كاملة في الحركة."),
        mood_ar="مرح · محفّز · حيوي",
        pro_ar="أكثرها تفرّداً في الشكل، وأقربها إلى روح الألعاب.",
        con_ar="يضعف تحت 40 بكسل، وأقل هدوءاً لقسم العافية، وقصّته تحتاج الحركة.",
    ),
}


def wordmark(key, color=PEARL, accent=None, size=100):
    """Latin wordmark for a direction. Returns (svg_inner, width, height); origin top-left."""
    D = DIRS[key]
    style = D.get("wm", key)
    if style == "plain":
        t = 0.03
        a, aw, (y0, y1) = text_svg("MIND", D["latin"], size, 0, 0, color, t)
        gapx = size * 0.34
        b, bw, _ = text_svg("RESET", D["latin"], size, aw + gapx, 0, color, t)
        return f'<g transform="translate(0 {-y0:.2f})">{a}{b}</g>', aw + gapx + bw, -y0
    if style == "A":
        # Weight steps down from MIND to RESET: the name itself goes quiet. Wide, even tracking.
        t = 0.1
        m, mw, (y0, y1) = text_svg("MIND", D["latin"], size, 0, 0, color, t)
        gapx = size * 0.42
        r, rw, _ = text_svg("RESET", D["latin_light"], size, mw + gapx, 0, color, t)
        cap = -y0
        return f'<g transform="translate(0 {cap:.2f})">{m}{r}</g>', mw + gapx + rw, cap
    if style == "B":
        # The M of MIND is the symbol's M, its stroke matched to the stem of the letters.
        _, (sx0, sy0, sx1, sy1) = outline("I", D["latin"], size)
        stem = sx1 - sx0
        cap = -sy0
        sc = cap / 54            # the symbol's M is 54 units tall (26..80)
        swu = stem / sc          # stroke in symbol units
        mw = (64 + swu) * sc
        ox = (-18 + swu / 2) * sc
        node_bg = INK if color != INK else PAPER
        mpath = (f'<g transform="translate({ox:.2f} {-26 * sc + swu / 2 * sc:.2f}) scale({sc:.4f})">'
                 f'<path d="M18 80 V26 L50 60 L82 26 V80" fill="none" stroke="{color}" stroke-width="{swu:.2f}" '
                 f'stroke-linejoin="round" stroke-linecap="butt"/>'
                 f'<circle cx="50" cy="60" r="{swu * 1.05:.2f}" fill="{node_bg}"/><circle cx="50" cy="60" r="{swu * 0.72:.2f}" fill="{accent or PURPLE}"/></g>')
        gap1 = size * 0.06
        rest, rw, _ = text_svg("IND", D["latin"], size, mw + gap1, cap, color, 0.03)
        sp = size * 0.34
        r2, r2w, _ = text_svg("RESET", D["latin"], size, mw + gap1 + rw + sp, cap, color, 0.03)
        return f'{mpath}{rest}{r2}', mw + gap1 + rw + sp + r2w, cap
    # C: two lines stacked flush left, so the name itself sits like a block; a square lands after MIND.
    t = 0.01
    a, aw, (ay0, ay1) = text_svg("MIND", D["latin"], size, 0, 0, color, t)
    cap = -ay0
    lead = cap * 1.32
    b, bw, _ = text_svg("RESET", D["latin"], size, 0, lead, color, t)
    sq = cap * 0.3
    dot = f'<rect x="{aw + size * 0.07:.2f}" y="{-sq:.2f}" width="{sq:.2f}" height="{sq:.2f}" rx="{sq * .27:.2f}" fill="{accent or TEAL}"/>'
    w = max(aw + size * 0.07 + sq, bw)
    return f'<g transform="translate(0 {cap:.2f})">{a}{dot}{b}</g>', w, cap + lead


def tagline(key, color=PEARL, size=60, fit=None):
    """Arabic tagline as outlines. With fit=width the size is chosen so the line is exactly that wide."""
    D = DIRS[key]
    if fit:
        _, (x0, _, x1, _) = outline("أعد تشغيل عقلك", D["arabic"], 100)
        size = 100 * fit / (x1 - x0)
    d, w, (y0, y1) = text_svg("أعد تشغيل عقلك", D["arabic"], size, 0, 0, color)
    return f'<g transform="translate(0 {-y0:.2f})">{d}</g>', w, y1 - y0


def lockup_h(key, fg=PEARL, bg=None, accent=None, sym=None, height=120):
    """Horizontal lockup: symbol | wordmark over the Arabic tagline. Returns (svg_inner, w, h)."""
    D = DIRS[key]
    s = height
    sym_svg = sym if sym is not None else D["symbol"]()
    stacked = D.get("wm", key) == "C"
    wm, ww, wh = wordmark(key, fg, accent, size=s * 0.3 if stacked else s * 0.36)
    tg, tw, th = tagline(key, fg, fit=ww) if stacked else tagline(key, fg, size=s * 0.2)
    gap = s * 0.18
    x = s + gap
    if stacked:
        # stacked name: the tagline goes under the two lines, right-aligned to read from the Arabic side.
        tot = wh + s * 0.12 + th
        y0 = (s - tot) / 2
        body = (f'<g transform="translate({x:.2f} {y0:.2f})">{wm}</g>'
                f'<g transform="translate({x + ww - tw:.2f} {y0 + wh + s * 0.12:.2f})" opacity=".78">{tg}</g>')
        w = x + max(ww, tw)
    else:
        tot = wh + s * 0.14 + th
        y0 = (s - tot) / 2
        body = (f'<g transform="translate({x:.2f} {y0:.2f})">{wm}</g>'
                f'<g transform="translate({x + ww - tw:.2f} {y0 + wh + s * 0.14:.2f})" opacity=".78">{tg}</g>')
        w = x + max(ww, tw)
    return f'<svg viewBox="0 0 100 100" x="0" y="0" width="{s}" height="{s}">{sym_svg}</svg>{body}', w, s


def icon_svg(key, size=1024, shape="squircle", bg=None, mono=None, scale=0.64):
    """App icon artwork. shape: squircle (iOS-like preview), square (the real iOS master), circle, none."""
    D = DIRS[key]
    if key == "B" and mono:
        inner = spark_m(mono, mono, bg or D["icon_bg"])
    else:
        inner = D["mono"](mono) if mono else D["icon_symbol"]()
    bg = bg or D["icon_bg"]
    off = (1 - scale) / 2 * 100
    if shape == "squircle":
        clip = squircle_path(100)
        back = f'<path d="{clip}" fill="{bg}"/>'
    elif shape == "circle":
        back = f'<circle cx="50" cy="50" r="50" fill="{bg}"/>'
    elif shape == "square":
        back = f'<rect width="100" height="100" fill="{bg}"/>'
    else:
        back = ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="{size}" height="{size}">{back}'
            f'<g transform="translate({off:.2f} {off:.2f}) scale({scale})">{inner}</g></svg>')


def squircle_path(s=100, n=5.0, steps=160):
    """Superellipse approximating the iOS icon mask."""
    import math
    pts = []
    for i in range(steps):
        t = 2 * math.pi * i / steps
        c, si = math.cos(t), math.sin(t)
        x = abs(c) ** (2 / n) * (1 if c >= 0 else -1)
        y = abs(si) ** (2 / n) * (1 if si >= 0 else -1)
        pts.append(f"{s / 2 + x * s / 2:.2f} {s / 2 + y * s / 2:.2f}")
    return "M" + " L".join(pts) + " Z"
