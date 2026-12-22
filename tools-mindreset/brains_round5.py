"""Round 5 (client, with a reference: a line-art brain seen from above): direction K.

The round-capped strokes of the app's ring, in the same colours and quadrants, drawn as a top-view brain: two
scalloped hemispheres, with a fold hooking in from each side and from the back. The first version also had the
blue stroke as the midline; the client found it unneeded, so the mark keeps four strokes. Geometry lives in
brain6.py. Importing this module registers K in marks.DIRS.
"""
import marks
from brain6 import ORDER, SKILL_DARK, SKILL_LIGHT, top_brain
from brains_round4 import NAMES
from marks import LIFTED

marks.DIRS.update({
    "K": dict(
        key="K", slug="ring-strokes-top", ar="خطوط الحلقة · من أعلى", en="Ring Strokes, Top View", wm="A", chip_w=60,
        symbol=lambda: top_brain(SKILL_DARK), colors=[(NAMES[k], SKILL_DARK[k]) for k in ORDER if k != "logic"],
        latin="IBMPlexSans-500.ttf", latin_light="IBMPlexSans-300.ttf", arabic="IBMPlexSansArabic-500.ttf",
        type_note="IBM Plex Sans Arabic + IBM Plex Sans (خط التطبيق الحالي)",
        mono=lambda c: top_brain({k: c for k in ORDER}), light=lambda: top_brain(SKILL_LIGHT),
        icon_bg=LIFTED, icon_symbol=lambda: top_brain(SKILL_DARK),
        idea_ar=("خطوط شعار التطبيق اليوم، بألوانها وأرباعها، ترسم دماغاً من أعلى: نصفان بفصوص، "
                 "وثنية تدخل من كل جانب ومن الخلف، والفراغ بينهما هو الشقّ. "
                 "التركيز العميق والتركيز في الأمام، والسرعة والذاكرة في الخلف."),
        mood_ar="مألوف · ملوّن · دماغ واضح",
        pro_ar="شكل الدماغ من أعلى يُعرف فوراً، وكل خط يبقى في ربعه من الحلقة الحالية، فتنثني الحلقة دماغاً في الافتتاحية دون أن يتبدّل لون.",
        con_ar="الأزرق (المنطق) خرج من الرمز ويبقى لون فئة في التطبيق. وأيقونات الدماغ من أعلى شائعة؛ ما يميّزه الخطوط الملوّنة المنفصلة.",
    ),
})
