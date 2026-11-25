"""Visual QA sheets for the final identity, built from the exported files themselves.

python3 tools/tests.py <refs_dir_with_competitor_icons_or_empty>
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "wird-brand"))
sys.path.insert(0, HERE)
from brand import PALETTE  # noqa: E402

REFS = sys.argv[1] if len(sys.argv) > 1 else ""
OUT = os.path.join(ROOT, "tests")
os.makedirs(OUT, exist_ok=True)
FONTS = os.path.join(ROOT, "tokens", "fonts")
R = "file://" + ROOT


def lum(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


HEAD = f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
@font-face{{font-family:P;src:url(file://{FONTS}/IBMPlexSansArabic-400.ttf)}}
@font-face{{font-family:P;font-weight:600;src:url(file://{FONTS}/IBMPlexSansArabic-600.ttf)}}
@font-face{{font-family:L;src:url(file://{FONTS}/IBMPlexSans-500.ttf)}}
body{{margin:0;background:#EFE9DD;font-family:P,L;color:#18211E}}
.page{{padding:44px 56px}} h1{{font-size:28px;margin:0 0 6px;font-weight:600}} .sub{{color:#4E5B55;margin:0 0 26px;font-size:16px}}
.card{{background:#FBF8F2;border-radius:16px;padding:26px 30px;margin-bottom:22px}}
.lab{{font-size:15px;color:#4E5B55;margin:0 0 16px}}
.row{{display:flex;gap:30px;align-items:flex-end;flex-wrap:wrap;direction:ltr}}
.cap{{font-family:L;font-size:13px;color:#4E5B55;text-align:center;margin-top:8px}}
img{{display:block;image-rendering:auto}} .sq{{border-radius:22.37%}} .ci{{border-radius:50%}}
.td{{border-radius:50% 50% 50% 16%}} .rs{{border-radius:18%}}
.wall{{padding:22px;border-radius:14px}} .gs{{filter:grayscale(1)}}
.stack{{position:relative;overflow:hidden}} .stack img{{position:absolute;inset:0;width:100%;height:100%}}
.ok{{color:#14634F;font-weight:600}} .warn{{color:#8A6D3B;font-weight:600}}
table{{border-collapse:collapse;width:100%;font-size:15px}} td,th{{padding:9px 10px;border-bottom:1px solid #E4DCCB;text-align:start}}
.sw{{display:inline-block;width:18px;height:18px;border-radius:4px;vertical-align:middle;margin-inline-end:6px;outline:1px solid rgba(0,0,0,.1)}}
</style></head><body><div class="page">"""


def sizes_sheet():
    allsz = f"{R}/icon/ios/AppIcon-AllSizes.appiconset"
    items = [("1024", f"{allsz}/AppIcon-1024x1024@1x.png", 256), ("180", f"{allsz}/AppIcon-60x60@3x.png", 180),
             ("120", f"{allsz}/AppIcon-60x60@2x.png", 120), ("60", f"{allsz}/AppIcon-20x20@3x.png", 60),
             ("40", f"{allsz}/AppIcon-20x20@2x.png", 40), ("29", f"{allsz}/AppIcon-29x29@1x.png", 29),
             ("20", f"{allsz}/AppIcon-20x20@1x.png", 20)]

    def row(bg):
        cells = "".join(f'<div><img class="sq" src="{src}" width="{w}" height="{w}"><div class="cap" style="color:{"#C9D3CE" if bg != "#FFFFFF" else "#4E5B55"}">{n}px{" (shown 256)" if n == "1024" else ""}</div></div>'
                        for n, src, w in items)
        return f'<div class="wall" style="background:{bg}"><div class="row">{cells}</div></div>'
    html = HEAD + """<h1>اختبار المقاسات</h1><p class="sub">ملفات AppIcon الفعلية معروضة بحجمها الحقيقي بالبكسل (1024 مصغّرة إلى 256). ابتداءً من 64px وما دونها تُستخدم النسخة البصرية المخصّصة للمقاسات الصغيرة: ألواح أعرض، بلا فجوة تضفير، وفجوة صفحات أوسع.</p>
<div class="card"><p class="lab">على خلفية فاتحة</p>""" + row("#FFFFFF") + """</div>
<div class="card"><p class="lab">على خلفية داكنة (الوضع الليلي)</p>""" + row("#1C1C1E") + """</div>
<div class="card"><p class="lab">على خلفية صورة (شاشة رئيسية)</p>""" + row("#6F7F78") + "</div></div></body></html>"
    return html, 1600, 980


def masks_sheet():
    fg = f"{R}/icon/android/res/mipmap-xxxhdpi/ic_launcher_foreground.png"
    bg = f"{R}/icon/android/res/mipmap-xxxhdpi/ic_launcher_background.png"
    mono = f"{R}/icon/android/res/mipmap-xxxhdpi/ic_launcher_monochrome.png"
    ios = f"{R}/icon/ios/AppIcon.appiconset/AppIcon-1024.png"

    def adaptive(cls, size=170, inset=18):
        # the launcher shows the central 72dp of the 108dp layers; inset = 18dp each side
        return (f'<div class="stack {cls}" style="width:{size}px;height:{size}px">'
                f'<img src="{bg}" style="inset:-{size*inset/72:.1f}px;width:{size*108/72:.1f}px;height:{size*108/72:.1f}px">'
                f'<img src="{fg}" style="inset:-{size*inset/72:.1f}px;width:{size*108/72:.1f}px;height:{size*108/72:.1f}px"></div>')

    safe = (f'<div class="stack" style="width:260px;height:260px;border-radius:12px;background:#0D3B30">'
            f'<img src="{fg}"><div style="position:absolute;inset:{260*18/108:.1f}px;border:2px solid rgba(255,255,255,.75);border-radius:50%"></div>'
            f'<div style="position:absolute;inset:{260*21/108:.1f}px;border:2px dashed #E9C46A;border-radius:50%"></div></div>')
    themed = (f'<div class="stack ci" style="width:150px;height:150px;background:#DCE8E2">'
              f'<img src="{mono}" style="inset:-37.5px;width:225px;height:225px;filter:brightness(0) saturate(100%) invert(22%) sepia(26%) saturate(800%) hue-rotate(115deg)"></div>')
    html = HEAD + f"""<h1>اختبار الأقنعة والأيقونة المتكيّفة</h1><p class="sub">iOS: الملف المربّع الكامل يقصّه النظام. أندرويد: الطبقتان الفعليتان (الخلفية + المقدّمة 108dp) داخل أقنعة المشغّلات الشائعة.</p>
<div class="card"><p class="lab">iOS · دائرة · قطرة · مربع مدوّر — من ملف AppIcon-1024</p><div class="row">
<div><img class="sq" src="{ios}" width="170"><div class="cap">iOS squircle</div></div>
<div><img class="ci" src="{ios}" width="170"><div class="cap">circle</div></div>
<div><img class="td" src="{ios}" width="170"><div class="cap">teardrop</div></div>
<div><img class="rs" src="{ios}" width="170"><div class="cap">rounded square</div></div></div></div>
<div class="card"><p class="lab">Adaptive Icon من طبقات أندرويد الفعلية · الأبيض = الجزء الظاهر 72dp · الأصفر المتقطّع = المنطقة الآمنة 66dp</p><div class="row">
<div>{safe}<div class="cap">108dp canvas · 72dp visible · 66dp safe</div></div>
<div>{adaptive('ci')}<div class="cap">circle</div></div>
<div>{adaptive('td')}<div class="cap">teardrop</div></div>
<div>{adaptive('rs')}<div class="cap">squircle</div></div>
<div>{themed}<div class="cap">Android 13 themed (monochrome)</div></div></div></div></div></body></html>"""
    return html, 1600, 900


def mono_sheet():
    L = f"{R}/logo"
    html = HEAD + f"""<h1>الأحادي والرمادي</h1><p class="sub">النسخة البيضاء والسوداء ملف مستقل بلون واحد؛ والرمادي هو النسخة الملوّنة بعد إزالة اللون للتأكد من أن التباين بين الحامل والصفحات لا يعتمد على اللون وحده.</p>
<div class="card"><div class="row" style="gap:24px">
<div class="wall" style="background:#0D3B30"><img src="{L}/horizontal/wird-horizontal-white.png" width="420"></div>
<div class="wall" style="background:#FFFFFF;outline:1px solid #E4DCCB"><img src="{L}/horizontal/wird-horizontal-black.png" width="420"></div>
<div class="wall gs" style="background:#F4EEE2"><img src="{L}/horizontal/wird-horizontal-color.png" width="420"></div></div>
<div class="row" style="margin-top:22px;gap:24px">
<div class="wall" style="background:#111"><img src="{L}/symbol/wird-symbol-white.png" width="200"></div>
<div class="wall" style="background:#fff;outline:1px solid #E4DCCB"><img src="{L}/symbol/wird-symbol-black.png" width="200"></div>
<div class="wall gs" style="background:#F4EEE2"><img src="{L}/symbol/wird-symbol-color.png" width="200"></div>
<div class="wall gs" style="background:#0D3B30"><img src="{L}/symbol/wird-symbol-reverse.png" width="200"></div>
<div><img class="sq gs" src="{R}/icon/ios/AppIcon.appiconset/AppIcon-1024.png" width="150"><div class="cap">icon · grayscale</div></div>
</div></div></div></body></html>"""
    return html, 1600, 760


def contrast_sheet():
    P = PALETTE
    pairs = [("ink", "ivory", "نص أساسي"), ("ink", "paper", "نص أساسي على البطاقات"), ("muted", "paper", "نص ثانوي"),
             ("emerald", "ivory", "روابط و«القرآن الكريم»"), ("ivory", "mushaf-green", "نص على الأخضر"),
             ("sage", "mushaf-green", "نص ثانوي على الأخضر"), ("matte-gold", "mushaf-green", "زخرفة/عناصر رسومية على الأخضر"),
             ("ink-gold", "ivory", "الكسرة والصفحات على الفاتح (عنصر رسومي)"), ("matte-gold", "ivory", "ممنوع على الفاتح"),
             ("ivory-dim", "night", "نص أساسي — الوضع الليلي"), ("emerald-light", "night", "روابط — الوضع الليلي"),
             ("gold-light", "night", "زخرفة — الوضع الليلي")]
    rows, data = "", []
    for a, b, use in pairs:
        r = ratio(P[a], P[b])
        verdict = "AAA" if r >= 7 else "AA" if r >= 4.5 else "AA كبير / رسومي" if r >= 3 else "غير صالح للنص"
        cls = "ok" if r >= 4.5 else "warn"
        data.append({"fg": a, "bg": b, "ratio": round(r, 2), "use": use, "verdict": verdict})
        rows += (f'<tr><td><span class="sw" style="background:{P[a]}"></span>{a}</td><td><span class="sw" style="background:{P[b]}"></span>{b}</td>'
                 f'<td style="font-family:L">{r:.2f}:1</td><td class="{cls}">{verdict}</td><td>{use}</td>'
                 f'<td><span style="background:{P[b]};color:{P[a]};padding:4px 10px;border-radius:6px">وِرد يومي</span></td></tr>')
    json.dump(data, open(os.path.join(OUT, "contrast.json"), "w"), ensure_ascii=False, indent=2)
    html = HEAD + f"""<h1>تباين الألوان (WCAG 2.2)</h1><p class="sub">كل نصوص الواجهة ≥ 4.5:1 (AA). الذهبي المطفي للزخرفة على الأخضر فقط؛ على الخلفيات الفاتحة يُستخدم «الذهبي الحبري» ink-gold.</p>
<div class="card"><table><tr><th>اللون</th><th>الخلفية</th><th>النسبة</th><th>النتيجة</th><th>الاستخدام</th><th>عيّنة</th></tr>{rows}</table></div></div></body></html>"""
    return html, 1600, 900


def similarity_sheet():
    refs = sorted(f for f in os.listdir(REFS) if f.startswith("icon_")) if REFS and os.path.isdir(REFS) else []
    names = {"icon_6780053887.png": "Wird Quran", "icon_6748927739.png": "وِرد المسلم", "icon_6762064091.png": "Wirdi",
             "icon_6770201264.png": "Wird — Daily Quran Ayah", "icon_6749483583.png": "Wird: Dhikr Tracker",
             "icon_706037876.png": "Ayah آية"}
    cells = "".join(f'<div><img src="file://{REFS}/{f}" style="height:120px;width:auto;border-radius:10px"><div class="cap">{names.get(f, f)}</div></div>' for f in refs)
    sym = f"{R}/logo/symbol/wird-symbol-color.png"
    html = HEAD + f"""<h1>الرمز وحده: التعرّف والتشابه</h1><p class="sub">الرمز بلا اسم بمقاسات متدرجة، ثم مقارنته بأيقونات تطبيقات قائمة تحمل اسم «وِرد/Wird» وتطبيق «آية» (لقطات من App Store للمقارنة فقط).</p>
<div class="card"><p class="lab">الرمز دون الاسم</p><div class="row">
<img src="{sym}" width="360"><img src="{sym}" width="160"><img src="{sym}" width="80"><img src="{sym}" width="40"><img src="{sym}" width="24">
<img class="sq" src="{R}/icon/ios/AppIcon-AllSizes.appiconset/AppIcon-29x29@1x.png" width="29"></div></div>
<div class="card"><p class="lab">تطبيقات قائمة للمقارنة</p><div class="row">{cells}</div>
<p style="font-size:15.5px;line-height:1.8;margin-top:18px">النتيجة: أقرب أيقونة فكريًا هي <b>Wirdi</b> (مصحف مفتوح على رحل مع هلال ونجوم، بأسلوب تصويري ثلاثي الأبعاد على أزرق). رمز «وِرد» يختلف عنها في الأسلوب (هندسي مسطّح بخطوط مستقيمة وزاوية 35°)، وفي البناء (لوحان متضافران بفجوة تحمل صفحتين منفصلتين)، وفي اللون (أخضر المصحف + ذهبي مطفي)، وبلا هلال أو نجوم. لا يشبه شريط <b>Wird Quran</b> ولا كتاب <b>آية</b>. يبقى «المصحف على الرحل» موضوعًا شائعًا؛ لذا فالتميّز هنا في المعالجة الهندسية لا في الموضوع.</p></div></div></body></html>"""
    return html, 1600, 1060


if __name__ == "__main__":
    jobs = []
    for name, fn in (("01-icon-sizes", sizes_sheet), ("02-masks-adaptive", masks_sheet), ("03-mono-grayscale", mono_sheet),
                     ("04-contrast", contrast_sheet), ("05-symbol-similarity", similarity_sheet)):
        html, w, h = fn()
        p = os.path.join(OUT, f".{name}.html")
        open(p, "w").write(html)
        jobs.append({"in": p, "out": os.path.join(OUT, f"{name}.png"), "w": w, "h": h, "scale": 1})
    jf = os.path.join(OUT, ".jobs.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    for j in jobs:
        os.remove(j["in"])
    os.remove(jf)
    print("ok")
