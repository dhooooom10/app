"""Stage 2: brand mockups (brief §12). Every screen uses the app's real copy and tokens; invented values carry «مثال».

    python3 tools-mindreset/mockups.py

Writes mind-reset-brand/mockups/*.png and an overview board. Needs the outputs of brand_final.py, brand_icons.py,
icons_ui.py, categories.py and illustration.py.
"""
import json
import os

from brain6 import SKILL_DARK
from brand_final import COLORWAYS, FONTS, lockup, render, svg_doc, symbol, write

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), "mind-reset-brand")
OUT = os.path.join(ROOT, "mockups")
os.makedirs(OUT, exist_ok=True)
T = json.load(open(os.path.join(ROOT, "tokens", "colors.json")))
D = {k: (v["hex"] if isinstance(v, dict) and "hex" in v else v) for k, v in T["dark"].items()}
L = {k: (v["hex"] if isinstance(v, dict) and "hex" in v else v) for k, v in T["light"].items()}
SK = {k: v["hex"] for k, v in T["dark"]["skill"].items()}
SKB = {k: v["hex"] for k, v in T["dark"]["skillBlock"].items()}
SKS = {k: v["hex"] for k, v in T["dark"]["skillSoft"].items()}
CATS = T["categories"]
ORDER = ["focus", "memory", "logic", "speed", "deep"]


def svgfile(path, cls="", color=None):
    s = open(os.path.join(ROOT, path)).read()
    s = s.replace("<svg ", f'<svg class="{cls}" ' + (f'style="color:{color}" ' if color else ""), 1)
    return s


def icon(name, color="currentColor", size=24):
    return svgfile(f"icons-ui/{name}.svg").replace('width="24" height="24"', f'width="{size}" height="{size}"', 1).replace(
        "<svg ", f'<svg style="color:{color}" ', 1)


def mark(px, colors=SKILL_DARK):
    return f'<svg viewBox="0 0 100 100" width="{px}" height="{px}">{symbol(colors, px <= 40)}</svg>'


CSS = f"""
@font-face{{font-family:P;src:url(file://{FONTS}/IBMPlexSansArabic-400.ttf);font-weight:400}}
@font-face{{font-family:P;src:url(file://{FONTS}/IBMPlexSansArabic-500.ttf);font-weight:500}}
@font-face{{font-family:P;src:url(file://{FONTS}/IBMPlexSansArabic-600.ttf);font-weight:600}}
@font-face{{font-family:P;src:url(file://{FONTS}/IBMPlexSansArabic-700.ttf);font-weight:700}}
*{{box-sizing:border-box}}html,body{{margin:0}}body{{font-family:P;-webkit-font-smoothing:antialiased}}
.dev{{width:430px;height:892px;border-radius:62px;background:#05080F;padding:20px;position:relative;box-shadow:0 30px 60px rgba(0,0,0,.35)}}
.scr{{width:390px;height:852px;border-radius:44px;overflow:hidden;position:relative;background:{D['bg']};color:{D['text']}}}
.sb{{position:relative;z-index:3;height:50px;display:flex;justify-content:space-between;align-items:center;padding:0 30px;font:600 15px P;direction:ltr}}
.island{{z-index:4;position:absolute;top:12px;left:50%;transform:translateX(-50%);width:120px;height:34px;border-radius:20px;background:#000}}
.pad{{padding:0 20px}}.row{{display:flex;align-items:center;gap:10px}}.sp{{justify-content:space-between}}
.card{{background:{D['surface']};border-radius:22px;padding:18px}}
.muted{{color:{D['textMuted']}}}.h1{{font:700 26px/38px P;margin:0}}.h2{{font:600 20px/30px P;margin:0}}.b{{font:400 16px/26px P}}
.lab{{font:500 15px/22px P}}.cap{{font:400 14px/22px P}}.num{{font:700 28px/36px P;direction:ltr;unicode-bidi:isolate}}
.btn{{height:54px;border-radius:16px;display:flex;align-items:center;justify-content:center;font:600 17px P}}
.pri{{background:{D['primary']};color:{D['onPrimary']}}}.sec{{background:{D['surfaceAlt']};color:{D['text']}}}
.ex{{display:inline-block;font:500 11px/18px P;padding:0 8px;border-radius:99px;background:rgba(252,190,84,.16);color:{D['accent']};vertical-align:middle}}
.tab{{position:absolute;bottom:0;left:0;right:0;height:86px;background:{D['surface']};border-top:1px solid {D['border']};display:flex;justify-content:space-around;padding-top:10px}}
.tab div{{display:flex;flex-direction:column;align-items:center;gap:4px;font:500 12px P;color:{D['textMuted']};width:70px}}.tab .on{{color:{D['primary']}}}
.chip{{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:99px;font:500 13px P}}
.ltr{{direction:ltr;unicode-bidi:isolate}}
"""


def page(body, w, h, bg="#0B111C"):
    return (f'<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>{CSS}'
            f'body{{width:{w}px;height:{h}px;background:{bg}}}</style></head><body>{body}</body></html>')


def phone(inner, bg=None, light=False):
    sb_col = L["text"] if light else D["text"]
    return (f'<div class="dev"><div class="scr" style="{f"background:{bg};" if bg else ""}">'
            f'<div class="island"></div><div class="sb" style="color:{sb_col}"><span>9:41</span><span>●●● ▮</span></div>{inner}</div></div>')


def tabs(active):
    items = [("today", "اليوم"), ("games", "الألعاب"), ("progress", "التقدم"), ("wellness", "العافية"), ("profile", "حسابي")]
    return '<div class="tab">' + "".join(
        f'<div class="{"on" if k == active else ""}">{icon(k, D["primary"] if k == active else D["textMuted"], 26)}<span>{t}</span></div>'
        for k, t in items) + "</div>"


def tile(k, w=112):
    s = svgfile(f"categories/{k}-tile.svg")
    return s.replace('width="112" height="124"', f'width="{w}" height="{w * 124 / 112:.0f}"', 1)


# ── Screens ──────────────────────────────────────────────────────────────────
def scr_home():
    cats = "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{tile(k, 60)}'
                   f'<span style="font:500 11.5px P;color:{D["textMuted"]};text-align:center;line-height:15px">{CATS[k]["ar"]}</span></div>' for k in ORDER)
    ring = ("".join(f'<circle cx="32" cy="32" r="26" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="round" '
                    f'pathLength="100" stroke-dasharray="{15 if i < 3 else 15} 100" stroke-dashoffset="{-i * 20}" opacity="{1 if i < 3 else .25}" transform="rotate(-90 32 32)"/>'
                    for i, c in enumerate([SK[k] for k in ORDER])))
    illo = svgfile("illustration/daily-challenge.svg", "il").replace('width="360" height="140"', 'width="350" height="136" preserveAspectRatio="xMidYMid slice"', 1)
    return phone(f"""
<div class="pad" style="padding-top:6px">
 <div class="row sp"><div><div class="muted cap">صباح الخير</div><div class="h1">سارة <span class="ex">مثال</span></div></div>{mark(40)}</div>
 <div class="row" style="gap:8px;margin-top:8px">
  <span class="chip" style="background:{D['accentSoft']};color:{D['accent']}">{icon('streak', D['accent'], 18)} سلسلة 6 أيام</span>
  <span class="chip" style="background:{D['surfaceAlt']};color:{D['text']}">المستوى 4</span><span class="ex">مثال</span></div>
 <div class="card" style="margin-top:12px;padding:0;overflow:hidden">
  <div style="height:104px;overflow:hidden">{illo}</div>
  <div style="padding:12px 18px 16px"><div class="row sp"><span class="lab" style="color:{SK['logic']}">تحدي اليوم</span><span class="cap muted">حوالي 3 دقائق</span></div>
  <div class="h2" style="margin:2px 0 10px">ألغاز منطقية: اربط المعطيات معاً <span class="ex">مثال</span></div>
  <div class="btn pri">ابدأ التحدي</div></div></div>
 <div class="card row sp" style="margin-top:10px;padding:12px 18px"><div><div class="lab">تدريب اليوم</div><div class="cap muted">تبقّى تمرينان · بقيت 4 دقائق تقريباً</div></div>
  <div class="row"><svg width="52" height="52" viewBox="0 0 64 64">{ring}</svg></div></div>
 <div class="lab" style="margin:14px 0 8px">تدرّب حسب المهارة</div>
 <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;align-items:start">{cats}</div>
 <div class="card row" style="margin-top:12px;padding:12px 18px;background:{D['wellnessSoft']}">{icon('wellness', D['wellness'], 28)}<div><div class="lab">دقيقة للتنفّس</div><div class="cap muted">العافية الرقمية، بلا ضغط وقت</div></div></div>
</div>{tabs('today')}""")


def game_head(k, name, round_txt, frac):
    return f"""<div class="pad"><div class="row sp" style="height:44px">
<span style="font:600 22px P;color:{D['textMuted']}">✕</span>
<span class="chip" style="background:{SKS[k]};color:{SK[k]}">{icon(k, SK[k], 18)} {CATS[k]['ar']}</span>
<span class="cap muted">{round_txt}</span></div>
<div style="height:6px;border-radius:3px;background:{D['surfaceAlt']};margin-top:8px"><div style="height:6px;border-radius:3px;width:{frac * 100:.0f}%;background:{SK[k]}"></div></div>
<div class="h2" style="margin-top:18px">{name}</div></div>"""


def scr_focus():
    cols = [("أحمر", "#F75D59"), ("أزرق", "#4C99F8"), ("أخضر", "#4BCB71"), ("أصفر", "#FCBE54")]
    btns = "".join(f'<div class="btn sec" style="gap:10px"><i style="width:18px;height:18px;border-radius:9px;background:{c}"></i>{n}</div>' for n, c in cols)
    return phone(game_head("focus", "تركيز الألوان", "الجولة 4 من 12", 4 / 12) + f"""
<div class="pad"><div class="cap muted">اختر لون الحبر، لا الكلمة.</div>
<div class="card" style="height:280px;margin-top:18px;display:flex;align-items:center;justify-content:center"><span style="font:700 64px P;color:#F75D59">أزرق</span></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px">{btns}</div>
<div class="cap muted" style="margin-top:16px;text-align:center">مثال على جولة من اللعبة</div></div>""")


def scr_memory():
    sym = {0: "logic", 5: "logic", 9: "memory", 14: "memory"}
    cards = ""
    for i in range(16):
        if i in sym:
            k = sym[i]
            cards += f'<div style="aspect-ratio:1;border-radius:16px;background:{SKS[k]};border:2px solid {SK[k]};display:flex;align-items:center;justify-content:center">{icon(k, SK[k], 36)}</div>'
        elif i in (3, 10):
            cards += f'<div style="aspect-ratio:1;border-radius:16px;background:{D["surfaceAlt"]};display:flex;align-items:center;justify-content:center">{icon("speed", SK["speed"], 36)}</div>'
        else:
            cards += f'<div style="aspect-ratio:1;border-radius:16px;background:{D["surface"]};border:1px solid {D["border"]};display:flex;align-items:center;justify-content:center;opacity:.95"><svg width="26" height="26" viewBox="0 0 100 100" opacity=".35">{symbol({k: D["textMuted"] for k in SKILL_DARK}, True)}</svg></div>'
    return phone(game_head("memory", "بطاقات الذاكرة", "4 / 8 أزواج", 0.5) + f"""
<div class="pad"><div class="cap muted">اقلب بطاقتين في كل مرة وابحث عن الأزواج.</div>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:22px">{cards}</div>
<div class="row" style="margin-top:22px;gap:8px;justify-content:center"><span class="chip" style="background:{D['successSoft']};color:{D['success']}">زوج صحيح</span><span class="ex">مثال</span></div></div>""")


def scr_logic():
    opts = "".join(f'<div class="btn sec" style="justify-content:flex-start;padding:0 18px{";border:2px solid " + SK["logic"] if n == "سارة" else ""}">{n}</div>' for n in ["سارة", "علي", "ليلى", "لا يمكن الجزم"])
    return phone(game_head("logic", "ألغاز منطقية", "اللغز 2 من 5", 0.4) + f"""
<div class="pad"><div class="card" style="margin-top:14px"><div class="lab" style="color:{SK['logic']}">المعطيات</div>
<div class="b" style="margin-top:8px">سارة أطول من علي.</div><div class="b">علي أطول من ليلى.</div></div>
<div class="h2" style="margin:22px 0 14px">من الأطول؟</div>
<div style="display:grid;gap:10px">{opts}</div><div class="btn pri" style="margin-top:18px">تأكيد</div></div>""")


def scr_speed():
    return phone(game_head("speed", "قرارات سريعة", "12 / 20", 0.6) + f"""
<div class="pad"><div class="cap muted">صح أم خطأ؟ قرر بسرعة.</div>
<div style="height:8px;border-radius:4px;background:{D['surfaceAlt']};margin-top:18px"><div style="height:8px;border-radius:4px;width:58%;background:{SK['speed']}"></div></div>
<div class="card" style="height:250px;margin-top:18px;display:flex;align-items:center;justify-content:center;text-align:center"><span style="font:700 34px/52px P">الجمل من الحيوانات</span></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:22px">
<div class="btn" style="height:76px;background:{D['successSoft']};color:{D['success']};font-size:20px">صح</div>
<div class="btn" style="height:76px;background:{D['missSoft']};color:{D['miss']};font-size:20px">خطأ</div></div>
<div class="row" style="justify-content:center;gap:8px;margin-top:16px"><span class="cap muted">متوسط الاستجابة</span><span class="lab ltr">0.84 s</span><span class="ex">مثال</span></div></div>""")


def scr_deep():
    return phone(game_head("deep", "الانتباه المستمر", "دقيقتان متبقيتان", 0.35) + f"""
<div class="pad"><div class="card" style="margin-top:12px;background:{SKS['deep']}"><div class="lab">اضغط عند كل رقم ما عدا 3</div></div>
<div style="height:330px;margin-top:18px;border-radius:28px;border:1.5px dashed {D['border']};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px">
<span class="ltr" style="font:700 120px/1 P;color:{SK['deep']}">7</span><span class="cap muted">منطقة الضغط</span></div>
<div class="row" style="justify-content:center;margin-top:18px;gap:18px"><span class="cap muted">بدون مؤقت ظاهر. ابقَ مع التسلسل.</span></div></div>""")


def scr_result():
    badge = f'<div style="width:96px;height:96px;border-radius:30px;background:{D["accentSoft"]};display:flex;align-items:center;justify-content:center">{icon("achievement", D["accent"], 54)}</div>'
    stat = lambda v, l: f'<div class="card" style="flex:1;text-align:center;padding:14px 8px"><div class="num">{v}</div><div class="cap muted">{l}</div></div>'
    return phone(f"""
<div class="pad" style="text-align:center"><div class="h1" style="margin-top:12px">النتيجة</div><div class="b muted">دقة ممتازة.</div>
<div class="row" style="gap:10px;margin-top:18px">{stat('92%', 'الدقة')}{stat('840', 'النقاط')}{stat('1:42', 'الوقت')}</div>
<div class="ex" style="margin-top:8px">مثال</div>
<div class="card" style="margin-top:16px;display:flex;flex-direction:column;align-items:center;gap:10px;border:1px solid {D['accentSoft']}">
<span class="lab" style="color:{D['accent']}">إنجاز جديد</span>{badge}<div class="h2">أسبوع كامل</div><div class="cap muted">سبعة أيام من التدريب، مع يوم راحة.</div>
<span class="chip ltr" style="background:{D['accentSoft']};color:{D['accent']}">+40 XP</span></div>
<div class="b muted" style="margin-top:14px">المرة القادمة: المستوى 5</div>
<div class="btn pri" style="margin-top:14px">التمرين التالي</div><div class="btn" style="color:{D['textMuted']}">العودة لليوم</div></div>""")


def scr_breathe():
    w = D["wellness"]
    rings = "".join(f'<circle cx="150" cy="150" r="{r}" fill="none" stroke="{w}" stroke-width="2" opacity="{o}" stroke-linecap="round" stroke-dasharray="{d}"/>'
                    for r, o, d in ((140, .18, "2 10"), (112, .35, "60 14"), (86, 1, "0"))) + f'<circle cx="150" cy="150" r="78" fill="{D["wellnessSoft"]}"/>'
    return phone(f"""
<div class="pad" style="text-align:center"><div class="row sp" style="height:44px"><span style="font:600 22px P;color:{D['textMuted']}">✕</span><span class="lab" style="color:{w}">دقيقة للتنفّس</span><span style="width:20px"></span></div>
<div class="b muted" style="margin-top:10px">اجلس براحة، واتبع الدائرة في ثلاثة أنفاس بطيئة.</div>
<svg width="300" height="300" viewBox="0 0 300 300" style="margin-top:44px">{rings}<text x="150" y="160" text-anchor="middle" font-family="P" font-weight="600" font-size="30" fill="{D['text']}">شهيق</text></svg>
<div class="lab" style="margin-top:30px">النفَس 2 من 3</div><div class="cap muted">شهيق 4 ثوانٍ، وزفير 6 ثوانٍ.</div>
<div class="btn" style="margin-top:60px;color:{D['textMuted']}">تخطَّ التنفّس</div></div>""", bg=D["wellnessBg"])


def scr_splash():
    inner, w, h = lockup("vertical", COLORWAYS["color-on-dark"])
    doc, _, _ = svg_doc(inner, w, h)
    doc = doc.replace("<svg ", '<svg style="width:210px;height:auto" ', 1)
    return phone(f'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">{doc}</div>')


def home_grid(light):
    names = ["الصور", "الطقس", "الملاحظات", "التقويم", "الساعة", "الخرائط", "الموسيقى", "الإعدادات",
             "البريد", "الكاميرا", "MIND RESET", "الحاسبة", "الرسائل", "المتصفح", "الكتب", "الهاتف"]
    tints = ["#E85D5D", "#4A90E2", "#F5C451", "#FFFFFF", "#1C1C1E", "#5AC777", "#FA5A7D", "#8E8E93",
             "#3D8BF2", "#2C2C2E", None, "#FF9F0A", "#34C759", "#0A84FF", "#FF7A1A", "#30D158"]
    glyph = ['<circle cx="30" cy="30" r="12" fill="#fff" opacity=".9"/>', '<circle cx="24" cy="26" r="9" fill="#FFD84D"/><rect x="18" y="30" width="26" height="12" rx="6" fill="#fff"/>',
             '<rect x="16" y="16" width="28" height="28" rx="4" fill="#fff" opacity=".85"/>', '<text x="30" y="40" text-anchor="middle" font-size="26" font-family="P" font-weight="600" fill="#E85D5D">22</text>',
             '<circle cx="30" cy="30" r="16" fill="none" stroke="#fff" stroke-width="3"/><path d="M30 20V30H38" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
             '<path d="M14 40 L26 18 L34 32 L46 24" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
             '<path d="M24 40V18L42 14V36" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>', '<circle cx="30" cy="30" r="11" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="5 4"/>',
             '<rect x="14" y="19" width="32" height="22" rx="4" fill="#fff"/>', '<circle cx="30" cy="31" r="10" fill="none" stroke="#fff" stroke-width="4"/>',
             None, '<rect x="18" y="14" width="24" height="32" rx="5" fill="#fff" opacity=".9"/>', '<ellipse cx="30" cy="29" rx="16" ry="12" fill="#fff"/>',
             '<circle cx="30" cy="30" r="15" fill="none" stroke="#fff" stroke-width="3"/><path d="M15 30H45M30 15C22 22 22 38 30 45M30 15C38 22 38 38 30 45" stroke="#fff" stroke-width="2" fill="none"/>',
             '<path d="M18 16H38V44H18Z" fill="#fff" opacity=".9"/>', '<path d="M22 16C18 28 30 44 44 40L40 32L34 34C30 30 28 26 28 22L32 18Z" fill="#fff"/>']
    ours = open(os.path.join(ROOT, "icon", "ios", "AppIcon.appiconset", "AppIcon-180.png"), "rb").read()
    import base64
    ours64 = base64.b64encode(ours).decode()
    cells = ""
    lab = L["text"] if light else "#FFFFFF"
    for i, n in enumerate(names):
        if tints[i] is None:
            ic = f'<img src="data:image/png;base64,{ours64}" style="width:62px;height:62px;border-radius:15px;display:block"/>'
        else:
            ic = f'<svg width="62" height="62" viewBox="0 0 60 60" style="border-radius:15px;display:block;background:{tints[i]}">{glyph[i]}</svg>'
        cells += f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{ic}<span style="font:500 11.5px P;color:{lab};white-space:nowrap">{n}</span></div>'
    wall = ("linear-gradient(160deg,#F4EFE4 0%,#E6EEF0 55%,#DCE6E3 100%)" if light
            else "radial-gradient(120% 80% at 70% 10%,#1E2B3E 0%,#0E1624 60%,#090E18 100%)")
    dock = f'<div style="position:absolute;bottom:22px;left:16px;right:16px;height:92px;border-radius:32px;background:{"rgba(255,255,255,.45)" if light else "rgba(255,255,255,.10)"}"></div>'
    return phone(f'<div style="position:absolute;inset:0;background:{wall}"></div><div style="position:relative;display:grid;grid-template-columns:repeat(4,1fr);row-gap:24px;padding:26px 18px">{cells}</div>{dock}', light=light)


def store_page():
    shots = [("دقائق قليلة كل يوم", scr_home()), ("خمس مهارات، خمسة أشكال", scr_focus()), ("ركن هادئ للتنفس", scr_breathe())]
    cards = "".join(f'<div style="width:360px;height:740px;border-radius:30px;background:{SKB[k]};overflow:hidden;position:relative;color:#0E1624">'
                    f'<div style="padding:30px 26px 0;font:700 30px/44px P">{t}</div>'
                    f'<div style="position:absolute;top:150px;left:50%;transform:translateX(-50%) scale(.72);transform-origin:top center">{s}</div></div>'
                    for (t, s), k in zip(shots, ["focus", "memory", "deep"]))
    ic = f'<img src="file://{ROOT}/icon/ios/AppIcon.appiconset/AppIcon-1024.png" style="width:128px;height:128px;border-radius:29px"/>'
    return f"""<div style="padding:44px 56px;color:{L['text']};background:#FFFFFF;height:100%">
<div class="row" style="gap:22px">{ic}<div><div style="font:700 30px P">MIND RESET – أعد تشغيل عقلك</div>
<div style="font:400 18px P;color:{L['textMuted']}">تمارين يومية للتركيز والذاكرة</div>
<div class="row" style="gap:10px;margin-top:12px"><span class="btn" style="height:40px;padding:0 26px;border-radius:99px;background:{L['primary']};color:#fff;font-size:16px">احصل عليه</span>
<span style="font:400 14px P;color:{L['textMuted']}">الصحة واللياقة · مثال</span></div></div></div>
<div class="row" style="gap:22px;margin-top:36px;align-items:flex-start">{cards}</div>
<div style="margin-top:28px;font:400 17px/30px P;max-width:1100px">دقائق قليلة يومياً من تمارين التركيز والذاكرة والمنطق وسرعة المعالجة. هدف يومي واضح، ويوم راحة لا يقطع سلسلتك، وقسم هادئ للتنفس. يعمل دون اتصال.</div></div>"""


def social_avatar():
    return (f'<div style="width:1080px;height:1080px;background:{D["surface"]};display:flex;align-items:center;justify-content:center">'
            f'{mark(620)}</div>')


def social_post():
    inner, w, h = lockup("horizontal", COLORWAYS["color-on-dark"])
    doc, _, _ = svg_doc(inner, w, h)
    doc = doc.replace("<svg ", '<svg style="width:560px;height:auto" ', 1)
    chips = "".join(f'<span class="chip" style="height:44px;font-size:20px;padding:0 18px;background:{SKS[k]};color:{SK[k]}">{icon(k, SK[k], 24)} {CATS[k]["ar"]}</span>' for k in ORDER)
    return f"""<div style="width:1080px;height:1350px;background:{D['bg']};color:{D['text']};padding:90px 80px;position:relative;overflow:hidden">
{doc}
<div style="font:700 64px/96px P;margin-top:110px">خمس دقائق يومياً<br>لتركيزك وذاكرتك.</div>
<div style="font:400 28px/46px P;color:{D['textMuted']};margin-top:24px;max-width:860px">ألعاب قصيرة كل يوم للتركيز والذاكرة والمنطق وسرعة المعالجة، وركن هادئ للتنفس. بلا تمرير لا ينتهي.</div>
<div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:56px">{chips}</div>
<div style="position:absolute;bottom:80px;right:80px;font:500 22px P;color:{D['textMuted']}">قريباً على App Store وGoogle Play · مثال</div>
<div style="position:absolute;bottom:-160px;left:-160px;opacity:.10">{mark(620)}</div></div>"""


if __name__ == "__main__":
    PH = (470, 940)
    screens = {"home": scr_home(), "game-focus": scr_focus(), "game-memory": scr_memory(), "game-logic": scr_logic(),
               "game-speed": scr_speed(), "game-deep": scr_deep(), "result-achievement": scr_result(),
               "breathing": scr_breathe(), "splash": scr_splash(), "home-screen-dark": home_grid(False),
               "home-screen-light": home_grid(True)}
    jobs = []
    for n, s in screens.items():
        body = f'<div style="padding:24px 20px">{s}</div>'
        jobs.append({"in": write(f"m-{n}.html", page(body, *PH, bg="transparent")), "out": os.path.join(OUT, f"{n}.png"),
                     "w": PH[0], "h": PH[1], "scale": 2, "transparent": True})
    jobs.append({"in": write("m-store.html", page(store_page(), 1240, 1180, bg="#FFFFFF")), "out": os.path.join(OUT, "store-page.png"),
                 "w": 1240, "h": 1180, "scale": 1})
    jobs.append({"in": write("m-avatar.html", page(social_avatar(), 1080, 1080)), "out": os.path.join(OUT, "social-avatar.png"),
                 "w": 1080, "h": 1080, "scale": 1})
    jobs.append({"in": write("m-post.html", page(social_post(), 1080, 1350)), "out": os.path.join(OUT, "social-post.png"),
                 "w": 1080, "h": 1350, "scale": 1})
    # overview board: all phone screens in two rows
    order = ["splash", "home", "game-focus", "game-memory", "game-logic", "game-speed", "game-deep", "result-achievement", "breathing", "home-screen-dark", "home-screen-light"]
    cells = "".join(f'<div style="transform:scale(.62);transform-origin:top right;width:{430 * .62:.0f}px;height:{892 * .62:.0f}px">{screens[n]}</div>' for n in order)
    board = page(f'<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:30px 26px;padding:40px">{cells}</div>', 1900, 1300, bg="#0B111C")
    jobs.append({"in": write("m-board.html", board), "out": os.path.join(OUT, "overview.png"), "w": 1900, "h": 1300, "scale": 1})
    render(jobs)
    print(len(jobs), "mockups")
