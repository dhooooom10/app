"""Stage 3 (brand/v1): before/after boards of the app, from screenshots of its web build.

    SHOTS=<dir> MR_APP=<checkout>/brain-rot-recovery python3 tools-mindreset/app_boards.py <out dir> [<out dir> ...]

<SHOTS> holds what the capture scripts wrote:
  before/<combo>/*.png    e2e/capture-screens.js on release/1.0.0 (combo = ar-dark-large, ar-light-large, en-dark-large)
  after/<combo>/*.png     the same script on brand/v1
  after-onb/<combo>/      the first onboarding screen on the final brand/v1 build
  splash/*.png            frames of the logo animation (reveal dark and light, short, reduced)
  oldicons/*.png          the icon files of release/1.0.0 (git show)
Writes, into each out dir: before-after-brand.jpg, before-after-<combo>.jpg, splash-frames.jpg, icons.jpg and
diff.json (share of changed pixels per screen, for the README).
"""
import json
import os
import shutil
import sys

from PIL import Image, ImageChops

from brand_final import page, render, write

SHOTS = os.environ.get("SHOTS") or sys.exit("Set SHOTS and MR_APP: see the first lines of this file.")
APP = os.environ.get("MR_APP") or sys.exit("Set SHOTS and MR_APP: see the first lines of this file.")
COMBOS = ["ar-dark-large", "ar-light-large", "en-dark-large"]
LABEL = {"ar-dark-large": "عربي · داكن", "ar-light-large": "عربي · فاتح", "en-dark-large": "إنجليزي · داكن"}
MAIN = [("10-today", "اليوم"), ("13-games", "الألعاب"), ("15-progress", "التقدّم"), ("17-wellness", "العافية"),
        ("18-profile", "حسابي"), ("27-game-playing", "أثناء اللعب")]
CSS = ("<style>h1{font:600 30px Plex;margin:0 0 6px}p.sub{font:16px Plex;color:#BCB7A9;margin:0 0 26px}"
       ".grid{display:flex;flex-wrap:wrap;gap:26px 34px}.pair{display:flex;flex-direction:column;gap:8px}"
       ".pair h3{font:600 17px Plex;margin:0}.ph{display:flex;gap:10px}.ph figure{margin:0;display:flex;flex-direction:column;gap:6px;align-items:center}"
       ".ph img{border-radius:14px;border:1px solid #353D4D;display:block}.ph figcaption{font:13px Plex;color:#9AA6BA}"
       ".after figcaption{color:#37D8C9}.row{display:flex;gap:12px;align-items:flex-start}.row figure{margin:0;text-align:center;font:12px PlexL;color:#9AA6BA}"
       ".row img{border-radius:10px;display:block;border:1px solid #353D4D}.lbl{font:600 16px Plex;margin:18px 0 10px}</style>")


def src(*p):
    return "file://" + os.path.join(SHOTS, *p)


def pair(title, before, after, w=215):
    h = round(w * 932 / 430)
    return (f'<div class="pair"><h3>{title}</h3><div class="ph">'
            f'<figure><img src="{before}" width="{w}" height="{h}"><figcaption>قبل</figcaption></figure>'
            f'<figure class="after"><img src="{after}" width="{w}" height="{h}"><figcaption>بعد</figcaption></figure></div></div>')


def changed(a, b):
    """Share of pixels whose colour moved by more than 24 (of 255) in any channel."""
    ia, ib = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    if ia.size != ib.size:
        return 1.0
    d = ImageChops.difference(ia, ib).convert("L").point(lambda v: 255 if v > 24 else 0)
    return d.histogram()[255] / (ia.size[0] * ia.size[1])


def boards():
    jobs, out = [], {}
    # 1. where the brand shows: the first onboarding screen and the Today header
    body = (f'<div style="padding:44px 52px">{CSS}<h1>الهوية في التطبيق: قبل وبعد</h1>'
            f'<p class="sub">الرمز والاسم في أول شاشة وفي رأس شاشة اليوم. كل شيء آخر في الواجهة لم يتغيّر.</p><div class="grid">')
    for c in COMBOS:
        body += pair(f"البداية · {LABEL[c]}", src("before", c, "01-onboarding-language.png"), src("after-onb", c, "01-onboarding-language.png"), 230)
    body += "</div><div class='lbl'>رأس شاشة اليوم (مكبّر)</div><div class='grid'>"
    crops = os.path.join(SHOTS, "crops")
    os.makedirs(crops, exist_ok=True)
    for c in COMBOS:
        for side in ("before", "after"):
            im = Image.open(os.path.join(SHOTS, side, c, "05-today-empty.png")).convert("RGB")
            im.crop((0, 0, im.size[0], 64)).save(os.path.join(crops, f"{side}-{c}.png"))
        body += (f'<div class="pair"><h3>{LABEL[c]}</h3><div class="ph" style="flex-direction:column">'
                 f'<figure><img src="file://{crops}/before-{c}.png" width="430" height="64"><figcaption>قبل</figcaption></figure>'
                 f'<figure class="after"><img src="file://{crops}/after-{c}.png" width="430" height="64"><figcaption>بعد</figcaption></figure></div></div>')
    body += "</div></div>"
    jobs.append(("before-after-brand", body, 1600, 1020))

    # 2. the main screens per language and theme: nothing else moved
    for c in COMBOS:
        body = (f'<div style="padding:44px 52px">{CSS}<h1>الشاشات الرئيسية · {LABEL[c]}</h1>'
                f'<p class="sub">قبل (release/1.0.0) وبعد (brand/v1)، من نسخة الويب نفسها وبالبيانات نفسها.</p><div class="grid">')
        for name, title in MAIN:
            b, a = os.path.join(SHOTS, "before", c, name + ".png"), os.path.join(SHOTS, "after", c, name + ".png")
            if os.path.exists(b) and os.path.exists(a):
                body += pair(title, "file://" + b, "file://" + a, 222)
                out.setdefault(c, {})[name] = round(changed(b, a) * 100, 2)
        body += "</div></div>"
        jobs.append((f"before-after-{c}", body, 1600, 1290))
    # changed pixels on every screen captured in both runs
    for c in COMBOS:
        for f in sorted(os.listdir(os.path.join(SHOTS, "before", c))):
            a = os.path.join(SHOTS, "after", c, f)
            if f.endswith(".png") and os.path.exists(a):
                out.setdefault(c, {})[f[:-4]] = round(changed(os.path.join(SHOTS, "before", c, f), a) * 100, 2)

    # 3. the logo animation, frame by frame
    rows = [("reveal-dark", "أول فتح · داكن (1.45 ث)", [0, 150, 300, 450, 600, 800, 1000, 1200]),
            ("reveal-light", "أول فتح · فاتح", [0, 150, 300, 450, 600, 800, 1000, 1200]),
            ("short", "كل فتح بعده (0.48 ث)", [0, 80, 160, 240, 320]),
            ("reduced", "مع تقليل الحركة: يظهر ويثبت", [0, 150, 400])]
    body = f'<div style="padding:44px 52px">{CSS}<h1>شاشة البداية: الشعار المتحرك داخل التطبيق</h1><p class="sub">إطارات من نسخة الويب، والزمن من أول إطار. اللمس يتخطاها، والتطبيق يُحمَّل تحتها.</p>'
    for key, title, ts in rows:
        body += f'<div class="lbl">{title}</div><div class="row">' + "".join(
            f'<figure><img src="{src("splash", f"{key}-{t:04d}.png")}" width="160" height="346"><span>{t} ms</span></figure>' for t in ts) + "</div>"
    body += "</div>"
    jobs.append(("splash-frames", body, 1600, 1840))

    # 4. icons: release/1.0.0 against brand/v1
    def ic(p, size, bg="transparent", radius=0):
        return f'<img src="file://{p}" width="{size}" height="{size}" style="background:{bg};border-radius:{radius}px;border:1px solid #353D4D">'
    old, new = os.path.join(SHOTS, "oldicons"), os.path.join(APP, "assets")
    cells = [("iOS", ic(f"{old}/icon.png", 180, radius=40), ic(f"{new}/icon.png", 180, radius=40)),
             ("iOS داكن", "—", ic(f"{new}/icon-dark.png", 180, "#000", 40)),
             ("iOS ملوّن حسب النظام", "—", ic(f"{new}/icon-tinted.png", 180, radius=40)),
             ("أندرويد (قناع دائري)", ic(f"{old}/android-icon-foreground.png", 180, "#0E1624", 90), ic(f"{new}/android-icon-foreground.png", 180, "#182030", 90)),
             ("أندرويد أحادي", ic(f"{old}/android-icon-monochrome.png", 180, "#3A4353", 90), ic(f"{new}/android-icon-monochrome.png", 180, "#3A4353", 90)),
             ("الإشعار · المتصفح", ic(f"{old}/notification-icon.png", 48, "#3A4353", 8) + "&nbsp;" + ic(f"{old}/favicon.png", 48),
              ic(f"{new}/notification-icon.png", 48, "#3A4353", 8) + "&nbsp;" + ic(f"{new}/favicon.png", 48)),
             ("شاشة البداية الأصلية", ic(f"{old}/splash-icon-dark.png", 120, "#0E1624", 12), '<div style="width:120px;height:120px;background:#0E1624;border-radius:12px;display:inline-block;border:1px solid #353D4D"></div>')]
    body = (f'<div style="padding:44px 52px">{CSS}<h1>الأيقونات: قبل وبعد</h1><p class="sub">من ملفات التطبيق نفسها (assets). '
            f'شاشة البداية الأصلية صارت خلفية فقط، والشعار يتحرك فوقها داخل التطبيق.</p>'
            '<table style="border-collapse:separate;border-spacing:28px 18px;font:15px Plex"><tr><th></th><th style="color:#9AA6BA">قبل</th><th style="color:#37D8C9">بعد</th></tr>'
            + "".join(f'<tr><td style="font-weight:600">{t}</td><td style="text-align:center">{b}</td><td style="text-align:center">{a}</td></tr>' for t, b, a in cells)
            + "</table></div>")
    jobs.append(("icons", body, 1100, 1520))

    render([{"in": write(f"board-{n}.html", page(b, w, h)), "out": os.path.join(SHOTS, "boards", n + ".png"), "w": w, "h": h, "scale": 1}
            for n, b, w, h in jobs])
    return [n for n, *_ in jobs], out


if __name__ == "__main__":
    os.makedirs(os.path.join(SHOTS, "boards"), exist_ok=True)
    names, diff = boards()
    for d in sys.argv[1:]:
        os.makedirs(d, exist_ok=True)
        for n in names:
            Image.open(os.path.join(SHOTS, "boards", n + ".png")).convert("RGB").save(os.path.join(d, n + ".jpg"), quality=86, optimize=True)
        json.dump(diff, open(os.path.join(d, "diff.json"), "w"), ensure_ascii=False, indent=1)
    print(names)
    print(json.dumps(diff, ensure_ascii=False))
