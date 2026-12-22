"""Compare every direction with the category's visual clichés and with the real competitor icons.

1. The competitors' App Store icons (mind-reset-brand/research/icons, fetched from the iTunes Search API)
   next to our six icons, at the same size.
2. Silhouette overlap (IoU) between each symbol and generic archetypes drawn here (not anyone's logo).
3. Silhouette overlap between each symbol and the figure cut out of each competitor icon (silhouette.py).
4. What we read from the icons, and the verdict per direction.

    python3 tools-mindreset/comparison.py
"""
import json
import os

from PIL import Image

from directions import OUT, page, render, write
from brain4 import side_line, side_lit, top_two
from brain5 import ORDER as _ORDER, ring_brain
from brain6 import top_brain
from brains import five_regions, lit_bridge, settling_waves
from marks import DIRS, icon_svg, into_place, spark_m, still_point
from silhouette import figure_mask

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
OURS = {"A": still_point(K, K), "B": spark_m(K, K, "#fff"), "C": into_place(K, K),
        "D": settling_waves(K), "E": five_regions(K, K), "F": lit_bridge(K, K),
        "G": side_lit(K, K), "H": top_two(K, K), "I": side_line(K), "J": ring_brain({k: K for k in _ORDER}),
        "K": top_brain({k: K for k in _ORDER})}
ICONS = os.path.join(HERE, "..", "mind-reset-brand", "research", "icons")
REAL = json.load(open(os.path.join(ICONS, "index.json")))
# figure extraction is unreliable on these two (gradient field / seasonal artwork): shown, not scored
NO_SCORE = {"NeuroNation", "Opal"}


def raster_jobs(tmp):
    jobs = []
    for name, svg in [(f"our-{k}", v) for k, v in OURS.items()] + [(f"arch-{k}", v[1]) for k, v in ARCH.items()]:
        p = os.path.join(tmp, f"{name}.svg")
        open(p, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">{svg}</svg>')
        jobs.append({"in": p, "out": os.path.join(tmp, f"{name}.png"), "w": 256, "h": 256, "scale": 1, "bg": "white"})
    return jobs


def mask(path, n=128):
    return mask_of(Image.open(path).convert("L").point(lambda v: 255 if v < 128 else 0), n)


def mask_of(bw, n=128):
    box = bw.getbbox()
    bw = bw.crop(box)
    w, h = bw.size
    s = max(w, h)
    sq = Image.new("L", (s, s), 0)
    sq.paste(bw, ((s - w) // 2, (s - h) // 2))
    return [v > 127 for v in sq.resize((n, n)).tobytes()]


def iou(a, b):
    inter = sum(x and y for x, y in zip(a, b))
    union = sum(x or y for x, y in zip(a, b))
    return inter / union if union else 0


COMPETITORS = [  # read from the real icons in research/icons (App Store, US, Dec 2026)
    ("Lumosity · Elevate · Peak · CogniFit · NeuroNation · Impulse",
     "ستة من سبعة تطبيقات تدريب ذهني: رأس بشري جانبي أبيض، وغالباً نقاط أو فقاعات ملوّنة داخله، على أزرق أو برتقالي",
     "لا رؤوس في أي اتجاه. اتجاهات الدماغ (D إلى K) دماغ وحده بلا رأس، ولا نقاط ملوّنة."),
    ("BrainHQ", "دماغ جانبي على شكل كتلة ملوّنة شفافة (أحمر وبرتقالي وأخضر) بلا تلافيف، على رمادي داكن",
     "⚠ الأقرب إلى G وI وJ (دماغ جانبي أيضاً)، وإلى D وE. يفرّقها: الكتلة عنده مصمتة بلا تلافيف، أما J فخطوط منفصلة بخمسة ألوان محددة، ومعه جذع وشق. K دماغ من أعلى لا من الجانب."),
    ("Headspace", "دائرة برتقالية بوجه مبتسم مغمض", "لا تشابه."),
    ("Calm", "كلمة Calm بخط يدوي أبيض على تدرّج أزرق", "لا تشابه."),
    ("Balance", "حرف B: نصفه العلوي أزرق، والسفلي فيروزي يفصلهما خط موجي، على أبيض",
     "⚠ D: موجة + فيروزي. الشكل مختلف (دماغ لا حرف) والحقل داكن لا أبيض، لكن العائلة اللونية والموجة متقاربتان: نراقبها، ونقوّي الفرق بالحقل الداكن دائماً."),
    ("one sec", "حلقة متدرّجة بفتحة ونقطة داكنة في الوسط، على كحلي",
     "⚠ A: حلقة على حقل داكن؛ أقرب منافس فعلي لـ A."),
    ("Opal", "إكليل موسمي على أخضر داكن (يتغيّر حسب المواسم)", "لا تشابه."),
    ("MindReset (Mind Help)", "سهم ↻ أزرق بابتسامة على أبيض",
     "لا تشابه في الرمز، لكنه يحمل اسمنا نفسه: انظر قسم الاسم."),
]


def _cls(v):
    return "hi" if v >= 0.5 else ("mid" if v >= 0.35 else "")


def _table(scores, cols, head_cells):
    rows = ""
    for k, sc in scores.items():
        cells = "".join(f'<td class="{_cls(sc[c])}">{sc[c]:.2f}</td>' for c in cols)
        top = max(((c, sc[c]) for c in cols), key=lambda kv: kv[1])
        rows += (f'<tr><th><div class="me">{icon_svg(k, 46)}<span>{k}</span></div></th>{cells}'
                 f'<td class="max"><bdi>{cols[top[0]]}</bdi> ({top[1]:.2f})</td></tr>')
    return f'<table><tr><th></th>{head_cells}<th class="max">الأقرب</th></tr>{rows}</table>'


def board(arch_scores, real_scores, H):
    real_row = "".join(
        f'<div class="ap"><img src="file://{os.path.abspath(os.path.join(ICONS, e["file"]))}"><span>{e["name"]}</span></div>'
        for e in REAL)
    our_row = "".join(f'<div class="ap"><div class="ic">{icon_svg(k, 76)}</div><span>{k} · {D["ar"]}</span></div>'
                      for k, D in DIRS.items())
    arch_cols = {a: v[0] for a, v in ARCH.items()}
    arch_head = "".join(f'<th class="h"><svg viewBox="0 0 100 100" width="34" height="34">{v[1].replace(K, "#9aa6ba")}</svg></th>'
                        for v in ARCH.values())
    scored = [e for e in REAL if e["name"] not in NO_SCORE]
    real_cols = {e["name"]: e["name"] for e in scored}
    real_head = "".join(f'<th class="h"><img class="th" src="file://{os.path.abspath(os.path.join(ICONS, e["file"]))}"></th>'
                        for e in scored)
    comp = "".join(f'<tr><td class="n">{n}</td><td>{d}</td><td>{v}</td></tr>' for n, d, v in COMPETITORS)
    css = """.w{padding:28px 34px;direction:rtl} h1{font:700 26px Plex;margin:0 0 4px;color:#F5F2E9} .sub{font:400 15px/1.7 Plex;color:#9aa6ba;margin:0 0 16px}
.sec{background:#0E1624;border-radius:16px;padding:18px 22px;margin-bottom:14px} h3{font:600 16px Plex;margin:0 0 12px;color:#cfd6e4}
.row{display:flex;gap:14px;flex-wrap:wrap;direction:ltr;justify-content:flex-start} .ap{width:96px;display:flex;flex-direction:column;align-items:center;gap:7px;font:500 12px/1.35 Plex;color:#9aa6ba;text-align:center;direction:rtl}
.ap img,.ic{width:76px;height:76px;border-radius:17px;display:block;overflow:hidden} .ours{margin-top:14px;padding-top:14px;border-top:1px solid #1f2a3d}
.lab{font:600 13px Plex;color:#8e99ad;margin:0 0 10px}
table{border-collapse:separate;border-spacing:0 5px;width:100%} td,th{font:500 13px Plex;color:#cfd6e4;text-align:center;padding:3px 5px}
.h{padding-bottom:2px} img.th{width:34px;height:34px;border-radius:8px} .me{display:flex;align-items:center;gap:10px;font:600 15px Plex;color:#F5F2E9;white-space:nowrap}
td.hi{background:#5a2a33;border-radius:8px} td.mid{background:#4a4126;border-radius:8px} td.max{font:500 13px Plex;color:#9aa6ba;text-align:right;white-space:nowrap}
.comp td{text-align:right;vertical-align:top;font:400 14px/1.7 Plex;padding:8px 10px;border-top:1px solid #1f2a3d} .comp td.n{font:600 14px PlexL;color:#F5F2E9;direction:ltr;text-align:left;width:230px}
.comp th{font:600 13px Plex;color:#8e99ad;text-align:right;padding:4px 10px}"""
    body = f"""<div class="w"><h1>المقارنة بالمجال: هل يشبه الرمز غيره؟</h1>
<p class="sub">أيقونات المنافسين هنا هي أيقوناتهم الفعلية من App Store (عبر واجهة iTunes Search، ديسمبر 2026)، معروضة للمقارنة فقط.
التداخل (IoU من 0 إلى 1) يقيس تطابق الصورة الظلّية: فوق 0.50 تشابه في الشكل يستحق المراجعة، وبين 0.35 و0.50 قرب جزئي. الرقم لا يرى اللون ولا الفكرة، فالحكم النهائي بالعين في القسم الأخير.</p>
<div class="sec"><p class="lab">المنافسون</p><div class="row">{real_row}</div>
<div class="ours"><p class="lab">اتجاهاتنا</p><div class="row">{our_row}</div></div></div>
<div class="sec"><h3>التداخل مع أنماط المجال المستهلكة (مرسومة هنا بشكل عام، ليست شعارات أحد)</h3>{_table(arch_scores, arch_cols, arch_head)}</div>
<div class="sec"><h3>التداخل مع الصورة الظلّية لأيقونات المنافسين الفعلية</h3>{_table(real_scores, real_cols, real_head)}
<p class="sub" style="margin:8px 0 0">استُبعد NeuroNation وOpal من الحساب: استخراج الشكل من خلفيتيهما غير موثوق (تدرّج / رسم موسمي)، وقورنا بالعين.<br>أي رمز مصمت متماسك يسجّل نحو 0.5 أو أكثر مع أي شكل متماسك، حتى دائرة Headspace؛ فالرقم هنا يقيس الكتلة لا الفكرة. بين اتجاهات الدماغ: I وJ أقلها لأنهما خطوط لا كتلة، ثم D لأن الموجات تقطع الكتلة؛ وE وF وG وH كتل شبه مصمتة.</p></div>
<div class="sec comp"><h3>ما تقوله الأيقونات، والحكم على كل اتجاه</h3><table><tr><th>التطبيق</th><th>الرمز والأيقونة</th><th>مقارنة باتجاهاتنا</th></tr>{comp}</table></div></div>"""
    return page(body, css, 1600, H)


if __name__ == "__main__":
    tmp = os.path.join(OUT, ".src", "iou")
    os.makedirs(tmp, exist_ok=True)
    jobs = raster_jobs(tmp)
    render(jobs)
    masks = {os.path.basename(j["out"])[:-4]: mask(j["out"]) for j in jobs}
    real = {e["name"]: mask_of(figure_mask(os.path.join(ICONS, e["file"])))
            for e in REAL if e["name"] not in NO_SCORE}
    arch_scores = {k: {a: iou(masks[f"our-{k}"], masks[f"arch-{a}"]) for a in ARCH} for k in OURS}
    real_scores = {k: {n: iou(masks[f"our-{k}"], m) for n, m in real.items()} for k in OURS}
    json.dump({"archetypes": arch_scores, "competitor_icons": real_scores},
              open(os.path.join(OUT, "similarity.json"), "w"), ensure_ascii=False, indent=1)
    H = 2600
    render([{"in": write("comparison.html", board(arch_scores, real_scores, H)),
             "out": os.path.join(OUT, "comparison.png"), "w": 1600, "h": H, "scale": 1}])
    for k in OURS:
        print(k, "arch", {a: round(v, 2) for a, v in arch_scores[k].items() if v >= 0.35},
              "| real", {a: round(v, 2) for a, v in real_scores[k].items() if v >= 0.35})
