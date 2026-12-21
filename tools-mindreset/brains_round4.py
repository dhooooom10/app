"""Round 4 (client: "the idea: these same lines, but in the shape of a brain"): direction J.

The app's current mark is a ring of five round-capped strokes, one per skill. J keeps the strokes, their colours
and their positions around the centre, and bends them into a brain. Geometry lives in brain5.py.
Importing this module registers J in marks.DIRS.
"""
import marks
from brain5 import ORDER, SKILL_DARK, SKILL_LIGHT, ring_brain
from marks import LIFTED

NAMES = dict(focus="Focus", memory="Memory", logic="Logic", speed="Speed", deep="Deep")

marks.DIRS.update({
    "J": dict(
        key="J", slug="five-strokes", ar="الخطوط الخمسة", en="Five Strokes", wm="A", chip_w=60,
        symbol=lambda: ring_brain(SKILL_DARK), colors=[(NAMES[k], SKILL_DARK[k]) for k in ORDER],
        latin="IBMPlexSans-500.ttf", latin_light="IBMPlexSans-300.ttf", arabic="IBMPlexSansArabic-500.ttf",
        type_note="IBM Plex Sans Arabic + IBM Plex Sans (خط التطبيق الحالي)",
        mono=lambda c: ring_brain({k: c for k in ORDER}), light=lambda: ring_brain(SKILL_LIGHT),
        icon_bg=LIFTED, icon_symbol=lambda: ring_brain(SKILL_DARK),
        idea_ar=("الخطوط الخمسة نفسها في شعار التطبيق اليوم، بألوانها ومواضعها، لكنها ترسم دماغاً بدل الدائرة. "
                 "كل خط مهارة: التركيز أعلى الرأس، والذاكرة خلفه، والمنطق أسفله مع الجذع، والسرعة جبهته وشقّه، والتركيز العميق مقدّمته. "
                 "المهارات الخمس معاً تصنع عقلاً كاملاً، وفي الافتتاحية تنثني الحلقة دماغاً."),
        mood_ar="مألوف · ملوّن · يُعرف فوراً",
        pro_ar="يحفظ ما يعرفه المستخدم اليوم (الحلقة وألوانها) ويحوّله دماغاً واضحاً، والألوان هي فئات التطبيق نفسها، فالرمز يعمل داخل الواجهة.",
        con_ar="خمسة ألوان تحتاج انضباطاً: تحت 29 بكسل تتقارب الخطوط، والنسخة الأحادية تعتمد على الشكل وحده.",
    ),
})
