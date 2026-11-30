"""Applied mockups for «صرفي» → sarfi-brand/mockups/*.png (+ mockups/files/ ready-to-use social assets).
All amounts and names are examples and are labelled «مثال».

python3 tools-sarfi/mockups.py   (after build.py, icons_ui.py, currency.py)
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from brand import ROOT, FONTS, BRAND, icon_svg, lockup  # noqa: E402
from currency import riyal_svg  # noqa: E402
from tokens import CHART  # noqa: E402

OUT = os.path.join(ROOT, "mockups")
SRC = os.path.join(OUT, "source")
FILES = os.path.join(OUT, "files")
for d in (OUT, SRC, FILES):
    os.makedirs(d, exist_ok=True)
JOBS = []
R = riyal_svg(title=False)


def fill(svg):
    """Make an SVG fill its container."""
    head, rest = svg.split(">", 1)
    import re
    head = re.sub(r'\s(width|height)="[^"]*"', "", head)
    return head + ' style="width:100%;height:100%;display:block">' + rest


ICON = fill(icon_svg(1024)[0])
SYM_C = fill(lockup("symbol", "color")[0])
SYM_R = fill(lockup("symbol", "reverse")[0])
H_C = lockup("horizontal", "color")[0]
H_R = lockup("horizontal", "reverse")[0]
V_R = lockup("vertical", "reverse")[0]
WM_R = lockup("wordmark", "reverse")[0]


def icon_ui(key):
    d = os.path.join(ROOT, "icons-ui")
    for f in sorted(os.listdir(d)):
        if f.endswith(f"-{key}.svg"):
            return open(os.path.join(d, f), encoding="utf-8").read()
    raise KeyError(key)


CSS = f"""
@font-face{{font-family:Kufi;src:url('file://{FONTS}/NotoKufiArabic.ttf');font-weight:100 900}}
@font-face{{font-family:Inter;src:url('file://{FONTS}/Inter.ttf');font-weight:100 900}}
*{{margin:0;box-sizing:border-box}}
body{{font-family:Kufi;color:#0C0F16;overflow:hidden}}
.amt{{display:inline-flex;align-items:baseline;direction:ltr;font-family:Inter;font-feature-settings:'tnum';unicode-bidi:isolate;white-space:nowrap}}
.amt svg{{height:.72em;width:auto;margin-right:.22em;fill:currentColor}} .amt .sg{{margin-right:.06em}}
.phone{{width:390px;height:844px;border-radius:56px;background:#000;padding:12px;box-shadow:0 40px 90px rgba(12,15,22,.35),0 0 0 1.5px #2A3142;position:relative;flex:none}}
.scr{{width:100%;height:100%;border-radius:46px;overflow:hidden;position:relative}}
.island{{position:absolute;top:11px;left:50%;transform:translateX(-50%);width:120px;height:34px;border-radius:20px;background:#000;z-index:9}}
.sb{{position:absolute;top:0;left:0;right:0;height:54px;display:flex;justify-content:space-between;align-items:center;padding:0 34px;font:600 15px Inter;direction:ltr;z-index:8}}
.cap{{position:absolute;font:500 13px Kufi;color:#646A7B}}
.board{{width:1600px;height:1000px;display:flex;align-items:center;justify-content:center;gap:70px;position:relative}}
.tag{{position:absolute;top:34px;right:44px;font:600 14px Kufi;color:#646A7B}} .tag b{{color:#0C0F16}}
.mithal{{position:absolute;bottom:30px;left:44px;font:500 13px Kufi;color:#8E94A4}}
"""


def amt(v, sign="auto", dec=2, cls="", style="", frac=None):
    """frac: e.g. ".50" drawn smaller and lighter after the whole number (hero balance)."""
    s = "−" if v < 0 else ("+" if sign == "always" and v > 0 else "")
    n = f"{abs(v):,.{dec}f}"
    fr = f'<span style="font-size:.55em;opacity:.55">{frac}</span>' if frac else ""
    return f'<span class="amt {cls}" style="{style}"><span class="sg">{s}</span>{R}<span>{n}</span>{fr}</span>'


def statusbar(dark):
    c = "#F3F1EC" if dark else "#0C0F16"
    return f'<div class="sb" style="color:{c}"><span>9:41</span><span style="font:600 13px Inter;letter-spacing:1px">5G ▮▮▮▯</span></div><div class="island"></div>'


def page(name, body, w=1600, h=1000, bg="#EDEAE4"):
    p = os.path.join(SRC, name + ".html")
    with open(p, "w", encoding="utf-8") as f:
        f.write(f'<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{CSS}</style></head><body style="width:{w}px;height:{h}px;background:{bg}">{body}</body></html>')
    JOBS.append({"in": p, "out": os.path.join(OUT, name + ".png") if not name.startswith("file-") else os.path.join(FILES, name[5:] + ".png"),
                 "w": w, "h": h, "scale": 2 if not name.startswith("file-") else 1})


WALL = ("radial-gradient(90% 60% at 80% 10%, rgba(239,170,63,.55), transparent 60%),"
        "radial-gradient(80% 60% at 10% 85%, rgba(42,163,194,.55), transparent 60%),"
        "linear-gradient(180deg,#1B2130,#0C0F16)")


# ------------------------------------------------------------------ 01 home screen
def m01():
    others = ["#E8E1D8", "#BFD6E8", "#F3C9C1", "#CFE3C8", "#E6D7F0", "#F5E3B3", "#D7DADF", "#C9E5E3", "#F0D2DE", "#DADCF2", "#EEDBC9", "#D9E6EF",
              "#F2DCCB", "#DDE7D6", "#E9E0F3"]
    names = ["الصور", "الطقس", "الخرائط", "التقويم", "الملاحظات", "الساعة", "الإعدادات", "الكاميرا", "الرسائل", "صرفي", "الموسيقى", "الصحة", "البريد", "الكتب", "المنبّه", "الملفات"]
    cells = []
    for i, n in enumerate(names):
        ic = ICON if n == "صرفي" else ""
        st = "" if n == "صرفي" else f"background:{others[i % len(others)]};opacity:.9"
        cells.append(f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div style="width:64px;height:64px;border-radius:22.37%;overflow:hidden;{st};{"box-shadow:0 6px 18px rgba(0,0,0,.35)" if ic else ""}">{ic}</div>'
                     f'<span style="font:500 12px Kufi;color:#fff;text-shadow:0 1px 3px #0008">{n}</span></div>')
    phone = (f'<div class="phone"><div class="scr" style="background:{WALL}">{statusbar(True)}'
             f'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:26px 8px;padding:84px 22px 0">{"".join(cells)}</div>'
             f'<div style="position:absolute;bottom:18px;left:14px;right:14px;height:92px;border-radius:34px;background:rgba(255,255,255,.18);backdrop-filter:blur(10px);display:flex;justify-content:space-around;align-items:center">'
             + "".join(f'<div style="width:62px;height:62px;border-radius:22.37%;background:{c};opacity:.9"></div>' for c in others[:4]) + '</div></div></div>')
    big = f'<div style="display:flex;flex-direction:column;gap:26px;align-items:flex-start"><div style="width:300px;height:300px;border-radius:22.37%;overflow:hidden;box-shadow:0 30px 70px rgba(12,15,22,.35)">{ICON}</div>' \
          f'<div style="font:700 30px Kufi">أيقونة التطبيق</div><div style="font:400 17px/1.9 Kufi;color:#4A5061;max-width:420px">بلاطتان من زجاج: الذهبي لما يدخل، والفيروزي لما يخرج. والتقاطع المضيء هو ما تتحكم فيه. ' \
          f'تُعرف بين التطبيقات من لونيها قبل شكلها.</div></div>'
    page("01-home-screen-icon", f'<div class="board"><span class="tag"><b>نموذج ١</b> · الأيقونة على شاشة الجوال</span>{phone}{big}</div>')


# ------------------------------------------------------------------ 02 splash
def m02():
    phone = (f'<div class="phone"><div class="scr" style="background:linear-gradient(180deg,#1B2130,#0C0F16);display:flex;flex-direction:column;align-items:center;justify-content:center">'
             f'{statusbar(True)}<div style="width:120px;height:120px">{SYM_R}</div>'
             f'<div style="position:absolute;bottom:64px;height:40px">{fill(WM_R)}</div></div></div>')
    phone_l = (f'<div class="phone"><div class="scr" style="background:#F7F5F0;display:flex;flex-direction:column;align-items:center;justify-content:center">'
               f'{statusbar(False)}<div style="width:120px;height:120px">{SYM_C}</div>'
               f'<div style="position:absolute;bottom:64px;height:40px">{fill(lockup("wordmark", "color")[0])}</div></div></div>')
    note = ('<div style="max-width:380px"><div style="font:700 30px Kufi;margin-bottom:14px">شاشة البداية</div>'
            '<div style="font:400 17px/1.9 Kufi;color:#4A5061">الرمز وحده في المنتصف بعرض 120pt، والكلمة أسفل الشاشة. الخلفية الداكنة هي الأساس، والفاتحة للنظام الفاتح. '
            'حركة الدخول المقترحة: البلاطة الذهبية أولاً، ثم الفيروزية، ثم يضيء التقاطع، خلال 600ms.</div></div>')
    page("02-splash-screen", f'<div class="board"><span class="tag"><b>نموذج ٢</b> · شاشة البداية</span>{phone}{phone_l}{note}</div>')


# ------------------------------------------------------------------ 03 app home
CATS = [("housing", "سكن", 3200), ("food", "طعام وبقالة", 1180), ("transport", "مواصلات", 640), ("bills", "فواتير", 420),
        ("shopping", "تسوق", 310), ("health", "صحة", 120), ("entertainment", "ترفيه", 90)]


def donut(vals, colors, size=150, w=20, gap=2.2, bg="#fff"):
    import math
    tot = sum(vals)
    r = size / 2 - w / 2
    c = 2 * math.pi * r
    out, off = [], 0.0
    for v, col in zip(vals, colors):
        L = c * v / tot
        out.append(f'<circle cx="{size/2}" cy="{size/2}" r="{r}" fill="none" stroke="{col}" stroke-width="{w}" '
                   f'stroke-dasharray="{max(L-gap,0.1):.2f} {c:.2f}" stroke-dashoffset="{-off:.2f}" transform="rotate(-90 {size/2} {size/2})"/>')
        off += L
    return f'<svg viewBox="0 0 {size} {size}" width="{size}" height="{size}">{"".join(out)}</svg>'


def home_screen(dark=False):
    bg, surf, s2, tx, t2, t3 = (("#0C0F16", "#161B26", "#1F2533", "#F3F1EC", "#B9BECB", "#8E94A4") if dark else
                                ("#F7F5F0", "#FFFFFF", "#EFECE6", "#0C0F16", "#4A5061", "#646A7B"))
    idx = 3 if dark else 2
    ccol = [c[idx] for c in CHART]
    spent = sum(v for _, _, v in CATS)
    budget = 8000
    pct = spent / budget
    legend = "".join(
        f'<div style="display:flex;align-items:center;gap:8px;font:500 12px Kufi;color:{t2}"><i style="width:10px;height:10px;border-radius:3px;background:{ccol[i]}"></i>'
        f'<span style="flex:1">{n}</span>{amt(v, dec=0, style=f"font:600 12px Inter;color:{tx}")}</div>' for i, (k, n, v) in enumerate(CATS[:4]))
    legend += f'<div style="font:500 11px Kufi;color:{t3}">+ 3 فئات أخرى</div>'
    txs = [("food", "مثال · أسواق الحي", "اليوم 8:20م", -86.0, 1), ("dining", "مثال · قهوة الصباح", "اليوم 7:45ص", -18.0, 1),
           ("savings", "مثال · راتب نوفمبر", "أمس", 12500.0, None), ("transport", "مثال · وقود", "أمس", -120.0, 2)]
    rows = ""
    for k, n, d, v, ci in txs:
        col = ccol[ci] if ci is not None else ("#4ED3A3" if dark else "#0B7653")
        ico = icon_ui(k).replace('class="accent"', f'class="accent" style="fill:{col}"').replace('width="24" height="24"', 'width="22" height="22"')
        inc = v > 0
        vc = ("#4ED3A3" if dark else "#0B7653") if inc else tx
        rows += (f'<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid {s2}">'
                 f'<div style="width:42px;height:42px;border-radius:13px;background:{s2};display:flex;align-items:center;justify-content:center;color:{tx}">{ico}</div>'
                 f'<div style="flex:1"><div style="font:600 14px Kufi;color:{tx}">{n}</div><div style="font:400 11.5px Kufi;color:{t3}">{d}</div></div>'
                 f'{amt(v, sign="always", style=f"font:600 14.5px Inter;color:{vc}")}</div>')
    hero_grad = "linear-gradient(160deg,#1F2638 0%,#0C0F16 100%)"
    return f"""<div class="phone"><div class="scr" style="background:{bg}">{statusbar(True)}
<div style="background:{hero_grad};padding:62px 22px 24px;color:#F3F1EC;position:relative;overflow:hidden">
 <div style="position:absolute;width:220px;height:220px;border-radius:55px;background:linear-gradient(135deg,#FFD98F,#E59A2F);opacity:.10;top:-120px;left:-90px"></div>
 <div style="position:absolute;width:160px;height:160px;border-radius:40px;background:linear-gradient(135deg,#6FDCE3,#1C86A8);opacity:.10;top:30px;left:-150px"></div>
 <div style="display:flex;justify-content:space-between;align-items:center;position:relative"><div style="display:flex;align-items:center;gap:8px"><div style="width:26px;height:26px">{SYM_R}</div><span style="font:600 14px Kufi">مساء الخير، مثال</span></div>
  <span style="font:500 12px Kufi;opacity:.7">نوفمبر</span></div>
 <div style="font:500 12px Kufi;opacity:.7;margin-top:20px;position:relative">الرصيد المتاح · مثال</div>
 <div style="font:700 40px Inter;position:relative;text-align:left">{amt(24860, dec=0, frac=".50")}</div>
 <div style="margin-top:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:12px 14px;position:relative">
  <div style="display:flex;justify-content:space-between;font:600 12.5px Kufi"><span>صرف الشهر مقابل الميزانية</span><span style="font:600 12.5px Inter;direction:ltr">{spent:,} / {budget:,}</span></div>
  <div style="height:10px;border-radius:5px;background:rgba(255,255,255,.12);margin:10px 0 7px;overflow:hidden;display:flex"><i style="width:{pct*100:.0f}%;background:linear-gradient(90deg,#FFD98F,#EFAA3F);border-radius:5px"></i></div>
  <div style="font:500 11.5px Kufi;opacity:.75">بقي {budget-spent:,} لنهاية الشهر · 9 أيام · تقريباً {(budget-spent)//9:,} في اليوم</div></div>
</div>
<div style="padding:16px 18px 0">
 <div style="background:{surf};border-radius:20px;padding:14px 16px;display:flex;gap:16px;align-items:center">
  <div style="position:relative;width:118px;height:118px">{donut([v for *_, v in CATS], ccol, 118, 15, 2.6)}
   <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><span style="font:500 10.5px Kufi;color:{t3}">صُرف</span>{amt(spent, dec=0, style=f"font:700 15px Inter;color:{tx}")}</div></div>
  <div style="flex:1;display:flex;flex-direction:column;gap:7px">{legend}</div></div>
 <div style="display:flex;justify-content:space-between;align-items:center;margin:16px 2px 2px"><span style="font:700 15px Kufi;color:{tx}">آخر العمليات</span><span style="font:600 12px Kufi;color:{'#6FDCE3' if dark else '#0A6580'}">عرض الكل</span></div>
 {rows}
</div></div></div>"""


def m03():
    note = ('<div style="max-width:330px"><div style="font:700 30px Kufi;margin-bottom:14px">الشاشة الرئيسية</div>'
            '<div style="font:400 15.5px/1.95 Kufi;color:#4A5061">الرصيد أولاً بأرقام مجدولة، والهللات أخفّ. ثم الصرف مقابل الميزانية بلغة يومية: «تقريباً 226 في اليوم». '
            'ثم رسم الفئات بألوان مُتحقَّق منها لعمى الألوان، وكل لون معه اسمه ومبلغه. وأخيراً آخر العمليات بإشارة + / − وأيقونة الفئة. '
            'وبلاطتا الهوية تظهران خافتتين في رأس الشاشة.</div></div>')
    page("03-app-home", f'<div class="board" style="gap:50px"><span class="tag"><b>نموذج ٣</b> · الشاشة الرئيسية (فاتح وداكن)</span>{home_screen(False)}{home_screen(True)}{note}'
                        f'<span class="mithal">كل الأسماء والمبالغ أمثلة.</span></div>')


# ------------------------------------------------------------------ 04 savings goal
def m04():
    import math
    saved, target = 6750, 9000
    pct = saved / target
    r, w = 92, 16
    c = 2 * math.pi * r
    ring = (f'<svg viewBox="0 0 220 220" width="220" height="220"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD98F"/><stop offset="1" stop-color="#E59A2F"/></linearGradient></defs>'
            f'<circle cx="110" cy="110" r="{r}" fill="none" stroke="#EFECE6" stroke-width="{w}"/>'
            f'<circle cx="110" cy="110" r="{r}" fill="none" stroke="url(#gg)" stroke-width="{w}" stroke-linecap="round" stroke-dasharray="{c*pct:.1f} {c:.1f}" transform="rotate(-90 110 110) scale(-1 1) translate(-220 0)"/></svg>')
    months = "".join(f'<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px"><div style="width:100%;height:{h}px;border-radius:6px 6px 3px 3px;background:{"linear-gradient(180deg,#FFD98F,#E59A2F)" if i < 5 else "#EFECE6"}"></div>'
                     f'<span style="font:500 10.5px Kufi;color:#646A7B">{m}</span></div>'
                     for i, (m, h) in enumerate(zip(["يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر"], [52, 60, 44, 70, 64, 30])))
    travel = icon_ui("travel").replace('class="accent"', 'class="accent" style="fill:#EFAA3F"').replace('width="24" height="24"', 'width="26" height="26"')
    phone = f"""<div class="phone"><div class="scr" style="background:#F7F5F0">{statusbar(False)}
<div style="padding:62px 22px 0"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font:600 14px Kufi;color:#646A7B">→ الأهداف</span><span style="font:600 12px Kufi;color:#0A6580">تعديل</span></div>
<div style="display:flex;align-items:center;gap:10px;margin-top:16px"><div style="width:46px;height:46px;border-radius:14px;background:#FCEFD9;display:flex;align-items:center;justify-content:center">{travel}</div>
<div><div style="font:700 21px Kufi">مثال · سفر الصيف</div><div style="font:500 12px Kufi;color:#646A7B">موعده يونيو 2027</div></div></div>
<div style="position:relative;width:220px;height:220px;margin:22px auto 6px">{ring}<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
<span style="font:500 12px Kufi;color:#646A7B">جمعت</span>{amt(saved, dec=0, style="font:700 32px Inter")}<span style="font:500 12px Kufi;color:#646A7B;display:flex;gap:4px">من {amt(target, dec=0, style="font:600 12px Inter")}</span></div></div>
<div style="text-align:center;font:700 15px Kufi;color:#8A5300;margin-bottom:14px">75% — باقي لك ربع الطريق</div>
<div style="background:#fff;border-radius:20px;padding:16px"><div style="display:flex;justify-content:space-between;font:600 13px Kufi;margin-bottom:12px"><span>ادخارك الشهري</span><span style="color:#646A7B">آخر 6 أشهر</span></div>
<div style="display:flex;gap:8px;align-items:flex-end;height:96px">{months}</div></div>
<div style="background:#E3F4EC;color:#0B7653;border-radius:16px;padding:12px 14px;margin-top:12px;font:500 12.5px/1.8 Kufi">لو ادّخرت {amt(375, dec=0, style="font:600 12.5px Inter")} شهرياً تصل قبل موعدك بشهر.</div>
<div style="margin-top:14px;height:52px;border-radius:16px;background:#0C0F16;color:#FFF8EC;display:flex;align-items:center;justify-content:center;font:600 15px Kufi">أضف للهدف</div>
</div></div></div>"""
    done = f"""<div class="phone"><div class="scr" style="background:linear-gradient(180deg,#1B2130,#0C0F16);color:#F3F1EC;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px">{statusbar(True)}
<div style="width:140px;height:140px;margin-bottom:26px">{SYM_R}</div>
<div style="font:700 26px Kufi;margin-bottom:10px">وصلت! 🎉</div><div style="font:400 15px/1.9 Kufi;color:#B9BECB">جمعت {amt(9000, dec=0, style="font:600 15px Inter;color:#FFC864")} لسفر الصيف، قبل موعدك بشهر. تعبك يستاهل.</div>
<div style="margin-top:28px;height:50px;width:100%;border-radius:16px;background:linear-gradient(135deg,#FFD98F,#E59A2F);color:#0C0F16;display:flex;align-items:center;justify-content:center;font:700 15px Kufi">شارك الإنجاز</div>
<div style="margin-top:12px;font:600 13px Kufi;color:#6FDCE3">ابدأ هدفاً جديداً</div><span class="mithal" style="left:0;right:0;bottom:20px">مثال</span></div></div>"""
    page("04-savings-goal", f'<div class="board"><span class="tag"><b>نموذج ٤</b> · هدف الادخار وتهنئة الإنجاز</span>{phone}{done}<span class="mithal">كل الأسماء والمبالغ أمثلة.</span></div>')


# ------------------------------------------------------------------ 05 over-budget notification
def m05():
    small_icon = f'<div style="width:38px;height:38px;border-radius:10px;overflow:hidden;flex:none">{ICON}</div>'
    notif = (f'<div style="margin:0 12px;background:rgba(245,244,240,.78);backdrop-filter:blur(18px);border-radius:24px;padding:14px;display:flex;gap:11px;color:#0C0F16">{small_icon}'
             f'<div style="flex:1"><div style="display:flex;justify-content:space-between"><b style="font:700 14px Kufi">صرفي</b><span style="font:500 12px Kufi;color:#646A7B">الآن</span></div>'
             f'<div style="font:600 14px Kufi;margin-top:2px">مطاعم ومقاهي: تعدّيت الميزانية شوي</div>'
             f'<div style="font:400 13.5px/1.75 Kufi;color:#2A3142">صرفت 112٪ من ميزانية الشهر، والفرق {amt(96, dec=0, style="font:600 13px Inter")}. عادي يصير. نعدّل الميزانية أو نخففها الأسبوع الجاي؟</div></div></div>')
    lock = (f'<div class="phone"><div class="scr" style="background:{WALL};color:#fff">{statusbar(True)}'
            f'<div style="text-align:center;margin-top:84px;font:500 18px Kufi;opacity:.85">الأحد 30 نوفمبر</div>'
            f'<div style="text-align:center;font:300 92px Inter;line-height:1.1">9:41</div><div style="margin-top:250px">{notif}</div></div></div>')
    card = f"""<div class="phone"><div class="scr" style="background:#F7F5F0">{statusbar(False)}<div style="padding:62px 20px 0">
<div style="font:700 21px Kufi;margin-bottom:14px">الميزانيات · نوفمبر</div>
<div style="background:#fff;border-radius:20px;padding:16px;border:1.5px solid #F3C7BF">
 <div style="display:flex;align-items:center;gap:10px"><div style="width:40px;height:40px;border-radius:12px;background:#FBE6E2;display:flex;align-items:center;justify-content:center">{icon_ui("dining").replace('class="accent"','class="accent" style="fill:#B0392B"').replace('width="24" height="24"','width="22" height="22"')}</div>
 <div style="flex:1"><div style="font:600 15px Kufi">مطاعم ومقاهي</div><div style="font:500 12px Kufi;color:#B0392B">! تجاوزت بـ 12٪</div></div>
 <div style="text-align:left">{amt(896, dec=0, style="font:700 16px Inter")}<div style="font:500 11px Kufi;color:#646A7B;display:flex;gap:3px;justify-content:flex-end">من {amt(800, dec=0, style="font:500 11px Inter")}</div></div></div>
 <div style="height:10px;border-radius:5px;background:#EFECE6;margin:12px 0;display:flex;overflow:hidden"><i style="width:89%;background:#EFAA3F"></i><i style="width:11%;background:#B0392B;margin-right:2px"></i></div>
 <div style="font:400 13px/1.85 Kufi;color:#4A5061">ما فيها شي، الشهر فيه مناسبات. اقتراحنا: ننقل {amt(100, dec=0, style="font:600 13px Inter")} من «تسوق» (باقي فيها {amt(390, dec=0, style="font:600 12px Inter")}).</div>
 <div style="display:flex;gap:8px;margin-top:12px"><div style="flex:1;height:42px;border-radius:12px;background:#0C0F16;color:#FFF8EC;display:flex;align-items:center;justify-content:center;font:600 13px Kufi">انقل 100</div>
 <div style="flex:1;height:42px;border-radius:12px;background:#EFECE6;display:flex;align-items:center;justify-content:center;font:600 13px Kufi">لاحقاً</div></div></div>
""" + "".join(
        f'<div style="background:#fff;border-radius:18px;padding:13px 16px;margin-top:10px;display:flex;align-items:center;gap:10px"><div style="width:36px;height:36px;border-radius:11px;background:#EFECE6;display:flex;align-items:center;justify-content:center">'
        f'{icon_ui(k).replace(chr(119)+"idth=\"24\" height=\"24\"", "width=\"20\" height=\"20\"")}</div><div style="flex:1"><div style="font:600 13.5px Kufi">{n}</div>'
        f'<div style="height:6px;border-radius:3px;background:#EFECE6;margin-top:6px;overflow:hidden"><i style="display:block;height:100%;width:{p}%;background:{c}"></i></div></div>'
        f'<span style="font:600 11.5px Kufi;color:{tc}">{lab}</span></div>'
        for k, n, p, c, tc, lab in (("food", "طعام وبقالة", 84, "#965400", "#965400", "◔ قاربت 84٪"), ("transport", "مواصلات", 53, "#0C0F16", "#646A7B", "53٪"),
                                    ("shopping", "تسوق", 44, "#0C0F16", "#646A7B", "44٪"))) + "</div></div></div>"
    note = ('<div style="max-width:330px"><div style="font:700 28px Kufi;margin-bottom:14px">تنبيه تجاوز الميزانية</div>'
            '<div style="font:400 15.5px/1.95 Kufi;color:#4A5061">بلا لوم وبلا أحمر صارخ. التنبيه يصف ما حدث بالأرقام، ويطمئن، ثم يقترح خطوة واحدة. '
            'اللون مرجاني هادئ (#B0392B) مع علامة «!» ونص، فلا يعتمد على اللون وحده. والفئة القريبة من الحد تأخذ لون التحذير مع أيقونة ساعة «◔».</div></div>')
    page("05-over-budget-alert", f'<div class="board" style="gap:50px"><span class="tag"><b>نموذج ٥</b> · إشعار تجاوز الميزانية</span>{lock}{card}{note}<span class="mithal">كل الأسماء والمبالغ أمثلة.</span></div>')


# ------------------------------------------------------------------ 06 social + 07 app card + 08 wallpaper
def social_assets():
    prof = (f'<div style="width:1080px;height:1080px;background:linear-gradient(180deg,#1B2130,#0C0F16);display:flex;align-items:center;justify-content:center">'
            f'<div style="width:560px;height:560px">{SYM_R}</div></div>')
    page("file-profile-1080", prof, 1080, 1080, "#0C0F16")
    cover = (f'<div style="width:1500px;height:500px;background:{WALL};display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:110px;gap:26px;color:#F3F1EC">'
             f'<div style="height:130px">{fill(H_R)}</div><div style="font:600 34px Kufi">مالك… في صورة واحدة.</div></div>')
    page("file-cover-1500x500", cover, 1500, 500, "#0C0F16")
    wall = (f'<div style="width:1290px;height:2796px;background:{WALL};position:relative;overflow:hidden">'
            f'<div style="position:absolute;width:900px;height:900px;border-radius:225px;background:linear-gradient(135deg,#FFD98F,#E59A2F);opacity:.20;top:420px;left:420px"></div>'
            f'<div style="position:absolute;width:684px;height:684px;border-radius:171px;background:linear-gradient(135deg,#6FDCE3,#1C86A8);opacity:.20;top:1160px;left:-60px"></div>'
            f'<div style="position:absolute;bottom:190px;left:0;right:0;display:flex;justify-content:center;opacity:.9"><div style="width:120px;height:120px">{SYM_R}</div></div></div>')
    page("file-wallpaper-phone-1290x2796", wall, 1290, 2796, "#0C0F16")
    wall_d = wall.replace("width:1290px;height:2796px", "width:2560px;height:1440px").replace("top:420px;left:420px", "top:-200px;left:1300px").replace("top:1160px;left:-60px", "top:620px;left:700px")
    page("file-wallpaper-desktop-2560x1440", wall_d, 2560, 1440, "#0C0F16")


def m06():
    prof = f'<div style="width:260px;height:260px;border-radius:50%;overflow:hidden;background:linear-gradient(180deg,#1B2130,#0C0F16);display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 8px #fff,0 20px 50px rgba(0,0,0,.2)"><div style="width:136px;height:136px">{SYM_R}</div></div>'
    cover = (f'<div style="width:1100px;height:367px;border-radius:24px;overflow:hidden;background:{WALL};display:flex;flex-direction:column;align-items:center;padding-top:72px;gap:18px;color:#F3F1EC">'
             f'<div style="height:96px">{fill(H_R)}</div><div style="font:600 25px Kufi">مالك… في صورة واحدة.</div></div>')
    page("06-social-profile", f'<div class="board" style="flex-direction:column;gap:0"><span class="tag"><b>نموذج ٦</b> · صورة الحساب والغلاف</span>{cover}'
                              f'<div style="margin-top:-130px;align-self:flex-start;margin-right:330px;display:flex;align-items:flex-end;gap:26px">{prof}'
                              f'<div style="padding-bottom:30px"><div style="font:700 28px Kufi">صرفي</div><div style="font:500 16px Inter;color:#646A7B;direction:ltr;text-align:right">@sarfi_app · مثال</div>'
                              f'<div style="font:400 16px Kufi;color:#4A5061;margin-top:6px">مستشارك المالي الهادئ. ميزانيتك وصرفك في صورة واحدة.</div></div></div></div>', bg="#F7F5F0")


def m07():
    card = f"""<div style="width:1180px;height:620px;border-radius:40px;overflow:hidden;background:{WALL};display:flex;color:#F3F1EC;box-shadow:0 40px 90px rgba(12,15,22,.3)">
<div style="flex:1;padding:70px 72px;display:flex;flex-direction:column;justify-content:space-between">
 <div style="height:90px;align-self:flex-start">{fill(H_R)}</div>
 <div><div style="font:700 50px/1.45 Kufi">دخلك وصرفك…<br>في صورة واحدة.</div>
 <div style="font:400 19px/1.9 Kufi;color:#B9BECB;margin-top:14px;max-width:470px">سجّل صرفك، ضع ميزانية لكل فئة، وتابع أهدافك. بهدوء، وبلا تعقيد.</div></div>
 <div style="display:flex;gap:12px">{''.join(f'<span style="padding:9px 16px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font:600 14px Kufi">{t}</span>' for t in ("ميزانية لكل فئة", "أهداف ادخار", "بالريال الجديد"))}</div></div>
<div style="width:460px;position:relative"><div style="position:absolute;top:70px;right:40px;transform:scale(.86);transform-origin:top right">{home_screen(True)}</div></div></div>"""
    page("07-app-card", f'<div class="board" style="flex-direction:column"><span class="tag"><b>نموذج ٧</b> · البطاقة التعريفية</span>{card}</div>')


def m08():
    wall_p = os.path.join(FILES, "wallpaper-phone-1290x2796.png")
    wall_d = os.path.join(FILES, "wallpaper-desktop-2560x1440.png")
    body = (f'<div class="board" style="gap:60px"><span class="tag"><b>نموذج ٨</b> · خلفية الجوال وسطح المكتب</span>'
            f'<div class="phone"><div class="scr"><img src="file://{wall_p}" style="width:100%;height:100%;object-fit:cover"></div></div>'
            f'<div style="width:840px;height:472px;border-radius:18px;overflow:hidden;box-shadow:0 30px 70px rgba(0,0,0,.3);border:10px solid #111"><img src="file://{wall_d}" style="width:100%;height:100%"></div></div>')
    page("08-wallpaper", body)


if __name__ == "__main__":
    social_assets()
    m01(); m02(); m03(); m04(); m05(); m06(); m07()
    jf = os.path.join(SRC, "jobs.json")
    json.dump(JOBS, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    JOBS.clear()
    m08()
    json.dump(JOBS, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    os.remove(jf)
    print("mockups done")
