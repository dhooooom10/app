"""Brand application mockups for «وِرد» (rendered with Playwright at 2x).

python3 tools/mockups.py
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "wird-brand"))
sys.path.insert(0, HERE)
from brand import PALETTE as P  # noqa: E402

OUT = os.path.join(ROOT, "mockups")
FONTS = os.path.join(ROOT, "tokens", "fonts")
L = "file://" + os.path.join(ROOT, "logo")
I = "file://" + os.path.join(ROOT, "icon")

# Quran text: Tanzil Project, Uthmani v1.1 — read verbatim, never edited
AYAT = [ln.split("|", 2)[2] for ln in open(os.path.join(OUT, "source", "tanzil-al-fatiha.txt"), encoding="utf-8")
        if ln.startswith("1|")]
AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"


def ar(n):
    return "".join(AR_DIGITS[int(c)] for c in str(n))


# tone-on-tone lattice from the rehal's 35° boards
def lattice(color, opacity=0.06, cell=64, sw=1.2):
    import math
    from urllib.parse import quote
    h = cell * math.tan(math.radians(35))
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{cell}" height="{h:.2f}">'
           f'<path d="M0 {h:.2f} L{cell} 0 M0 0 L{cell} {h:.2f}" stroke="{color}" stroke-opacity="{opacity}" '
           f'stroke-width="{sw}" fill="none"/></svg>')
    return "url('data:image/svg+xml," + quote(svg, safe="") + "')"


CSS = f"""
@font-face{{font-family:P;font-weight:400;src:url(file://{FONTS}/IBMPlexSansArabic-400.ttf)}}
@font-face{{font-family:P;font-weight:500;src:url(file://{FONTS}/IBMPlexSansArabic-500.ttf)}}
@font-face{{font-family:P;font-weight:600;src:url(file://{FONTS}/IBMPlexSansArabic-600.ttf)}}
@font-face{{font-family:L;font-weight:500;src:url(file://{FONTS}/IBMPlexSans-500.ttf)}}
@font-face{{font-family:Q;src:url(file://{FONTS}/AmiriQuran-400.ttf)}}
*{{box-sizing:border-box}} body{{margin:0;font-family:P,L;color:{P['ink']}}}
.stage{{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:70px}}
.phone{{width:410px;height:864px;border-radius:64px;background:#1A1D1C;padding:10px;box-shadow:0 40px 80px -30px rgba(10,30,25,.45),0 0 0 2px #2B2F2D inset;position:relative;flex:none}}
.screen{{width:390px;height:844px;border-radius:55px;overflow:hidden;position:relative}}
.island{{position:absolute;top:11px;left:50%;transform:translateX(-50%);width:120px;height:34px;border-radius:20px;background:#0B0C0C;z-index:5}}
.status{{position:absolute;top:0;left:0;right:0;height:54px;display:flex;justify-content:space-between;align-items:center;padding:6px 34px 0;font-family:L;font-size:16px;font-weight:500;direction:ltr;z-index:4}}
.bat{{width:26px;height:12px;border:1.5px solid currentColor;border-radius:4px;position:relative;opacity:.9}}
.bat:after{{content:'';position:absolute;inset:2px 5px 2px 2px;background:currentColor;border-radius:1px}}
.homebar{{position:absolute;bottom:9px;left:50%;transform:translateX(-50%);width:134px;height:5px;border-radius:3px}}
.cap{{font-size:15px;color:#4E5B55;text-align:center;margin-top:18px}}
"""


def status(color):
    return f'<div class="island"></div><div class="status" style="color:{color}"><span>9:41</span><span class="bat"></span></div>'


def page(body, bg, w, h):
    return (f'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>{CSS}'
            f'html,body{{width:{w}px;height:{h}px;background:{bg};overflow:hidden}}</style></head><body>{body}</body></html>')


# ---------------------------------------------------------------- 1 home screen
def home():
    apps = ["التقويم", "الصور", "الطقس", "الملاحظات", "الساعة", "الخرائط", "الرسائل", "الكاميرا",
            "وِرد", "الصحة", "الكتب", "الإعدادات"]
    tones = ["#C9CFCC", "#B7C0BC", "#D3CCC0", "#C2BBAE", "#AEB8B4", "#CBD1C6", "#BFC6C2", "#D0C8BA",
             None, "#C4CBC7", "#CFC6B6", "#B9C1BD"]
    cells = ""
    for a, t in zip(apps, tones):
        ic = (f'<img src="{I}/ios/AppIcon.appiconset/AppIcon-1024.png" style="width:62px;height:62px;border-radius:14px;display:block;box-shadow:0 6px 14px -6px rgba(0,0,0,.35)">'
              if t is None else f'<div style="width:62px;height:62px;border-radius:14px;background:{t};opacity:.9"></div>')
        cells += f'<div style="display:flex;flex-direction:column;align-items:center;gap:6px">{ic}<span style="font-size:12.5px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.35);font-weight:{600 if t is None else 500}">{a}</span></div>'
    wall = f"background:linear-gradient(170deg,#6E8A80 0%,#3F5E55 55%,#26443C 100%)"
    widget = (f'<div style="margin:0 22px 26px;border-radius:24px;background:rgba(244,238,226,.94);padding:18px 20px;display:flex;gap:14px;align-items:center">'
              f'<img src="{L}/symbol/wird-symbol-color.svg" style="width:62px">'
              f'<div style="flex:1"><div style="font-size:13px;color:{P["muted"]}">وِرد اليوم</div><div style="font-size:19px;font-weight:600;color:{P["mushaf-green"]}">الصفحة ٣ من ١٠</div>'
              f'<div style="height:6px;border-radius:3px;background:#E2DACB;margin-top:8px;overflow:hidden"><div style="width:30%;height:100%;background:{P["emerald"]}"></div></div></div></div>')
    screen = (f'<div class="screen" style="{wall}">{status("#fff")}<div style="padding-top:78px">{widget}'
              f'<div style="display:grid;grid-template-columns:repeat(4,1fr);row-gap:24px;padding:0 18px">{cells}</div></div>'
              f'<div style="position:absolute;bottom:24px;left:14px;right:14px;height:92px;border-radius:32px;background:rgba(255,255,255,.22);backdrop-filter:blur(10px)"></div>'
              f'<div class="homebar" style="background:#fff"></div></div>')
    body = f'<div class="stage"><div><div class="phone">{screen}</div></div></div>'
    return page(body, P["ivory"], 900, 1040)


# ---------------------------------------------------------------- 2 splash
def splash():
    screen = (f'<div class="screen" style="background:{P["mushaf-green"]};background-image:{lattice("#F4EEE2", 0.045)}">'
              f'{status(P["ivory"])}<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">'
              f'<img src="{L}/vertical/wird-vertical-reverse.svg" style="width:190px"></div>'
              f'<div style="position:absolute;bottom:58px;left:0;right:0;text-align:center;color:{P["sage"]};font-size:14px">رفيقك اليومي مع القرآن الكريم</div>'
              f'<div class="homebar" style="background:{P["ivory"]};opacity:.7"></div></div>')
    return page(f'<div class="stage"><div class="phone">{screen}</div></div>', P["ivory"], 900, 1040)


# ---------------------------------------------------------------- 3 mushaf page
def mushaf():
    verses = "".join(f'<span>{t} </span><span class="aya">۝{ar(i + 1)}</span> ' for i, t in enumerate(AYAT))
    cartouche = (f'<svg viewBox="0 0 300 40" width="300" height="40" style="display:block;margin:0 auto">'
                 f'<path d="M28 1 H272 L299 20 L272 39 H28 L1 20 Z" fill="none" stroke="{P["ink-gold"]}" stroke-width="1.4"/>'
                 f'<path d="M33 5 H267 L289 20 L267 35 H33 L11 20 Z" fill="{P["mushaf-green"]}"/></svg>')
    screen = f"""<div class="screen" style="background:{P['paper']}">{status(P['ink'])}
<div style="position:absolute;top:54px;left:0;right:0;height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 20px">
 <svg width="22" height="22" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke="{P['mushaf-green']}" stroke-width="2" fill="none" stroke-linecap="round"/></svg>
 <div style="text-align:center"><div style="font-size:17px;font-weight:600;color:{P['mushaf-green']}">الفاتحة</div><div style="font-size:12px;color:{P['muted']}">الصفحة ١ · الجزء ١</div></div>
 <svg width="20" height="22" viewBox="0 0 20 22"><path d="M3 1h14v20l-7-5-7 5z" fill="{P['ink-gold']}"/></svg></div>
<div style="position:absolute;top:120px;left:18px;right:18px;bottom:168px;border:1.2px solid {P['ink-gold']};border-radius:6px;padding:5px">
 <div style="height:100%;border:0.8px solid rgba(138,109,59,.55);border-radius:3px;padding:22px 18px;display:flex;flex-direction:column;align-items:center">
  <div style="position:relative;width:300px">{cartouche}<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:{P['ivory']};font-size:15px;font-weight:500">سورة الفاتحة</div></div>
  <div class="q">{verses}</div></div></div>
<div style="position:absolute;bottom:34px;left:18px;right:18px;background:#fff;border-radius:20px;padding:14px 16px;box-shadow:0 10px 30px -18px rgba(13,59,48,.35)">
 <div style="display:flex;justify-content:space-between;font-size:13px;color:{P['muted']}"><span>وِرد اليوم</span><span style="font-family:L">3 / 10</span></div>
 <div style="height:6px;border-radius:3px;background:#ECE5D7;margin:8px 0 12px;overflow:hidden"><div style="width:30%;height:100%;background:{P['emerald']}"></div></div>
 <div style="display:flex;gap:10px"><div class="btn">التفسير</div><div class="btn">معاني الكلمات</div><div class="btn pri">تسجيل الإنجاز</div></div></div>
<div class="homebar" style="background:{P['ink']};opacity:.85"></div></div>"""
    extra = f""".q{{font-family:Q;font-size:28px;line-height:2.2;text-align:center;color:{P['ink']};margin-top:16px;text-align-last:center}}
.aya{{color:{P['ink-gold']};font-size:27px}} .btn{{flex:1;text-align:center;font-size:13px;padding:9px 4px;border-radius:12px;background:{P['ivory']};color:{P['mushaf-green']};font-weight:500}}
.btn.pri{{background:{P['mushaf-green']};color:{P['ivory']}}}"""
    note = (f'<div style="position:absolute;bottom:22px;left:0;right:0;text-align:center;font-size:13px;color:{P["muted"]}">'
            f'النص القرآني: مشروع تنزيل tanzil.net · الرسم العثماني (الإصدار 1.1) · منقول دون أي تعديل · خط Amiri Quran</div>')
    html = page(f'<div class="stage"><div class="phone">{screen}</div></div>{note}', P["ivory"], 900, 1040)
    return html.replace("</style>", extra + "</style>")


# ---------------------------------------------------------------- 4 social avatar (+ standalone files)
def social():
    av = f"{I}/ios/AppIcon.appiconset/AppIcon-1024.png"
    cover = (f'<div style="height:200px;background:{P["mushaf-green"]};background-image:{lattice("#F4EEE2", 0.05, 80)};position:relative;display:flex;align-items:center;justify-content:center">'
             f'<img src="{L}/horizontal/wird-horizontal-reverse.svg" style="height:78px"></div>')
    body = f"""<div class="stage"><div style="width:760px;background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 30px 60px -30px rgba(13,59,48,.35)">
{cover}<div style="padding:0 34px 30px;position:relative">
<img src="{av}" style="width:132px;height:132px;border-radius:50%;border:5px solid #fff;margin-top:-66px;display:block">
<div style="font-size:26px;font-weight:600;margin-top:12px;color:{P['mushaf-green']}">وِرد | القرآن الكريم</div>
<p style="font-size:17px;line-height:1.8;margin:14px 0 18px;color:#2A3430">رفيقك اليومي مع القرآن الكريم: وِرد منتظم، ختمات منظّمة، وتفسير ومعانٍ في متناولك.</p>
<div style="display:flex;gap:10px"><span style="padding:8px 18px;border-radius:12px;background:{P['mushaf-green']};color:{P['ivory']};font-size:15px">متابعة</span>
<span style="padding:8px 18px;border-radius:12px;background:{P['ivory']};color:{P['mushaf-green']};font-size:15px">رسالة</span></div></div></div></div>"""
    return page(body, P["ivory"], 900, 760)


def avatar_file():
    av = f"{I}/ios/AppIcon.appiconset/AppIcon-1024.png"
    return page(f'<img src="{av}" style="width:1080px;height:1080px;display:block">', P["mushaf-green"], 1080, 1080)


def banner_file():
    b = (f'<div style="width:1500px;height:500px;background:{P["mushaf-green"]};background-image:{lattice("#F4EEE2", 0.05, 90)};'
         f'display:flex;align-items:center;justify-content:center"><img src="{L}/horizontal/wird-horizontal-reverse.svg" style="height:150px"></div>')
    return page(b, P["mushaf-green"], 1500, 500)


# ---------------------------------------------------------------- 5 card
def card():
    front = (f'<div class="card" style="background:{P["mushaf-green"]};background-image:{lattice("#F4EEE2", 0.05, 56)};transform:rotate(-4deg) translate(30px,-40px)">'
             f'<div style="height:100%;display:flex;align-items:center;justify-content:center"><img src="{L}/vertical/wird-vertical-reverse.svg" style="height:200px"></div></div>')
    back = (f'<div class="card" style="background:{P["paper"]};transform:rotate(3deg) translate(-20px,40px);padding:38px 40px;display:flex;flex-direction:column;justify-content:space-between">'
            f'<img src="{L}/horizontal/wird-horizontal-color.svg" style="height:58px;align-self:flex-start">'
            f'<div><div style="font-size:21px;font-weight:600;color:{P["mushaf-green"]}">رفيقك اليومي مع القرآن الكريم</div>'
            f'<div style="font-size:15px;color:{P["muted"]};margin-top:8px;line-height:1.8">وِرد يومي منتظم · ختمات منظّمة · تفسير ومعاني الكلمات</div></div>'
            f'<div style="display:flex;justify-content:space-between;align-items:flex-end"><span style="font-size:14px;color:{P["emerald"]}">متوفر على <bdi>iOS</bdi> و<bdi>Android</bdi></span>'
            f'<span style="width:44px;height:6px;background:{P["ink-gold"]}"></span></div></div>')
    extra = ".card{width:520px;height:330px;border-radius:18px;box-shadow:0 30px 50px -25px rgba(13,59,48,.45);flex:none}"
    html = page(f'<div class="stage" style="gap:0">{back}{front}</div>', "#E7DFD0", 1200, 760)
    return html.replace("</style>", extra + "</style>")


# ---------------------------------------------------------------- 6 wallpaper (+ files)
def wallpaper_file(w, h, logo_w):
    body = (f'<div style="width:{w}px;height:{h}px;background:{P["mushaf-green"]};background-image:{lattice("#F4EEE2", 0.05, round(w/14))};'
            f'position:relative"><div style="position:absolute;left:0;right:0;bottom:{round(h*0.12)}px;display:flex;justify-content:center">'
            f'<img src="{L}/symbol/wird-symbol-reverse.svg" style="width:{logo_w}px;opacity:.95"></div></div>')
    return page(body, P["mushaf-green"], w, h)


def wallpaper():
    wp = "file://" + os.path.join(OUT, "files", "wird-wallpaper-phone-1290x2796.png")
    screen = (f'<div class="screen" style="background:url({wp}) center/cover">{status(P["ivory"])}'
              f'<div style="position:absolute;top:96px;left:0;right:0;text-align:center;color:{P["ivory"]}">'
              f'<div style="font-size:18px;opacity:.85">الأربعاء ٢٥ نوفمبر</div><div style="font-family:L;font-size:86px;font-weight:500;line-height:1.1">9:41</div></div>'
              f'<div class="homebar" style="background:{P["ivory"]}"></div></div>')
    return page(f'<div class="stage"><div class="phone">{screen}</div></div>', P["ivory"], 900, 1040)


if __name__ == "__main__":
    os.makedirs(os.path.join(OUT, "files"), exist_ok=True)
    jobs = []

    def add(name, html, w, h, folder=OUT, scale=2):
        p = os.path.join(folder, f".{name}.html")
        open(p, "w", encoding="utf-8").write(html)
        jobs.append({"in": p, "out": os.path.join(folder, f"{name}.png"), "w": w, "h": h, "scale": scale})

    F = os.path.join(OUT, "files")
    add("wird-wallpaper-phone-1290x2796", wallpaper_file(1290, 2796, 560), 1290, 2796, F, 1)
    add("wird-wallpaper-desktop-2560x1440", wallpaper_file(2560, 1440, 520), 2560, 1440, F, 1)
    add("wird-social-avatar-1080", avatar_file(), 1080, 1080, F, 1)
    add("wird-social-cover-1500x500", banner_file(), 1500, 500, F, 1)
    add("01-home-screen-icon", home(), 900, 1040)
    add("02-splash-screen", splash(), 900, 1040)
    add("03-mushaf-page", mushaf(), 900, 1040)
    add("04-social-profile", social(), 900, 760)
    add("05-app-card", card(), 1200, 760)
    add("06-wallpaper-lockscreen", wallpaper(), 900, 1040)
    jf = os.path.join(OUT, ".jobs.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)
    for j in jobs:
        os.remove(j["in"])
    os.remove(jf)
    print("ok")
