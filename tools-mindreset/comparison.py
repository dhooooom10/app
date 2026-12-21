"""Compare the three symbols with the category's visual clichés and with known competitor marks.

1. Silhouette overlap (IoU) between each symbol and generic archetypes drawn here (not anyone's logo):
   solid dot, head profile with dots, brain, three progress bars, refresh arrow, power symbol,
   dashed spinner (the app's current mark), concentric rings, script-in-gradient.
2. A table of competitor marks as described in research/name-and-market.md, with the verdict per direction.

    python3 tools-mindreset/comparison.py
"""
import io
import json
import os
import subprocess

from PIL import Image

from directions import OUT, page, render, write
from marks import DIRS, INK, PEARL, TEAL, icon_svg, still_point, spark_m, into_place

HERE = os.path.dirname(os.path.abspath(__file__))
K = "#000"
ARCH = {
    "dot": ("نقطة مصمتة", f'<circle cx="50" cy="50" r="38" fill="{K}"/>'),
    "head": ("رأس جانبي بنقاط", f'<path d="M30 88 V70 C18 62 16 46 22 34 C30 16 56 10 72 22 C82 30 84 42 82 50 L88 60 L80 62 V72 C80 78 74 80 66 78 L62 88 Z" fill="{K}"/>'),
    "brain": ("دماغ", f'<path d="M50 20 C40 10 22 16 22 30 C10 34 10 52 20 58 C16 72 30 84 44 78 C46 84 54 84 56 78 C70 84 84 72 80 58 C90 52 90 34 78 30 C78 16 60 10 50 20 Z" fill="{K}"/>'),
    "bars": ("أشرطة تقدّم", f'<rect x="18" y="54" width="16" height="30" rx="3" fill="{K}"/><rect x="42" y="38" width="16" height="46" rx="3" fill="{K}"/><rect x="66" y="18" width="16" height="66" rx="3" fill="{K}"/>'),
    "refresh": ("سهم إعادة ↻", f'<path d="M78 46 A30 30 0 1 1 64 22" fill="none" stroke="{K}" stroke-width="10" stroke-linecap="round"/><path d="M56 10 L78 20 L62 36 Z" fill="{K}"/>'),
    "power": ("زر التشغيل ⏻", f'<path d="M34 26 A32 32 0 1 0 66 26" fill="none" stroke="{K}" stroke-width="10" stroke-linecap="round"/><path d="M50 12 V48" stroke="{K}" stroke-width="10" stroke-linecap="round"/>'),
    "spinner": ("حلقة متقطعة (الشعار الحالي)", "".join(
        f'<path d="M{50 + 34 * __import__("math").cos(__import__("math").radians(a0)):.2f} {50 + 34 * __import__("math").sin(__import__("math").radians(a0)):.2f} '
        f'A34 34 0 0 1 {50 + 34 * __import__("math").cos(__import__("math").radians(a0 + 48)):.2f} {50 + 34 * __import__("math").sin(__import__("math").radians(a0 + 48)):.2f}" '
        f'fill="none" stroke="{K}" stroke-width="10" stroke-linecap="round"/>' for a0 in range(-78, 282, 72))),
    "rings": ("حلقات متداخلة", f'<circle cx="50" cy="50" r="38" fill="none" stroke="{K}" stroke-width="8"/><circle cx="50" cy="50" r="25" fill="none" stroke="{K}" stroke-width="8"/><circle cx="50" cy="50" r="12" fill="none" stroke="{K}" stroke-width="8"/>'),
    "target": ("هدف بنقطة", f'<circle cx="50" cy="50" r="36" fill="none" stroke="{K}" stroke-width="10"/><circle cx="50" cy="50" r="13" fill="{K}"/>'),
    "m": ("حرف M عادي", f'<path d="M18 82 V22 L50 58 L82 22 V82" fill="none" stroke="{K}" stroke-width="12" stroke-linejoin="round"/>'),
    "squares": ("مربعات متراصّة", f'<rect x="14" y="14" width="32" height="32" rx="6" fill="{K}"/><rect x="54" y="14" width="32" height="32" rx="6" fill="{K}"/><rect x="14" y="54" width="32" height="32" rx="6" fill="{K}"/><rect x="54" y="54" width="32" height="32" rx="6" fill="{K}"/>'),
}
OURS = {"A": still_point(K, K), "B": spark_m(K, K, "#fff"), "C": into_place(K, K)}


def raster_jobs(tmp):
    jobs = []
    for name, svg in [(f"our-{k}", v) for k, v in OURS.items()] + [(f"arch-{k}", v[1]) for k, v in ARCH.items()]:
        p = os.path.join(tmp, f"{name}.svg")
        open(p, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">{svg}</svg>')
        jobs.append({"in": p, "out": os.path.join(tmp, f"{name}.png"), "w": 256, "h": 256, "scale": 1, "bg": "white"})
    return jobs


def mask(path, n=128):
    im = Image.open(path).convert("L")
    bw = im.point(lambda v: 255 if v < 128 else 0)
    box = bw.getbbox()
    bw = bw.crop(box)
    w, h = bw.size
    s = max(w, h)
    sq = Image.new("L", (s, s), 0)
    sq.paste(bw, ((s - w) // 2, (s - h) // 2))
    return [v > 127 for v in sq.resize((n, n)).getdata()]


def iou(a, b):
    inter = sum(x and y for x, y in zip(a, b))
    union = sum(x or y for x, y in zip(a, b))
    return inter / union if union else 0


COMPETITORS = [  # from research/name-and-market.md (secondary sources; see that file for URLs)
    ("Headspace", "نقطة برتقالية مصمتة، غير دائرية تماماً", "A: حلقة مفرغة وقرص صغير في أسفلها، بلون فيروزي. لا تشابه في الشكل ولا اللون."),
    ("Calm", "كلمة Calm بخط يدوي أبيض على تدرّج أزرق إلى بنفسجي", "لا شيء مشترك؛ ولا نستخدم التدرّج الأزرق البنفسجي."),
    ("Elevate", "أزرق Science Blue؛ رأس جانبي بدوائر ملوّنة في شاشة البداية، وعلامة «دماغ مجرّد» للشركة الأم", "لا رؤوس ولا أدمغة في أي اتجاه."),
    ("NeuroNation", "رأس جانبي بنقاط ملوّنة على أزرق", "B يستعمل نقاطاً، لكن داخل حرف M لا رأس. تشابه ضعيف في «النقاط» فقط."),
    ("Peak", "الشعار الأصلي ثلاثة أشرطة تقدّم", "C مربعات متتابعة لا أشرطة صاعدة. تشابه ضعيف."),
    ("Balance", "الشكل غير متحقَّق؛ ألوانه Prussian Blue ‎#003748 وفيروزي ‎#30C5CA", "⚠ A: حقل الأيقونة ‎#023837 والحلقة ‎#37D8C9 قريبان جداً من ألوان Balance. يلزم التحقق من أيقونته، وإن تشابهت نغيّر حقل A إلى الكحلي."),
    ("Opal", "أبيض وأسود، شعار «Crest» وأحجار كريمة", "لا تشابه."),
    ("Lumosity · CogniFit · BrainHQ · Impulse · one sec", "لم يُتحقَّق منها: صفحات المتاجر محجوبة عن هذه البيئة", "تحتاج مقارنة يدوية بالصور قبل الاعتماد النهائي."),
]


def board(scores):
    arch_cells = "".join(
        f'<div class="ar"><svg viewBox="0 0 100 100" width="64" height="64">{svg.replace(K, "#9aa6ba")}</svg><span>{name}</span></div>'
        for name, svg in ARCH.values())
    rows = ""
    for k, D in DIRS.items():
        sc = scores[k]
        cells = "".join(
            f'<td class="{"hi" if v >= 0.5 else ("mid" if v >= 0.35 else "")}">{v:.2f}</td>' for v in sc.values())
        top = max(sc.items(), key=lambda kv: kv[1])
        rows += (f'<tr><th><div class="me">{icon_svg(k, 54)}<span>{k} · {D["ar"]}</span></div></th>{cells}'
                 f'<td class="max">{ARCH[top[0]][0]} ({top[1]:.2f})</td></tr>')
    head = "".join(f'<th class="h"><svg viewBox="0 0 100 100" width="40" height="40">{v[1].replace(K, "#9aa6ba")}</svg></th>' for v in ARCH.values())
    comp = "".join(f'<tr><td class="n">{n}</td><td>{d}</td><td>{v}</td></tr>' for n, d, v in COMPETITORS)
    css = """.w{padding:28px 34px;direction:rtl} h1{font:700 26px Plex;margin:0 0 4px;color:#F5F2E9} .sub{font:400 15px/1.7 Plex;color:#9aa6ba;margin:0 0 16px}
.sec{background:#0E1624;border-radius:16px;padding:18px 22px;margin-bottom:14px} h3{font:600 16px Plex;margin:0 0 12px;color:#cfd6e4}
table{border-collapse:separate;border-spacing:0 6px;width:100%} td,th{font:500 13px Plex;color:#cfd6e4;text-align:center;padding:4px 6px}
.h{padding-bottom:2px} .me{display:flex;align-items:center;gap:12px;font:600 15px Plex;color:#F5F2E9;white-space:nowrap}
td.hi{background:#5a2a33;border-radius:8px} td.mid{background:#4a4126;border-radius:8px} td.max{font:500 13px Plex;color:#9aa6ba;text-align:right}
.archs{display:flex;gap:16px;flex-wrap:wrap} .ar{display:flex;flex-direction:column;align-items:center;gap:6px;width:96px;font:500 12px Plex;color:#9aa6ba;text-align:center}
.comp td{text-align:right;vertical-align:top;font:400 14px/1.7 Plex;padding:8px 10px;border-top:1px solid #1f2a3d} .comp td.n{font:600 14px PlexL;color:#F5F2E9;white-space:nowrap;direction:ltr;text-align:left}
.comp th{font:600 13px Plex;color:#8e99ad;text-align:right;padding:4px 10px}"""
    body = f"""<div class="w"><h1>المقارنة بالمجال: هل يشبه الرمز غيره؟</h1>
<p class="sub">١) تداخل الصورة الظلّية (IoU من 0 إلى 1) بين كل رمز وأنماط المجال المستهلكة، مرسومة هنا بشكل عام وليست شعارات أحد. فوق 0.50 تشابه في الشكل يستحق المراجعة، وبين 0.35 و0.50 قرب جزئي.<br>
٢) جدول شعارات المنافسين كما وصفتها مصادر ثانوية (التفاصيل والروابط في <bdi>research/name-and-market.md</bdi>). صفحات المتاجر محجوبة عن هذه البيئة، فلم أعرض صور أيقوناتهم.</p>
<div class="sec"><h3>أنماط المجال المستهلكة</h3><div class="archs">{arch_cells}</div></div>
<div class="sec"><h3>تداخل الصورة الظلّية مع كل نمط</h3><table><tr><th></th>{head}<th class="max">الأقرب</th></tr>{rows}</table></div>
<div class="sec comp"><h3>شعارات المنافسين المعروفة</h3><table><tr><th>التطبيق</th><th>الرمز والأيقونة (من المصادر)</th><th>مقارنة باتجاهاتنا</th></tr>{comp}</table></div></div>"""
    return page(body, css, 1600, 1380)


if __name__ == "__main__":
    tmp = os.path.join(OUT, ".src", "iou")
    os.makedirs(tmp, exist_ok=True)
    jobs = raster_jobs(tmp)
    render(jobs)
    masks = {os.path.basename(j["out"])[:-4]: mask(j["out"]) for j in jobs}
    scores = {k: {a: iou(masks[f"our-{k}"], masks[f"arch-{a}"]) for a in ARCH} for k in OURS}
    json.dump(scores, open(os.path.join(OUT, "similarity.json"), "w"), ensure_ascii=False, indent=1)
    render([{"in": write("comparison.html", board(scores)), "out": os.path.join(OUT, "comparison.png"), "w": 1600, "h": 1380, "scale": 1}])
    for k, s in scores.items():
        print(k, {a: round(v, 2) for a, v in s.items()})
