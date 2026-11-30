"""social/: Instagram — 9 grid posts, 5 highlight covers, post/story/reel templates (+guides), profile mockup."""
import os, json, random, subprocess
import am, brand as B
from web import mesh, app_icon, APPS

R = am.ROOT
S = f"{R}/social"
SRC = f"{S}/_src"
C = B.C
FD = f"{R}/tokens/fonts"

FONTS = "".join(f"@font-face{{font-family:'{fam}';src:url('file://{FD}/{f}.ttf');font-weight:{w}}}"
    for fam, f, w in [("Inter Tight", "InterTight-500", 500), ("Inter Tight", "InterTight-700", 700), ("Plex", "IBMPlexSans-400", 400),
                      ("Plex", "IBMPlexSans-600", 600), ("PlexAr", "IBMPlexSansArabic-400", 400), ("PlexAr", "IBMPlexSansArabic-500", 500),
                      ("PlexAr", "IBMPlexSansArabic-700", 700), ("Mono", "IBMPlexMono-400", 400), ("Mono", "IBMPlexMono-500", 500)])

BASE = FONTS + """*{margin:0;padding:0;box-sizing:border-box} body{width:WWpx;height:HHpx;overflow:hidden;font-family:'PlexAr','Plex';position:relative}
.full{position:absolute;inset:0} .full svg{width:100%;height:100%;display:block}
.ar{font-family:'PlexAr';direction:rtl} .en{font-family:'Inter Tight';direction:ltr;letter-spacing:-.02em} .mono{font-family:'Mono';direction:ltr}
.link{display:flex;align-items:center;width:300px} .link i{width:22px;height:22px;border-radius:50%;flex:none} .link b{height:4px;flex:1} .link .d{height:6px;flex:.55}
"""

def sym(ink, acc, w):
    x, y, ww, h = B.SYM_BOX
    return f'<svg width="{w}" height="{w*h/ww:.1f}" viewBox="{x} {y} {ww} {h}">{B.symbol_body(ink, acc)}</svg>'

def lock(kind, way, lang, h):
    return B.lockup_svg(kind, way, lang).replace("<svg ", f'<svg height="{h}" ', 1)

def link(ink, acc, w=300, rtl=True):
    d = f"radial-gradient(circle,{acc} 3px,transparent 3.4px) 0 0/16px 6px repeat-x"
    items = [f'<i style="background:{ink}"></i>', f'<b style="background:{ink}"></b>', f'<i style="background:{ink}"></i>',
             f'<b class="d" style="background:{d}"></b>', f'<i style="background:{acc};width:26px;height:26px"></i>']
    return f'<div class="link" style="width:{w}px;direction:{"rtl" if rtl else "ltr"}">{"".join(items)}</div>'

def page(w, h, body, bg, css=""):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{BASE.replace("WW", str(w)).replace("HH", str(h))}body{{background:{bg}}}{css}</style></head><body>{body}</body></html>'

def foot(ink, way="reverse", rtl=True):
    return f'<div style="position:absolute;bottom:64px;inset-inline:72px;display:flex;justify-content:space-between;align-items:center;direction:{"rtl" if rtl else "ltr"}">' \
           f'{lock("horizontal", way, "en", 40)}<span class="mono" style="font-size:24px;color:{ink};opacity:.6">artmimi.studio</span></div>'

def posts():
    P = {}
    P["01-logo"] = page(1080, 1080, f'<div class="full">{mesh(26, 1080, 1080, 3)}</div><div style="position:absolute;inset:0;display:grid;place-items:center">'
        f'<div style="text-align:center">{sym(C["paper"], C["gold"], 520)}</div></div>'
        f'<div style="position:absolute;bottom:80px;width:100%;text-align:center">{lock("wordmark", "reverse", "en", 62)}</div>', C["silicon"])
    P["02-tagline-ar"] = page(1080, 1080, f'<div style="position:absolute;inset:90px 90px auto auto">{link(C["silicon"], C["gold_deep"])}</div>'
        f'<div class="ar" style="position:absolute;top:240px;inset-inline:90px;font-weight:700;font-size:118px;line-height:1.3;color:{C["silicon"]}">تطبيقات هادئة،<br>مبنية بدقة.</div>'
        f'<div class="ar" style="position:absolute;top:640px;inset-inline:90px;font-size:38px;line-height:1.7;color:{C["slate"]}">نصمم ونبني تطبيقات للإيمان واللعب<br>والمال والحياة اليومية.</div>'
        + foot(C["silicon"], "color"), C["paper"])
    P["03-mesh"] = page(1080, 1080, f'<div class="full">{mesh(44, 1080, 1080, 21)}</div>'
        f'<div style="position:absolute;inset:auto 0 0 0;height:300px;background:linear-gradient(transparent,{C["silicon"]})"></div>'
        f'<div class="mono" style="position:absolute;bottom:80px;left:80px;font-size:30px;color:{C["ash"]}">every app is a node.<br><span style="color:{C["gold"]}">● new connection</span></div>'
        f'<div style="position:absolute;top:80px;right:80px">{sym(C["paper"], C["gold"], 110)}</div>', C["silicon"])
    P["04-stat"] = page(1080, 1080, f'<div class="ar" style="position:absolute;top:100px;inset-inline:90px;font-size:30px;color:{C["silicon"]}">وعد · 01</div>'
        f'<div class="en" style="position:absolute;top:180px;left:80px;font-weight:700;font-size:560px;line-height:1;color:{C["silicon"]}">0</div>'
        f'<div class="ar" style="position:absolute;bottom:200px;inset-inline:90px;font-weight:700;font-size:84px;line-height:1.3;color:{C["silicon"]}">إعلانات مزعجة.</div>'
        f'<div class="ar" style="position:absolute;bottom:120px;inset-inline:90px;font-size:36px;color:{C["silicon"]};opacity:.75">في كل تطبيقات آرت ميمي.</div>', C["gold"])
    k, nar, nen, car, cen, bg, g = APPS[0]
    P["05-wird-launch"] = page(1080, 1080, f'<div class="full">{mesh(18, 1080, 1080, 8)}</div>'
        f'<div style="position:absolute;top:150px;width:100%;display:grid;place-items:center">{app_icon(bg, g, 300).replace("class=\"appicon\"", "style=\"border-radius:68px;box-shadow:0 40px 90px #000a\"")}</div>'
        f'<div class="ar" style="position:absolute;top:510px;width:100%;text-align:center;color:{C["paper"]}">'
        f'<div style="font-size:34px;color:{C["gold"]}">جديد من آرت ميمي</div><div style="font-weight:700;font-size:150px;line-height:1.3">وِرد</div>'
        f'<div style="font-size:38px;color:{C["ash"]}">وِردك اليومي من القرآن، بلا ضجيج.</div></div>'
        f'<div class="mono" style="position:absolute;bottom:80px;width:100%;text-align:center;font-size:26px;color:{C["ash"]}">App Store · Google Play</div>', C["silicon"])
    P["06-value"] = page(1080, 1080, f'<div class="mono" style="position:absolute;top:100px;right:90px;font-size:30px;color:{C["gold_deep"]}">01</div>'
        f'<div style="position:absolute;top:110px;left:90px">{link(C["silicon"], C["gold_deep"], 260, rtl=False)}</div>'
        f'<div class="ar" style="position:absolute;top:300px;inset-inline:90px;font-weight:700;font-size:130px;line-height:1.25;color:{C["silicon"]}">هدوء<br>مصمَّم.</div>'
        f'<div class="ar" style="position:absolute;top:700px;inset-inline:90px;font-size:40px;line-height:1.7;color:{C["slate"]}">لا إشعارات تستدرجك، ولا أنماط مظلمة.<br>التطبيق يخدمك ثم يتركك.</div>', C["white"])
    code = (f'<div style="position:absolute;inset:150px 80px 200px;background:#0A0C10;border:2px solid #ffffff14;border-radius:32px;padding:56px;'
            f'font-family:Mono;font-size:34px;line-height:2;color:{C["ash"]};direction:ltr">'
            f'<div style="display:flex;gap:16px;margin-bottom:30px"><i style="width:20px;height:20px;border-radius:50%;background:#2F353E"></i><i style="width:20px;height:20px;border-radius:50%;background:#2F353E"></i><i style="width:20px;height:20px;border-radius:50%;background:#2F353E"></i></div>'
            f'<span style="color:#6E7681">// behind the code</span><br><span style="color:{C["gold"]}">func</span> ship(app: App) {{<br>&nbsp;&nbsp;guard app.isCalm,<br>&nbsp;&nbsp;&nbsp;&nbsp;app.isPrecise <span style="color:{C["gold"]}">else</span> {{ <span style="color:{C["gold"]}">return</span> }}<br>&nbsp;&nbsp;store.publish(app)<br>}}</div>')
    P["07-code"] = page(1080, 1080, code + f'<div class="ar" style="position:absolute;bottom:90px;inset-inline:90px;font-size:40px;color:{C["paper"]};font-weight:500">خلف الكود · كيف نقرر متى يُنشر التطبيق</div>'
        f'<div style="position:absolute;top:70px;left:80px">{sym(C["paper"], C["gold"], 80)}</div>', C["graphite"])
    P["08-tagline-en"] = page(1080, 1080, f'<div style="position:absolute;top:90px;left:90px">{link(C["silicon"], C["gold_deep"], 300, rtl=False)}</div>'
        f'<div class="en" style="position:absolute;top:250px;left:90px;right:90px;font-weight:700;font-size:136px;line-height:1.02;color:{C["silicon"]}">Calm apps,<br>precisely<br>built.</div>'
        + foot(C["silicon"], "color", rtl=False), C["paper"])
    roles = "".join(f'<div style="display:flex;align-items:center;gap:26px;padding:26px 0;border-bottom:2px solid #0e111622">'
                    f'<i style="width:22px;height:22px;border-radius:50%;background:{C["silicon"] if i < 2 else C["gold_deep"]};flex:none"></i><span>{r}</span></div>'
                    for i, r in enumerate(["مطوّر iOS (Swift)", "مطوّر أندرويد (Kotlin)", "مصمم واجهات وتجربة"]))
    P["09-hiring"] = page(1080, 1080, f'<div class="ar" style="position:absolute;top:110px;inset-inline:90px;color:{C["silicon"]}">'
        f'<div style="font-size:34px;color:{C["gold_deep"]}">وظائف · الرياض أو عن بُعد</div><div style="font-weight:700;font-size:110px;line-height:1.3;margin:20px 0 40px">انضم إلى<br>الشبكة.</div>'
        f'<div style="font-size:44px;font-weight:500">{roles}</div></div>'
        f'<div class="mono" style="position:absolute;bottom:80px;left:90px;font-size:28px;color:{C["slate"]}">careers@artmimi.studio</div>', C["mist"])
    return P

# ── highlight icons: 48-unit grid, 2-unit stroke, node ends (r = 2.4) ──
def hl_icon(kind, ink, acc):
    st = f'fill="none" stroke="{ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'
    n = lambda x, y, c=None: f'<circle cx="{x}" cy="{y}" r="2.6" fill="{c or ink}"/>'
    if kind == "apps":
        s = "".join(f'<rect x="{x}" y="{y}" width="14" height="14" rx="4" {st}/>' for x, y in [(8, 8), (26, 8), (8, 26)]) + f'<rect x="26" y="26" width="14" height="14" rx="4" fill="{acc}"/>'
    elif kind == "code":
        s = f'<path d="M17 14 L7 24 L17 34 M31 14 L41 24 L31 34" {st}/>' + n(17, 14) + n(17, 34) + n(31, 14) + n(31, 34) + f'<path d="M27 10 L21 38" {st} stroke="{acc}"/>'
    elif kind == "team":
        s = f'<path d="M24 10 L10 36 H38 Z" {st}/>' + n(24, 10, acc) + n(10, 36) + n(38, 36) + n(24, 27)
        s += f'<path d="M24 27 L10 36 M24 27 L38 36 M24 27 V10" {st} stroke-width="1.6" opacity=".6"/>'
    elif kind == "jobs":
        s = f'<rect x="7" y="15" width="34" height="24" rx="5" {st}/><path d="M18 15 V10 H30 V15" {st}/><path d="M7 26 H41" {st}/>' + n(24, 26, acc)
    else:  # contact
        s = f'<path d="M9 12 H39 V32 H22 L14 39 V32 H9 Z" {st}/>' + n(17, 22) + n(24, 22) + n(31, 22, acc)
    return f'<svg width="560" height="560" viewBox="0 0 48 48">{s}</svg>'

HLS = [("apps", "تطبيقاتنا"), ("code", "خلف الكود"), ("team", "الفريق"), ("jobs", "وظائف"), ("contact", "تواصل")]

def highlight(kind):
    return page(1080, 1920, f'<div style="position:absolute;inset:0;display:grid;place-items:center">'
        f'<div style="width:880px;height:880px;border-radius:50%;background:{C["graphite"]};display:grid;place-items:center">{hl_icon(kind, C["paper"], C["gold"])}</div></div>', C["silicon"])

def templates():
    T = {}
    T["post-template"] = page(1080, 1080, f'<div style="position:absolute;inset:90px 90px auto auto">{link(C["silicon"], C["gold_deep"])}</div>'
        f'<div class="mono" style="position:absolute;top:96px;left:90px;font-size:26px;color:{C["slate"]}">00 / التصنيف</div>'
        f'<div class="ar" style="position:absolute;top:260px;inset-inline:90px;font-weight:700;font-size:96px;line-height:1.3;color:{C["silicon"]}">عنوان المنشور<br>في سطرين.</div>'
        f'<div class="ar" style="position:absolute;top:600px;inset-inline:90px;font-size:38px;line-height:1.7;color:{C["slate"]}">نص داعم قصير في سطرين على الأكثر، بخط IBM Plex Sans Arabic بوزن 400.</div>'
        + foot(C["silicon"], "color"), C["paper"])
    T["story-template"] = page(1080, 1920, f'<div class="full">{mesh(30, 1080, 1920, 5)}</div>'
        f'<div style="position:absolute;top:300px;inset-inline:90px">{link(C["paper"], C["gold"])}</div>'
        f'<div class="ar" style="position:absolute;top:420px;inset-inline:90px;font-weight:700;font-size:110px;line-height:1.3;color:{C["paper"]}">عنوان القصة<br>هنا.</div>'
        f'<div class="ar" style="position:absolute;top:820px;inset-inline:90px;font-size:44px;line-height:1.7;color:{C["ash"]}">سطر أو سطران من الشرح. ضع الصورة أو لقطة التطبيق في المساحة أدناه.</div>'
        f'<div style="position:absolute;top:1060px;inset-inline:90px;height:420px;border:3px dashed #ffffff33;border-radius:36px;display:grid;place-items:center;color:{C["ash"]};font-size:34px" class="ar">مساحة الصورة / لقطة الشاشة</div>'
        f'<div style="position:absolute;bottom:380px;width:100%;display:grid;place-items:center">{lock("horizontal", "reverse", "en", 52)}</div>', C["silicon"])
    T["reel-cover"] = page(1080, 1920, f'<div class="full">{mesh(30, 1080, 1920, 9)}</div>'
        f'<div style="position:absolute;top:420px;width:100%;display:grid;place-items:center">{sym(C["paper"], C["gold"], 360)}</div>'
        f'<div class="ar" style="position:absolute;top:820px;inset-inline:120px;text-align:center;font-weight:700;font-size:104px;line-height:1.3;color:{C["paper"]}">عنوان الريل<br>في سطرين</div>'
        f'<div class="mono" style="position:absolute;top:1180px;width:100%;text-align:center;font-size:32px;color:{C["gold"]}">EP. 01 · خلف الكود</div>', C["silicon"])
    return T

def guides(w, h, zones):
    z = "".join(f'<div style="position:absolute;{css};background:{col};border:3px dashed #E0457B;color:#E0457B;font:600 30px PlexAr;direction:rtl;padding:14px">{lab}</div>' for css, col, lab in zones)
    return page(w, h, z, "transparent")

def profile(post_files):
    grid = "".join(f'<img src="file://{p}" style="width:100%;aspect-ratio:1;display:block">' for p in post_files)
    hl = "".join(f'<div style="text-align:center;font:400 22px PlexAr"><div style="width:120px;height:120px;border-radius:50%;border:3px solid #ddd;padding:6px">'
                 f'<div style="width:100%;height:100%;border-radius:50%;background:{C["silicon"]};display:grid;place-items:center">{hl_icon(k, C["paper"], C["gold"]).replace("width=\"560\" height=\"560\"", "width=\"60\" height=\"60\"")}</div></div>'
                 f'<div style="margin-top:8px">{t}</div></div>' for k, t in HLS)
    av = f"{R}/icon/social/avatar-instagram-320.png"
    body = f"""<div style="position:absolute;inset:0;display:grid;place-items:center;background:#E5E6E8">
<div style="width:900px;height:1840px;background:#0b0b0c;border-radius:110px;padding:24px;box-shadow:0 40px 90px #0003">
<div style="background:#fff;border-radius:88px;height:100%;overflow:hidden;padding-top:90px">
 <div style="display:flex;justify-content:space-between;padding:0 40px 24px;font:600 34px 'Inter Tight';direction:ltr"><span>artmimi.studio</span><span>•••</span></div>
 <div style="display:flex;align-items:center;gap:40px;padding:0 36px;direction:rtl">
  <img src="file://{av}" style="width:170px;height:170px;border-radius:50%;border:3px solid #ddd;padding:5px">
  <div style="flex:1;display:flex;justify-content:space-around;text-align:center;font:400 24px PlexAr"><div><b style="display:block;font:600 36px 'Inter Tight'">9</b>منشورات</div>
  <div><b style="display:block;font:600 36px 'Inter Tight'">12.4K</b>متابِع</div><div><b style="display:block;font:600 36px 'Inter Tight'">38</b>يتابع</div></div></div>
 <div class="ar" style="padding:22px 40px;font-size:27px;line-height:1.6"><b>ARTmimi · آرت ميمي</b><br>استوديو تقنية سعودي. نصمم ونبني تطبيقات هادئة ودقيقة.<br>
  <span style="direction:ltr;display:inline-block">Calm, precise apps · Riyadh</span><br><span style="color:#2a4a8a;direction:ltr;display:inline-block">artmimi.studio</span></div>
 <div style="display:flex;gap:14px;padding:0 36px 10px;direction:rtl">
  <div style="flex:1;background:#EFEFF0;border-radius:16px;text-align:center;padding:14px;font:600 26px PlexAr">متابعة</div>
  <div style="flex:1;background:#EFEFF0;border-radius:16px;text-align:center;padding:14px;font:600 26px PlexAr">رسالة</div></div>
 <div style="display:flex;gap:26px;padding:20px 36px 26px;direction:rtl">{hl}</div>
 <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;direction:rtl">{grid}</div>
</div></div></div>"""
    return page(1200, 1960, body, "#E5E6E8")

def main():
    jobs = []
    P = posts()
    order = ["01-logo", "02-tagline-ar", "03-mesh", "04-stat", "05-wird-launch", "06-value", "07-code", "08-tagline-en", "09-hiring"]
    for k in order:
        am.save(f"{SRC}/post-{k}.html", P[k]); jobs.append({"in": f"{SRC}/post-{k}.html", "out": f"{S}/posts/post-{k}.png", "w": 1080, "h": 1080})
    for i, (k, t) in enumerate(HLS):
        am.save(f"{SRC}/hl-{k}.html", highlight(k)); jobs.append({"in": f"{SRC}/hl-{k}.html", "out": f"{S}/highlights/highlight-{i+1:02d}-{k}.png", "w": 1080, "h": 1920})
        am.save(f"{S}/highlights/highlight-{i+1:02d}-{k}-icon.svg", hl_icon(k, C["paper"], C["gold"]).replace('width="560" height="560"', 'xmlns="http://www.w3.org/2000/svg" width="48" height="48"'))
    for k, v in templates().items():
        w, h = (1080, 1080) if k == "post-template" else (1080, 1920)
        am.save(f"{SRC}/{k}.html", v); jobs.append({"in": f"{SRC}/{k}.html", "out": f"{S}/templates/{k}.png", "w": w, "h": h})
    G = {
     "post-template-guides": (1080, 1080, [("inset:0 0 auto 0;height:90px", "#E0457B14", "هامش 90px"), ("inset:auto 0 0 0;height:90px", "#E0457B14", "هامش 90px"),
                                          ("inset:0 auto 0 0;width:90px", "#E0457B14", ""), ("inset:0 0 0 auto;width:90px", "#E0457B14", ""),
                                          ("left:0;right:0;top:135px;height:810px;border-color:#19C3F0;color:#19C3F0", "transparent", "قص شبكة الملف 4:5 / 3:4 — أبقِ النص هنا")]),
     "story-template-guides": (1080, 1920, [("inset:0 0 auto 0;height:250px", "#E0457B22", "منطقة محجوزة للواجهة (250px) — لا نص"),
                                           ("inset:auto 0 0 0;height:340px", "#E0457B22", "منطقة الرد والأزرار (340px) — لا نص"),
                                           ("inset:250px 0 340px 0;border-color:#19C3F0;color:#19C3F0", "transparent", "المنطقة الآمنة")]),
     "reel-cover-guides": (1080, 1920, [("left:0;right:0;top:420px;height:1080px;border-color:#19C3F0;color:#19C3F0", "transparent", "قص الشبكة المربع 1080×1080 — العنوان هنا"),
                                       ("left:0;right:0;top:240px;height:1440px;border-color:#2BB673;color:#2BB673", "transparent", "قص الشبكة 3:4 (1080×1440)"),
                                       ("inset:auto 0 0 0;height:420px", "#E0457B22", "منطقة الوصف والأزرار — لا نص")]),
    }
    for k, (w, h, z) in G.items():
        am.save(f"{SRC}/{k}.html", guides(w, h, z)); jobs.append({"in": f"{SRC}/{k}.html", "out": f"{S}/templates/{k}.png", "w": w, "h": h, "transparent": True})
    am.save(f"{SRC}/jobs.json", json.dumps(jobs))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render_batch.js"), f"{SRC}/jobs.json"], check=True)
    pf = [f"{S}/posts/post-{k}.png" for k in order]
    am.save(f"{SRC}/profile.html", profile(pf))
    am.save(f"{SRC}/jobs2.json", json.dumps([{"in": f"{SRC}/profile.html", "out": f"{S}/instagram-profile-mockup.png", "w": 1200, "h": 1960}]))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render_batch.js"), f"{SRC}/jobs2.json"], check=True)

if __name__ == "__main__":
    main(); print("ok")
