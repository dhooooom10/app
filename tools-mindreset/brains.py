"""Round 2 (client brief update: "the logo should be a brain"): three brain directions.

D — Settling waves: a side-view brain whose folds are waves that calm, top to bottom, into one straight line.
E — Five regions: the same brain in five parts (one per skill); one part lit.
F — Lit bridge: the brain seen from above, two hemispheres, the bridge between them lit.

No head profile, no coloured dots, no blob (the category's clichés, see research/icons).
All shapes are boolean-built with skia-pathops into single clean paths (no clip paths, no strokes in D/E/F symbols).
Importing this module registers D, E, F in marks.DIRS.
"""
import math

import pathops

import marks
from brain_sketch import circle, d_of, diff, rect, union
from brain2 import SIDE, path_from_d
from marks import DEEP_PURPLE, DEEP_TEAL, INK, LIFTED, PAPER, PEARL, PURPLE, PURPLE_D, TEAL, TEAL_D

BRAIN = path_from_d(SIDE)


def ribbon(pts, w, caps=(False, False)):
    """Closed polygon of width w along a polyline (normals averaged at joints), optional round caps."""
    n = len(pts)
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        x0, y0 = pts[max(0, i - 1)]
        x1, y1 = pts[min(n - 1, i + 1)]
        a = math.atan2(y1 - y0, x1 - x0)
        nx, ny = -math.sin(a) * w / 2, math.cos(a) * w / 2
        left.append((x + nx, y + ny)); right.append((x - nx, y - ny))
    p = pathops.Path(); pen = p.getPen()
    pen.moveTo(left[0])
    for q in left[1:]:
        pen.lineTo(q)
    for q in reversed(right):
        pen.lineTo(q)
    pen.closePath()
    parts = [p]
    if caps[0]:
        parts.append(circle(*pts[0], w / 2))
    if caps[1]:
        parts.append(circle(*pts[-1], w / 2))
    return union(parts)


def wave_pts(y, amp, x0=0, x1=100, cycles=3.2, n=120, phase=0.0):
    return [(x0 + (x1 - x0) * i / n, y - amp * math.sin(2 * math.pi * cycles * i / n + phase)) for i in range(n + 1)]


def bez(p0, p1, p2, p3, n=40):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d
                  for a, b, c, d in zip(p0, p1, p2, p3)) for t in [i / n for i in range(n + 1)]]


# ── D: settling waves ───────────────────────────────────────────────────────
WAVES = [(35, 5.6), (51, 2.5), (65.5, 0.0)]   # (baseline y, amplitude): agitated → calm → still
WAVE_W = 5.5


def waves_shape():
    cuts = union([ribbon(wave_pts(y, a), WAVE_W) for y, a in WAVES])
    return diff(BRAIN, cuts)


_WAVES_D = d_of(waves_shape())


def settling_waves(fill=TEAL, **_):
    return f'<path d="{_WAVES_D}" fill="{fill}" fill-rule="nonzero"/>'


# ── E: five regions ─────────────────────────────────────────────────────────
FISSURES = [
    (bez((4, 60), (24, 52), (46, 59), (72, 52)), (False, False)),   # lateral: frontal/parietal | temporal
    (bez((50, 4), (46, 27), (55, 38), (48, 57)), (False, False)),   # central: frontal | parietal
    (bez((84, 10), (67, 34), (73, 56), (59, 78)), (False, False)),  # parieto-occipital, down to the cerebellum
    (bez((52, 74), (63, 66), (72, 68), (96, 59)), (False, False)),  # cerebellum
]
FISS_W = 3.4


def regions_shape():
    cuts = union([ribbon(p, FISS_W, caps) for p, caps in FISSURES])
    return diff(BRAIN, cuts)


def _split_regions():
    """Return the five region paths (largest first is not guaranteed; we pick by centroid)."""
    shape = regions_shape()
    contours = []
    pen_d = d_of(shape)
    # split the compound path into its closed sub-paths
    for sub in pen_d.split("M")[1:]:
        d = "M" + sub.strip()
        nums = [float(v) for v in d.replace("M", " ").replace("L", " ").replace("C", " ").replace("Q", " ").replace("Z", " ").split()]
        xs, ys = nums[0::2], nums[1::2]
        if max(xs) - min(xs) > 8 and max(ys) - min(ys) > 8:   # drop slivers where fissures meet
            contours.append(d)
    return contours


_REGIONS = _split_regions()


def _centroid(d):
    nums = [float(v) for v in d.replace("M", " ").replace("L", " ").replace("C", " ").replace("Q", " ").replace("Z", " ").split()]
    xs, ys = nums[0::2], nums[1::2]
    return sum(xs) / len(xs), sum(ys) / len(ys)


def five_regions(fill=INK, lit=TEAL, **_):
    out = []
    for d in _REGIONS:
        cx, cy = _centroid(d)
        is_lit = lit and cx < 42 and cy < 52
        out.append(f'<path d="{d}" fill="{lit if is_lit else fill}"/>')
    return "".join(out)


# ── F: lit bridge (top view) ───────────────────────────────────────────────
def _hemi(sign):
    return union([circle(50 + sign * 18, 26, 13), circle(50 + sign * 25, 43, 14), circle(50 + sign * 24, 60, 14),
                  circle(50 + sign * 15, 74, 11), rect(min(50, 50 + sign * 26), 24, 26, 52)])


_BRIDGE_D = d_of(diff(union([_hemi(-1), _hemi(1)]), union([rect(46.5, 0, 7, 100), circle(50, 50, 13)])))


def lit_bridge(fill=PURPLE, node=PEARL, **_):
    return f'<path d="{_BRIDGE_D}" fill="{fill}"/><circle cx="50" cy="50" r="8.5" fill="{node}"/>'


# ── Register the directions ─────────────────────────────────────────────────
marks.DIRS.update({
    "D": dict(
        key="D", slug="settling-waves", ar="موجات تهدأ", en="Settling Waves", wm="A",
        symbol=lambda: settling_waves(TEAL), colors=[("Neural Teal", TEAL), ("Deep Teal", DEEP_TEAL)],
        latin="IBMPlexSans-500.ttf", latin_light="IBMPlexSans-300.ttf", arabic="IBMPlexSansArabic-500.ttf",
        type_note="IBM Plex Sans Arabic + IBM Plex Sans",
        mono=lambda c: settling_waves(c), light=lambda: settling_waves(TEAL_D),
        icon_bg=DEEP_TEAL, icon_symbol=lambda: settling_waves(TEAL),
        idea_ar=("دماغ يُرى من الجانب، وتلافيفه موجات. في الأعلى موجة مضطربة، وتحتها أهدأ، وفي الأسفل خط مستقيم ساكن. "
                 "التلافيف نفسها تحكي «إعادة التشغيل»: الأفكار المتلاطمة تهدأ حتى تستوي. الحركة من أعلى إلى أسفل، "
                 "فيقرؤها العربي والإنجليزي بالاتجاه نفسه، وفي الافتتاحية تتموّج الخطوط ثم تستقرّ واحداً بعد الآخر."),
        mood_ar="هادئ · واضح · يُعرف فوراً",
        pro_ar="دماغ يُعرف دون قراءة الاسم، وفكرة «التهدئة» داخل التلافيف نفسها؛ بعيد عن رؤوس المنافسين ونقاطهم.",
        con_ar="الدماغ موضوع مطروق في المجال؛ التميّز كله في معالجة الموجات، فيجب حمايتها في كل استخدام.",
    ),
    "E": dict(
        key="E", slug="five-regions", ar="خمس مناطق", en="Five Regions", wm="C",
        symbol=lambda: five_regions(PEARL, TEAL), colors=[("Soft White", PEARL), ("Neural Teal", TEAL)],
        latin="ReadexPro-600.ttf", latin_light="ReadexPro-300.ttf", arabic="ReadexPro-500.ttf",
        type_note="Readex Pro (عربي ولاتيني)",
        mono=lambda c: five_regions(c, c), light=lambda: five_regions(INK, TEAL_D),
        icon_bg=LIFTED, icon_symbol=lambda: five_regions(PEARL, TEAL),
        idea_ar=("الدماغ نفسه مقسوم بخمسة شقوق نظيفة إلى خمس مناطق، واحدة لكل مهارة. تضيء المنطقة التي تتدرّب عليها اليوم. "
                 "في التطبيق يصبح الشكل خريطة تقدّمك: تمتلئ كل منطقة بلون فئتها كلما أنهيت تمارينها. "
                 "لا ندّعي أن كل مهارة تقع في منطقة تشريحية بعينها؛ التقسيم رمزي."),
        mood_ar="منظّم · وظيفي · محفّز",
        pro_ar="يتحوّل إلى خريطة تقدّم حقيقية داخل التطبيق، ويربط الفئات الخمس بالرمز.",
        con_ar="الشقوق تختفي تحت 40 بكسل فيبقى دماغاً عادياً، وقد يُقرأ الرمز «دماغاً متشقّقاً» وهي رسالة سلبية لجمهور التعافي.",
    ),
    "F": dict(
        key="F", slug="lit-bridge", ar="الجسر المضيء", en="The Lit Bridge", wm="plain",
        symbol=lambda: lit_bridge(PURPLE, PEARL), colors=[("Electric Purple", PURPLE), ("Soft White", PEARL)],
        latin="Alexandria-600.ttf", latin_light="Alexandria-300.ttf", arabic="Alexandria-500.ttf",
        type_note="Alexandria (عربي ولاتيني)",
        mono=lambda c: lit_bridge(c, c), light=lambda: lit_bridge(PURPLE_D, INK),
        icon_bg=DEEP_PURPLE, icon_symbol=lambda: lit_bridge(PURPLE, PEARL),
        idea_ar=("الدماغ من أعلى: نصفان متقابلان، وبينهما نقطة مضيئة تصلهما. اللحظة التي يتّصل فيها نصفا التفكير ويصفو. "
                 "شكل متناظر تماماً، فلا يميل إلى اتجاه قراءة. وفي الافتتاحية يقترب النصفان ثم تضيء النقطة."),
        mood_ar="ذكي · متّزن · لافت",
        pro_ar="متناظر وواضح حتى 20 بكسل، والنقطة المضيئة تعطيه لحظة خاصة به.",
        con_ar="قد يُقرأ رئتين أو فراشة عند بعض الناس، والنصفان مع النقطة يشبهان «عيناً» في الأحجام الكبيرة.",
    ),
})
