"""Stage 2: MIND RESET brand guidelines (HTML -> PDF) plus the usage images.

    python3 tools-mindreset/guide.py

Writes mind-reset-brand/guide/img/{misuse,icon-masks}.png, guide/mind-reset-brand-guidelines.html and .pdf.
Run after every other brand_*.py / mockups.py generator: it only lays out their outputs.
"""
import html
import os
import re

from PIL import Image, ImageDraw

from brain6 import ORDER, SKILL_DARK, draw, ring_order_strokes, top_strokes
from brand_final import COLORWAYS, FONTS, GAP, IMG, SW, lockup, render, svg_doc, write
from marks import text_svg

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), "mind-reset-brand")
GUIDE = os.path.join(ROOT, "guide")
NAVY, SURF, TEXT, MUTED, TEAL, AMBER, MISS = "#0E1624", "#182030", "#F5F2E9", "#BCB7A9", "#37D8C9", "#FCBE54", "#DEA9C1"


# ── usage images ─────────────────────────────────────────────────────────────
def misuse_cells():
    base = top_strokes(sw=SW, gap=GAP)
    ok = draw(base, SKILL_DARK, SW)
    shuffled = draw(base, dict(zip(["deep", "focus", "speed", "memory"], [SKILL_DARK[k] for k in ("memory", "speed", "focus", "deep")])), SW)
    grad = ('<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B5CF6"/><stop offset="1" stop-color="#3B82F6"/></linearGradient></defs>'
            + draw(base, {k: "url(#g)" for k in ORDER}, SW))
    glow = ('<defs><filter id="f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
            f'<g filter="url(#f)">{ok}</g>')
    outline = draw(base, SKILL_DARK, SW).replace('stroke-width="8', 'stroke-width="8.0" stroke-opacity="1') + draw(base, {k: NAVY for k in ORDER}, SW - 3)
    thick = draw(base, SKILL_DARK, 15)
    five = draw(ring_order_strokes(sw=SW), SKILL_DARK, SW)
    wm_bad, _, _ = text_svg("Mind Reset", "Sora-700.ttf", 15, 50, 96, TEXT, anchor="middle")
    return [
        ("لا تُدِر الرمز", f'<g transform="rotate(-24 50 50)">{ok}</g>'),
        ("لا تمطّه ولا تضغطه", f'<g transform="translate(-14 8) scale(1.28 .84)">{ok}</g>'),
        ("لا تبدّل أماكن الألوان", shuffled),
        ("لا تدرّج بنفسجي إلى أزرق", grad),
        ("لا توهّج ولا نيون", glow),
        ("لا تحوّله إلى خطوط محيطية", outline),
        ("لا تغلق الفجوات", thick),
        ("لا تُعِد الخط الخامس", five),
        ("لا تغيّر خط الاسم", f'<g transform="translate(18 0) scale(.64)">{ok}</g>{wm_bad}'),
        ("لا تضعه على خلفية مزدحمة", f'<rect x="-10" y="-10" width="120" height="120" fill="url(#p)"/><defs><pattern id="p" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#37D8C9"/><circle cx="5" cy="5" r="3" fill="#FC9382"/></pattern></defs>{ok}'),
    ]


def misuse_page():
    cells = []
    for i, (label, inner) in enumerate(misuse_cells()):
        cells.append(f'<div class="c"><svg viewBox="-10 -10 120 120" width="190" height="190" style="overflow:hidden;border-radius:16px;background:{SURF}">'
                     f'{inner.replace("id=\"g\"", f"id=\"g{i}\"").replace("url(#g)", f"url(#g{i})").replace("id=\"f\"", f"id=\"f{i}\"").replace("url(#f)", f"url(#f{i})").replace("id=\"p\"", f"id=\"p{i}\"").replace("url(#p)", f"url(#p{i})")}'
                     f'<path d="M84 -2 l12 12 M96 -2 l-12 12" stroke="{MISS}" stroke-width="3" stroke-linecap="round"/></svg><p>{label}</p></div>')
    return (f'<style>.g{{display:grid;grid-template-columns:repeat(5,1fr);gap:24px;padding:30px}}.c{{display:flex;flex-direction:column;align-items:center}}'
            f'p{{margin:12px 0 0;font:500 17px Plex;color:{TEXT}}}</style><div class="g">{"".join(cells)}</div>')


def icon_masks():
    ic = os.path.join(ROOT, "icon")
    W, H, s = 1600, 560, 260
    c = Image.new("RGB", (W, H), NAVY)
    fg = Image.open(f"{ic}/android/mipmap-xxxhdpi/ic_launcher_foreground.png").convert("RGBA")
    bg = Image.open(f"{ic}/android/mipmap-xxxhdpi/ic_launcher_background.png").convert("RGBA")
    ad = Image.alpha_composite(bg, fg).resize((s, s), Image.LANCZOS)
    ios = Image.open(f"{ic}/ios/AppIcon.appiconset/AppIcon-1024.png").convert("RGBA").resize((s, s), Image.LANCZOS)

    def masked(im, kind):
        m = Image.new("L", (s * 4, s * 4), 0)
        md = ImageDraw.Draw(m)
        k = s * 4
        if kind == "ios":
            md.rounded_rectangle((0, 0, k - 1, k - 1), int(k * 0.2237), 255)
        elif kind == "circle":
            inset = k * (108 - 72) / 108 / 2
            md.ellipse((inset, inset, k - inset, k - inset), 255)
        elif kind == "tear":
            inset = k * (108 - 72) / 108 / 2
            md.rounded_rectangle((inset, inset, k - inset, k - inset), int((k - 2 * inset) / 2), 255)
            md.rectangle((k / 2, k / 2, k - inset, k - inset), 255)
        elif kind == "squircle":
            inset = k * (108 - 72) / 108 / 2
            md.rounded_rectangle((inset, inset, k - inset, k - inset), int((k - 2 * inset) * 0.32), 255)
        m = m.resize((s, s), Image.LANCZOS)
        out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        out.paste(im, (0, 0), m)
        return out

    mono = Image.open(f"{ic}/android/mipmap-xxxhdpi/ic_launcher_monochrome.png").convert("RGBA").resize((s, s), Image.LANCZOS)
    themed = Image.alpha_composite(Image.new("RGBA", (s, s), "#CFE3D4"), Image.composite(Image.new("RGBA", (s, s), "#24432C"), Image.new("RGBA", (s, s), (0, 0, 0, 0)), mono.split()[3]))
    safe = ad.copy()
    sd = ImageDraw.Draw(safe)
    r = s * 33 / 108
    sd.ellipse((s / 2 - r, s / 2 - r, s / 2 + r, s / 2 + r), outline=AMBER, width=3)
    items = [(masked(ios, "ios"), "iOS"), (masked(ad, "circle"), "Android · دائرة"), (masked(ad, "tear"), "Android · قطرة"),
             (masked(ad, "squircle"), "Android · مربع مستدير"), (safe, "108dp · منطقة آمنة 66dp"), (masked(themed, "circle"), "أحادي اللون (Themed)")]
    gap = (W - len(items) * s) / (len(items) + 1)
    for i, (im, lab) in enumerate(items):
        x = int(gap + i * (s + gap))
        c.paste(im, (x, 70), im)
    c.save(os.path.join(IMG, "icon-masks.png"))
    return [lab for _, lab in items], [int(gap + i * (s + gap)) + s // 2 for i in range(len(items))]


# ── guide document ───────────────────────────────────────────────────────────
def img(rel, style=""):
    return f'<img src="file://{os.path.join(ROOT, rel)}" style="{style}"/>'


def md_table(path, start, end, limit=None):
    """Pull a markdown table from a file (between two headings) and turn it into HTML."""
    txt = open(path, encoding="utf-8").read()
    sec = txt[txt.index(start):txt.index(end) if end else len(txt)]
    rows = [r for r in sec.splitlines() if r.startswith("|") and not re.match(r"^\|[-| ]+\|$", r)]
    if limit:
        rows = rows[:limit + 1]
    out = []
    for i, r in enumerate(rows):
        cells = [c.strip() for c in r.strip("|").split("|")]
        tag = "th" if i == 0 else "td"
        conv = lambda c: re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(c)).replace("`", "")
        out.append("<tr>" + "".join(f"<{tag}>{conv(c)}</{tag}>" for c in cells) + "</tr>")
    return f'<table>{"".join(out)}</table>'


def build():
    lab, xs = icon_masks()
    mask_labels = "".join(f'<span style="position:absolute;top:350px;left:{x}px;transform:translateX(-50%);white-space:nowrap">{t}</span>' for t, x in zip(lab, xs))
    cover_lockup, w, h = lockup("vertical", COLORWAYS["color-on-dark"])
    cover, _, _ = svg_doc(cover_lockup, w, h)
    cover = cover.replace("<svg ", '<svg style="width:420px;height:auto" ', 1)
    pages = []

    def pg(num, title, body, note=""):
        pages.append(f'<section class="pg"><header><span class="n">{num:02d}</span><h1>{title}</h1></header>'
                     f'<div class="body">{body}</div><footer><span>MIND RESET · دليل الهوية · الإصدار 1</span>{f"<span>{note}</span>" if note else ""}</footer></section>')

    pages.append(f'<section class="pg cover"><div>{cover}</div><p>دليل الهوية · الإصدار 1</p></section>')
    pg(1, "الفكرة", f"""<div class="two"><div class="txt">
<p class="lead">حلقة التطبيق المكوّنة من خطوط ملوّنة تتحوّل إلى دماغ يُرى من أعلى. هذا هو «أعد تشغيل عقلك»: الأجزاء نفسها، مرتّبة من جديد.</p>
<p>أربعة خطوط بأربعة ألوان، كلٌّ منها فئة من فئات التدريب: التركيز العميق أعلى اليمين في القراءة العربية، والتركيز أعلى اليسار، وسرعة المعالجة والذاكرة في الأسفل. المنطق (الأزرق) خرج من الرمز ويبقى لون فئة في التطبيق.</p>
<p>الفجوات بين الخطوط جزء من الرمز: تقول إن العقل ليس كتلة واحدة، وإن كل مهارة تُدرَّب وحدها ثم تلتقي بالأخرى.</p>
<p class="muted">الشخصية: هادئ، ذكي، مشجّع. لا طبّي، ولا صاخب، ولا تقني بارد.</p></div>
<div>{img("explorations/K-ring-strokes-top/ring-to-brain.png", "width:100%;border-radius:18px")}</div></div>""")
    pg(2, "بناء الرمز", f"""<div class="two"><div>{img("guide/img/construction.png", "width:100%;border-radius:18px")}</div><div class="txt">
<p>كل نصف يقوم على قطع ناقص 75 × 88 في مربع 100. الفصوص أقواس دائرية حقيقية بين نقاط الوادي، انتفاخ كل منها 0.3 من الوتر، فتبقى الفجوات حادة لا منتفخة.</p>
<table><tr><th>القيمة</th><th>في مربع 100</th></tr><tr><td>سماكة الخط</td><td>8</td></tr><tr><td>أقل فجوة ظاهرة</td><td>6 (المقيس 7.1)</td></tr>
<tr><td>نهايات الخطوط والزوايا</td><td>دائرية</td></tr><tr><td>ثنية الطرف العلوي / السفلي</td><td>نصف قطر 6.5 / 5.5</td></tr>
<tr><td>الهامش داخل المربع</td><td>2</td></tr></table>
<p class="muted">النسخة الصغيرة (40 بكسل فأقل): سماكة 10.5، وفصوص أقل، وفجوة 7. تُستخدم تلقائياً في أيقونات 40 بكسل فأقل.</p>
<p class="muted">الملفات: <code>logo/symbol-*.svg</code> و<code>logo/symbol-small-*.svg</code>. المولّد: <code>tools-mindreset/brand_final.py</code>.</p></div></div>""")
    pg(3, "صيغ الشعار", f"""{img("guide/img/lockups.png", "width:100%;height:780px;object-fit:contain;border-radius:18px")}""",
       "أفقي (للواجهات اللاتينية) · أفقي من اليمين (للواجهات العربية) · عمودي · الرمز وحده")
    pg(4, "ألوان الشعار", f"""<div class="two"><div>{img("guide/img/colourways.png", "width:100%;border-radius:18px")}</div><div class="txt">
<table><tr><th>النسخة</th><th>متى</th></tr>
<tr><td>ملوّن على داكن</td><td>الأساس: التطبيق، الأيقونة، المتجر، الحركة.</td></tr>
<tr><td>ملوّن على فاتح</td><td>الوضع الفاتح، المطبوعات على ورق فاتح.</td></tr>
<tr><td>أبيض</td><td>فوق الصور والألوان الداكنة حين لا يكفي التباين.</td></tr>
<tr><td>أسود</td><td>طباعة لون واحد، الفاكس، الختم.</td></tr>
<tr><td>أحادي فيروزي</td><td>حين يجب أن يكون الشعار بلون العلامة وحده.</td></tr></table>
<p>الاسم: MIND بوزن 500 وRESET بوزن 300، بتباعد 0.1، بخط IBM Plex Sans. العبارة «أعد تشغيل عقلك» بخط IBM Plex Sans Arabic 400 وبعرض الاسم نفسه تماماً: اللغتان على مقياس واحد.</p>
<p class="muted">كل النصوص في ملفات الشعار محوّلة إلى مسارات. كل نسخة: SVG وPNG شفاف بطول 4096 بكسل.</p></div></div>""")
    pg(5, "المساحة الآمنة والحد الأدنى", f"""<div class="two"><div>{img("guide/img/clearspace.png", "width:100%;border-radius:18px")}
<p>المساحة الآمنة x = ربع ارتفاع الرمز، من كل الجهات. لا نص ولا صورة ولا حافة داخلها.</p></div><div class="txt">
{img("guide/img/sizes.png", "width:100%;border-radius:18px")}
<table><tr><th>الصيغة</th><th>أصغر حجم رقمي</th><th>أصغر حجم مطبوع</th></tr>
<tr><td>الرمز</td><td>24 بكسل (النسخة الصغيرة تحت 40)</td><td>6 مم</td></tr>
<tr><td>أفقي</td><td>عرض 140 بكسل</td><td>عرض 30 مم</td></tr>
<tr><td>عمودي</td><td>عرض 96 بكسل</td><td>عرض 22 مم</td></tr></table>
<p class="muted">تحت هذه الأحجام تصغر العبارة العربية عن الحد المقروء؛ استخدم الرمز وحده.</p></div></div>""")
    pg(6, "استخدامات ممنوعة", f"""{misuse_page()}<p class="muted" style="padding:0 30px">يُستخدم الشعار من ملفات <code>logo/</code> كما هو. لا يُعاد رسمه، ولا يُضاف إليه ظل أو توهّج أو حدّ، ولا يوضع على خلفية تقلّ فيها الخطوط عن تباين 3:1.</p>""")
    pg(7, "أيقونة التطبيق", f"""<div style="position:relative;height:420px;color:{MUTED};font-size:16px">{img("guide/img/icon-masks.png", "width:100%;border-radius:18px")}{mask_labels}</div>
<div class="two"><div class="txt"><p>الحقل #182030 (سطح التطبيق الداكن)، والرمز 62% من عرض الأيقونة. في أندرويد يقع الرمز داخل دائرة الأمان 66dp من لوح 108dp (أبعد نقطة 31.2dp). النسخة الأحادية تتبع لون النظام.</p></div>
<div class="txt"><p class="muted"><code>icon/ios/AppIcon.appiconset</code> كاملة مع Contents.json، ومنها نسختا iOS الداكنة والملوّنة بلون النظام · <code>icon/android</code> لكل الكثافات مع adaptive وmonochrome وأيقونة الإشعار · <code>icon/web</code>: favicon.ico و192 و512 وmaskable.</p></div></div>""")
    pg(8, "الألوان", f"""<div class="two" style="grid-template-columns:1.35fr 1fr"><div>{img("guide/img/palette.png", "width:100%;border-radius:18px")}</div><div class="txt">
<p class="lead">اللون الرئيسي: Neural Teal ‎#37D8C9‎ (داكن) و‎#02736E‎ (فاتح).</p>
<p>هو لون الفعل في التطبيق: الأزرار والتقدّم وفئة التركيز. هادئ وحيّ معاً، بعيد عن بنفسجي وأزرق تطبيقات الذكاء الاصطناعي، ويعطي 10.2:1 على الكحلي.</p>
<ul><li>الكحلي Deep Navy خلفية الوضع الأساسي الداكن.</li><li>الكهرماني Energy Amber للمكافآت فقط: النقاط والسلسلة والأوسمة.</li>
<li>الخطأ في اللعبة بالورد الهادئ (miss)، لا بالأحمر.</li><li>قسم العافية بلون الضباب (mist)، بلا أصوات وبحركة أبطأ.</li>
<li>لا تدرّج من البنفسجي إلى الأزرق، ولا نيون.</li><li>لون الفئة لا يحمل المعنى وحده: معه الشكل والنمط والاسم.</li></ul>
<p class="muted">المصدر الواحد: <code>tokens/tokens.ts</code> و<code>tokens/colors.json</code>، مولَّدان من لوحة التطبيق نفسها (OKLCH).</p></div></div>""")
    pg(9, "التباين", f"""<div class="two"><div class="txt">{md_table(os.path.join(ROOT, "tokens", "contrast.md"), "## الوضع الداكن", "## الوضع الفاتح", 16)}</div>
<div class="txt">{md_table(os.path.join(ROOT, "tokens", "contrast.md"), "## الوضع الفاتح", None, 16)}</div></div>""",
       "56 زوجاً في الوضعين، كلها تجتاز AA. الجدول الكامل: tokens/contrast.md")
    pg(10, "الفئات الخمس", f"""{img("categories/sheet.png", "width:100%;max-height:760px;object-fit:contain;border-radius:18px")}""",
       "كل فئة: لون وشكل ونمط. تبقى مميّزة بالرمادي وتحت محاكاة عمى الألوان الثلاثة.")
    pg(11, "الخط", f"""{img("guide/img/type-compare.png", "width:100%;border-radius:18px;max-height:600px;object-fit:cover;object-position:top")}
<p><b>IBM Plex Sans Arabic</b> (رخصة OFL 1.1): عائلة واحدة للعربي واللاتيني، وأرقامها جدولية تلقائياً فلا يهتزّ المؤقّت ولا النتيجة، وهي خط التطبيق الحالي فلا تكلفة انتقال. Readex Pro أقرب إلى طابع الألعاب وأرقامه متناسبة، وAlexandria أقوى في العناوين وأثقل في النصوص الطويلة.</p>""")
    pg(12, "سلّم الأحجام", f"""{img("guide/img/type-scale.png", "width:100%;border-radius:18px")}
<p class="muted">ارتفاع السطر العربي 1.5–1.6 من الحجم. لا تباعد أحرف ولا أحرف كبيرة في العربية. التسمية التوضيحية العربية أكبر درجة (14/22).</p>""")
    pg(13, "أيقونات الواجهة", f"""{img("icons-ui/sheet.png", "width:100%;max-height:700px;object-fit:contain;border-radius:18px")}
<p class="muted">شبكة 24، خط 2، نهايات دائرية، وفجوة مفتوحة واحدة كما في الرمز. خمس للفئات وخمس للتنقّل واثنتان للسلسلة والإنجاز.</p>""")
    pg(14, "أسلوب الرسوم", f"""<div class="two"><div>{img("illustration/style.png", "width:100%;border-radius:18px")}</div>
<div class="txt">{img("illustration/welcome.png", "width:100%;border-radius:14px")}{img("illustration/daily-challenge.png", "width:100%;border-radius:14px;margin-top:12px")}
{img("illustration/breathing.png", "width:60%;border-radius:14px;margin-top:12px")}</div></div>""")
    pg(15, "الحركة", f"""{img("motion/frames.png", "width:100%;border-radius:18px;max-height:640px;object-fit:contain")}
<p>الحلقة الحالية تظهر ثم تنطوي إلى الدماغ في 1.35 ثانية؛ الخطوط تستقرّ واحداً بعد الآخر بفارق 70 مللي ثانية، والأزرق ينكمش ويتلاشى. النسخة القصيرة 0.48 ثانية (الخطوط تُرسم)، ونسخة تقليل الحركة تلاشٍ 0.15 ثانية. الوميض: ومضة بطيئة واحدة في الثانية كحد أقصى بحساب WCAG، والحد 3. التفاصيل: <code>motion/README.md</code>.</p>""")
    pg(16, "الصوت", f"""{img("sound/preview.png", "width:100%;border-radius:18px;max-height:640px;object-fit:contain")}
<p>عائلة واحدة بمقام دو الكبير وجرس واحد ناعم. شعار الصوت أربع نغمات، واحدة لكل خط، ترتفع ثم تستقرّ. لا صوت في وضع الصامت ولا في قسم العافية. صُنعت بالكود (CC0): <code>tools-mindreset/sound.py</code>.</p>""")
    pg(17, "النبرة", f"""<div class="two"><div class="txt">{md_table(os.path.join(GUIDE, "tone-of-voice.md"), "## 1. الشخصية", "## 2.")}
<p class="lead" style="margin-top:20px">مدرّب ذهني هادئ وذكي ومشجّع. يقول ما حدث، ويقترح الخطوة التالية، ثم يترك المستخدم يكمل.</p></div>
<div class="txt">{md_table(os.path.join(GUIDE, "tone-of-voice.md"), "## 4. حدود الادعاءات", "## 5.", 7)}</div></div>""",
       "الدليل الكامل وأمثلة الواجهة الثمانية عشر: guide/tone-of-voice.md")
    pg(18, "في التطبيق", f"""{img("mockups/overview.png", "width:100%;border-radius:18px;max-height:760px;object-fit:contain")}""",
       "القيم المخترعة معلَّمة «مثال».")
    pg(19, "المتجر والتواصل", f"""<div class="two" style="grid-template-columns:1.5fr 1fr"><div>{img("mockups/store-page.png", "width:100%;border-radius:18px")}</div>
<div style="display:flex;gap:16px;align-items:flex-start">{img("mockups/social-avatar.png", "width:44%;border-radius:50%")}{img("mockups/social-post.png", "width:52%;border-radius:14px")}</div></div>""")
    pg(20, "الملفات", """<div class="two"><pre>mind-reset-brand/
  logo/          5 صيغ × 5 ألوان · SVG + PNG 4096
  icon/ios/      AppIcon.appiconset + Contents.json
  icon/android/  mipmap لكل الكثافات + adaptive + monochrome
  icon/web/      favicon.ico · 192 · 512 · maskable
  categories/    شكل ونمط وبطاقة لكل فئة (SVG)
  icons-ui/      12 أيقونة (SVG)
  illustration/  الأسلوب + 3 أمثلة
  motion/        Lottie JSON + MP4
  sound/         WAV + المصدر
  mockups/       الشاشات والمتجر والتواصل
  tokens/        colors.json · tokens.ts · typography.json
  guide/         هذا الدليل + النبرة</pre>
<div class="txt"><p>كل ملف يُعاد توليده من <code>tools-mindreset/</code>: لا رسم يدوي في أي ملف تسليم.</p>
<p>الخطوط: IBM Plex Sans وIBM Plex Sans Arabic، رخصة SIL Open Font License 1.1 (<code>tools-mindreset/fonts/OFL-*.txt</code>).</p>
<p>الأصوات والرسوم والأيقونات من صنعنا (CC0)، بلا خدمات مدفوعة.</p>
<p class="muted">الاسم MIND RESET يحتاج فحصاً قانونياً قبل التسجيل: <code>research/name-and-market.md</code>.</p></div></div>""")

    css = f"""@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-400.ttf);font-weight:400}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-500.ttf);font-weight:500}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-600.ttf);font-weight:600}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-700.ttf);font-weight:700}}
@page{{size:1600px 1000px;margin:0}}*{{box-sizing:border-box}}html,body{{margin:0;background:{NAVY};color:{TEXT};font-family:Plex}}
.pg{{width:1600px;height:1000px;padding:56px 64px 40px;position:relative;page-break-after:always;overflow:hidden;display:flex;flex-direction:column}}
header{{display:flex;align-items:baseline;gap:18px;margin-bottom:26px}}header .n{{font:600 18px Plex;color:{TEAL};direction:ltr}}h1{{margin:0;font:700 38px/1.3 Plex}}
.body{{flex:1;min-height:0}}footer{{display:flex;justify-content:space-between;color:#7E8DA8;font-size:13px;margin-top:14px}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start}}.txt p{{font-size:17px;line-height:1.75;margin:0 0 14px}}
.lead{{font-size:22px!important;line-height:1.6!important;font-weight:500}}.muted{{color:{MUTED}}}ul{{font-size:16.5px;line-height:1.85;padding-right:20px;margin:0 0 14px}}
code{{font-family:Plex;direction:ltr;unicode-bidi:isolate;background:{SURF};padding:1px 6px;border-radius:6px;font-size:.9em}}
table{{border-collapse:collapse;width:100%;font-size:14.5px;margin:6px 0 16px}}th,td{{text-align:right;padding:7px 10px;border-bottom:1px solid #222B3D;vertical-align:top;line-height:1.55}}
th{{color:{MUTED};font-weight:600}}td code,th code{{font-size:13px}}
pre{{font:15px/1.9 Plex;background:{SURF};padding:24px 28px;border-radius:18px;direction:ltr;text-align:left;margin:0;white-space:pre}}
.cover{{align-items:center;justify-content:center;gap:40px}}.cover p{{font-size:22px;color:{MUTED};margin:0}}"""
    doc = f'<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>MIND RESET · دليل الهوية</title><style>{css}</style></head><body>{"".join(pages)}</body></html>'
    out_html = os.path.join(GUIDE, "mind-reset-brand-guidelines.html")
    open(out_html, "w", encoding="utf-8").write(doc)
    render([{"in": out_html, "out": os.path.join(GUIDE, "mind-reset-brand-guidelines.pdf"), "w": 1600, "h": 1000,
             "pdf": {"width": "1600px", "height": "1000px"}},
            {"in": write("misuse.html", f'<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{css}</style></head><body style="width:1200px;height:560px">{misuse_page()}</body></html>'),
             "out": os.path.join(IMG, "misuse.png"), "w": 1200, "h": 560, "scale": 1}])
    return len(pages)


if __name__ == "__main__":
    print(build(), "pages")
