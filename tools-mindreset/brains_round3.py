"""Round 3 (client: "none of them; it doesn't need a head, its SHAPE should be a brain"): G, H, I.

Round 2 drew a brain silhouette without folds, so it read as a cloud, a burger or a cracked egg.
Here recognition comes from anatomy (folds, cerebellum, brainstem; or the two hemispheres from above),
and each direction adds one idea on top. Geometry lives in brain4.py.
Importing this module registers G, H, I in marks.DIRS.
"""
import marks
from brain4 import side_line, side_lit, top_two
from color import oklch
from marks import AMBER, DEEP_PURPLE, DEEP_TEAL, INK, LIFTED, PEARL, PURPLE, PURPLE_D, TEAL, TEAL_D

AMBER_D = oklch(0.58, 0.14, 68)   # #AA6A05, 4.07:1 on paper

marks.DIRS.update({
    "G": dict(
        key="G", slug="lit-path", ar="المسار المضيء", en="The Lit Path", wm="A",
        symbol=lambda: side_lit(TEAL, AMBER), colors=[("Neural Teal", TEAL), ("Energy Amber", AMBER)],
        latin="IBMPlexSans-500.ttf", latin_light="IBMPlexSans-300.ttf", arabic="IBMPlexSansArabic-500.ttf",
        type_note="IBM Plex Sans Arabic + IBM Plex Sans",
        mono=lambda c: side_lit(c, c), light=lambda: side_lit(TEAL_D, AMBER_D),
        icon_bg=DEEP_TEAL, icon_symbol=lambda: side_lit(TEAL, AMBER),
        idea_ar=("دماغ يُرى من الجانب: تلافيف محفورة، ومخيخ، وجذع؛ فيُعرف دماغاً من أول نظرة. "
                 "وسط الشقوق الداكنة شقّ واحد مضاء بالكهرماني: مسار صافٍ يعبر الزحام. "
                 "«أعد تشغيل عقلك» أن يضيء فيك مسار واضح من جديد. وفي الافتتاحية يجري الضوء في الشق حتى آخره."),
        mood_ar="واضح · دافئ · يُعرف فوراً",
        pro_ar="أوضح الثلاثة دماغاً في كل المقاسات، والمسار المضيء يعطيه فكرة وحركة خاصة به دون أي رمز ممنوع.",
        con_ar="الدماغ الجانبي مألوف في المجال (BrainHQ)؛ تميّزه في الحفر واللون الواحد والمسار، فيجب حمايتها في كل استخدام.",
    ),
    "H": dict(
        key="H", slug="two-halves", ar="نصفان", en="Two Halves", wm="plain",
        symbol=lambda: top_two(PURPLE, TEAL), colors=[("Electric Purple", PURPLE), ("Neural Teal", TEAL)],
        latin="Alexandria-600.ttf", latin_light="Alexandria-300.ttf", arabic="Alexandria-500.ttf",
        type_note="Alexandria (عربي ولاتيني)",
        mono=lambda c: top_two(c, c), light=lambda: top_two(PURPLE_D, TEAL_D),
        icon_bg=LIFTED, icon_symbol=lambda: top_two(PURPLE, TEAL),
        idea_ar=("الدماغ من أعلى بنصفيه وتلافيفهما. نصف بنفسجي للعب والتدريب، ونصف فيروزي للهدوء والتعافي: "
                 "قسما التطبيق نفسه، ومعاً يصنعان عقلاً كاملاً. شكل متناظر، فلا يميل إلى اتجاه قراءة، "
                 "وفي الافتتاحية يقترب النصفان حتى يلتقيا."),
        mood_ar="متوازن · مرح · ذكي",
        pro_ar="يربط الرمز بقسمي التطبيق (الألعاب والعافية)، ومتناظر تماماً، وواضح حتى 20 بكسل.",
        con_ar="الفكرة في اللونين، فتضيع في النسخة الأحادية والرمادي ويبقى الشكل وحده، وقد يُقرأ من بعيد حبة جوز.",
    ),
    "I": dict(
        key="I", slug="calm-line", ar="الخط الهادئ", en="The Calm Line", wm="A",
        symbol=lambda: side_line(PEARL), colors=[("Soft White", PEARL), ("Deep Purple", DEEP_PURPLE)],
        latin="ReadexPro-500.ttf", latin_light="ReadexPro-300.ttf", arabic="ReadexPro-500.ttf",
        type_note="Readex Pro (عربي ولاتيني)",
        mono=lambda c: side_line(c), light=lambda: side_line(PURPLE_D),
        icon_bg=DEEP_PURPLE, icon_symbol=lambda: side_line(PEARL),
        idea_ar=("الدماغ مرسوم بخط بسماكة واحدة ونهايات مستديرة: خفيف، هادئ، ودود، ويترك مساحة حوله. "
                 "يناسب جانب العافية والهدوء في التطبيق. وفي الافتتاحية يرسم الخط الدماغ من الجذع صعوداً حتى يكتمل: "
                 "إعادة تشغيل حرفية."),
        mood_ar="هادئ · خفيف · ودود",
        pro_ar="أهدأ الثلاثة وأرقّها، وحركة «الرسم من جديد» طبيعية للخط وتحكي إعادة التشغيل.",
        con_ar="الأدمغة الخطية شائعة في مكتبات الأيقونات، فيحتاج سماكة وتفاصيل خاصة ليُعرف أنه لنا، ويضعف قليلاً عند 20 بكسل.",
    ),
})
