#!/usr/bin/env python3
"""يولّد كل ملفات شعار «رَسِل» من مصدر واحد. التشغيل: pip install fonttools uharfbuzz brotli && python3 brand/build.py
النص محوّل إلى مسارات، فلا يحتاج الشعار إلى خط مثبّت."""
import io, pathlib
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "brand" / "logo"; OUT.mkdir(parents=True, exist_ok=True)
FILES = ROOT / "node_modules/@fontsource-variable/alexandria/files"
EMERALD, MINT, NIGHT, INK, WHITE, SOFT = "#067a57", "#2fc48d", "#0c2b22", "#13211c", "#ffffff", "#7be3b8"

# الأيقونة على شبكة 64: حرف الراء مسار انطلاق، وفي حضنه فقاعة محادثة
RA = "M44.2 12.6 55.6 8.300C57.500 13.200 58.500 18.300 58.500 23.500 58.500 44.300 41.200 57 6.400 58.500L5.300 46.600C32.300 45.200 46.500 37.800 46.500 23.600 46.500 19.900 45.700 16.300 44.200 12.600Z"
BUBBLE = "M5.500 21.500A15 15 0 1 1 20.500 36.500H7.500A2 2 0 0 1 5.500 34.500Z"
mark = lambda ra, bub: f'<path fill="{ra}" d="{RA}"/><path fill="{bub}" d="{BUBBLE}"/>'

def font(kind, wght):
    f = TTFont(next(FILES.glob(f"alexandria-{kind}-wght-normal.woff2")))
    f.flavor = None
    f = instantiateVariableFont(f, {"wght": wght}); b = io.BytesIO(); f.save(b)
    return hb.Font(hb.Face(b.getvalue()))

def outline(text, kind, wght, size, track=0):
    """يعيد مساري الحروف والتشكيل منفصلين حتى يأخذ التشكيل لون الفقاعة، مع حدود الرسم."""
    f = font(kind, wght); buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(f, buf)
    k = size / f.face.upem; x = 0; base, marks, box = [], [], [1e9, 1e9, -1e9, -1e9]
    for g, p in zip(buf.glyph_infos, buf.glyph_positions):
        d = []; ox, oy = x + p.x_offset, p.y_offset
        def pt(a, b):
            X, Y = (ox + a) * k, -(oy + b) * k
            box[0], box[1], box[2], box[3] = min(box[0], X), min(box[1], Y), max(box[2], X), max(box[3], Y)
            return f"{X:.2f} {Y:.2f}"
        fn = hb.DrawFuncs()
        fn.set_move_to_func(lambda a, b, _: d.append("M" + pt(a, b))); fn.set_line_to_func(lambda a, b, _: d.append("L" + pt(a, b)))
        fn.set_quadratic_to_func(lambda a, b, c, e, _: d.append(f"Q{pt(a, b)} {pt(c, e)}")); fn.set_cubic_to_func(lambda a, b, c, e, g2, h, _: d.append(f"C{pt(a, b)} {pt(c, e)} {pt(g2, h)}"))
        fn.set_close_path_func(lambda _: d.append("Z")); f.draw_glyph(g.codepoint, fn)
        (marks if p.x_advance == 0 else base).append("".join(d)); x += p.x_advance + (track / k if p.x_advance else 0)
    return "".join(base), "".join(marks), box

def join(first, second, gap, rtl):
    """يضع الكلمة الثانية بعد الأولى على السطر نفسه، ويعيد مسار الثانية بإزاحتها والحدود المشتركة."""
    (_, _, A), (d, m, B) = first, second
    dx = A[0] - gap - B[2] if rtl else A[2] + gap - B[0]
    return d + m, dx, [min(A[0], B[0] + dx), min(A[1], B[1]), max(A[2], B[2] + dx), max(A[3], B[3])]
_ar, _en, _es = outline("رَسِل", "arabic", 700, 60), outline("RASEL", "latin", 700, 44, 1.5), outline("RASEL", "latin", 600, 15, 1.5)
_wa, _we, _ws = outline("واتساب", "arabic", 400, 46), outline("WhatsApp", "latin", 400, 40), outline("WhatsApp", "latin", 400, 15, .6)
AR, AR_M, AB1 = _ar; EN, _, EB1 = _en; EN_S, _, ES1 = _es
w = lambda b: b[2] - b[0]
g = lambda x, y, body, s=1: f'<g transform="translate({x:.2f} {y:.2f}) scale({s})">{body}</g>'
def write(name, W, H, body, label="رَسِل واتساب RASEL WhatsApp"):
    (OUT / f"{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" role="img" aria-label="{label}">{body}</svg>\n', "utf8")

WA, WE, WS = join(_ar, _wa, 13, True), join(_en, _we, 11, False), join(_es, _ws, 5, False)
def lockups(full):
    AB, EB, ES = (WA[2], WE[2], WS[2]) if full else (AB1, EB1, ES1)
    for theme, ra, bub, ink in [("light", EMERALD, MINT, INK), ("dark", WHITE, MINT, WHITE), ("mono-dark", INK, INK, INK), ("mono-white", WHITE, WHITE, WHITE)]:
        m = mark(ra, bub); word = lambda x: g(x[1], 0, f'<path fill="{ink}" d="{x[0]}"/>') if full else ""
        ar = f'<path fill="{ink}" d="{AR}"/><path fill="{bub}" d="{AR_M}"/>' + word(WA); en = f'<path fill="{ink}" d="{EN}"/>' + word(WE); ens = f'<path fill="{ink}" d="{EN_S}"/>' + word(WS)
        write(f"mark-{theme}", 64, 64, m)
        # العربي: الأيقونة يمين الاسم. الإنجليزي: يسارها.
        mid = lambda b, H: H / 2 - (b[1] + b[3]) / 2
        H = 72
        write(f"horizontal-ar-{theme}", w(AB) + 84, H, g(-AB[0], mid(AB, H), ar) + g(w(AB) + 18, 4, m))
        write(f"horizontal-en-{theme}", w(EB) + 82, H, g(0, 4, m) + g(80 - EB[0], mid(EB, H), en))
        both = max(w(AB), w(ES)); hh = AB[3] - AB[1] + 12 + ES[3] - ES[1]; W = both + 104; h2 = max(hh, 84) + 4
        top = (h2 - hh) / 2
        write(f"horizontal-{theme}", W, h2, g((both - w(AB)) / 2 - AB[0], top - AB[1], ar) + g((both - w(ES)) / 2 - ES[0], h2 - top - ES[3], ens) + g(both + 20, (h2 - 80) / 2, m, 1.25))
        V = max(both, 88) + 8; mw = 88
        write(f"vertical-{theme}", V, mw + 18 + hh + 4, g((V - mw) / 2, 0, m, mw / 64) + g((V - w(AB)) / 2 - AB[0], mw + 18 - AB[1], ar) + g((V - w(ES)) / 2 - ES[0], mw + 18 + hh - ES[3], ens))

lockups(True)                                      # الاسم الكامل: رَسِل واتساب
OUT = OUT / "name-only"; OUT.mkdir(exist_ok=True)
lockups(False)                                     # رَسِل وحدها
OUT = OUT.parent

tile = lambda r, pad, bg=EMERALD: f'<rect width="64" height="64" rx="{r}" fill="{bg}"/>' + g(pad, pad, mark(WHITE, SOFT), (64 - 2 * pad) / 64)
write("app-icon", 64, 64, tile(15, 11.5)); write("app-icon-full", 64, 64, tile(0, 16)) # المربعة لأنظمة التشغيل التي تقص الزوايا بنفسها
(ROOT / "public/favicon.svg").write_text((OUT / "app-icon.svg").read_text("utf8"), "utf8")

box = lambda x: f'box: "{x[2][0]:.1f} {x[2][1]:.1f} {w(x[2]):.1f} {x[2][3]-x[2][1]:.1f}", height: {x[2][3]-x[2][1]:.1f}, ratio: {w(x[2])/(x[2][3]-x[2][1]):.3f}, word: "{x[0]}", dx: {x[1]:.2f}, ' + (lambda o: f'solo: {{ box: "{o[0]:.1f} {o[1]:.1f} {w(o):.1f} {o[3]-o[1]:.1f}", height: {o[3]-o[1]:.1f}, ratio: {w(o)/(o[3]-o[1]):.3f} }}')(AB1 if x is WA else EB1)
(ROOT / "src/ui/logo-paths.ts").write_text(f'''// مولّد من brand/build.py — لا يُعدَّل يدوياً
export const RA = "{RA}";
export const BUBBLE = "{BUBBLE}";
export const AR = {{ {box(WA)}, letters: "{AR}", marks: "{AR_M}" }};
export const EN = {{ {box(WE)}, letters: "{EN}" }};
''', "utf8")
print(len(list(OUT.rglob("*.svg"))), "svg")
