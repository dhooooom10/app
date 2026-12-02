"""Stage 1 · round 3 — three market-aligned directions for «صرفي» (G wordmark-led, H bilingual
monogram, I glass tiles). Presented as they would ship: home-screen icon, app home, lockups.

python3 tools-sarfi/round3.py && node tools-sarfi/render_batch.js sarfi-brand/explorations/.jobs3.json
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from geom import fit, text_outline, to_d, transform, union  # noqa: E402
from marks import mark_H, mark_I  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, "..", "muttazin-brand"))
OUT = os.path.join(ROOT, "explorations")
FONTS = os.path.join(HERE, "fonts-explore")  # exploration fonts (finals are symlinked here)

# Official Saudi riyal sign (SAMA, 2025) — used as the SVG fallback for U+20C1.
RIYAL = ('<svg viewBox="0 0 1124.14 1256.39" class="sar" aria-label="ريال سعودي"><path fill="currentColor" d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/>'
         '<path fill="currentColor" d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.910,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.140-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/></svg>')


def word_svg(text, font, wght, color, size=300, tracking=0.0):
    p, _ = text_outline(text, os.path.join(FONTS, font), size, wght, tracking=tracking)
    b = p.bounds
    pad = size * 0.04
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{b[0]-pad:.1f} {b[1]-pad:.1f} {b[2]-b[0]+2*pad:.1f} {b[3]-b[1]+2*pad:.1f}">'
            f'<path d="{to_d(p)}" fill="{color}"/></svg>')


def fitted(path, size, oy=0.0, ox=0.0):
    return fit(path, 1000, size, oy=oy, ox=ox)[0]


# ------------------------------------------------------------------ symbols / icons
def sym_G(color, bg=None):
    """G has no separate symbol: the word itself is the brand; the icon is the word."""
    p, _ = text_outline("صرفي", os.path.join(FONTS, "NotoKufiArabic.ttf"), 300, 900)
    p = fitted(p, 700, oy=-20)
    bgr = f'<rect width="1000" height="1000" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">{bgr}<path d="{to_d(p)}" fill="{color}"/></svg>'


def sym_H(color, bg=None, size=640):
    p = fitted(mark_H()["main"], size)
    bgr = f'<rect width="1000" height="1000" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">{bgr}<path d="{to_d(p)}" fill="{color}"/></svg>'


_gid = [0]


def sym_I(bg=None, size=640, ov="#FFF4E6"):
    L = mark_I()
    allp = union(L["a"], L["b"])
    _, (s, dx, dy) = fit(allp, 1000, size)
    a, b, o = (transform(L[k], s, dx, dy) for k in ("a", "b", "ov"))
    _gid[0] += 1
    i = _gid[0]
    bgr = (f'<rect width="1000" height="1000" fill="url(#bg{i})"/>' if bg else "")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs>'
            f'<linearGradient id="bg{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18204A"/><stop offset="1" stop-color="#0B1030"/></linearGradient>'
            f'<linearGradient id="a{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC26B"/><stop offset="1" stop-color="#FF6A4D"/></linearGradient>'
            f'<linearGradient id="b{i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E7CFF"/><stop offset="1" stop-color="#4A33D6"/></linearGradient>'
            f'</defs>{bgr}<path d="{to_d(a)}" fill="url(#a{i})"/><path d="{to_d(b)}" fill="url(#b{i})"/><path d="{to_d(o)}" fill="{ov}"/></svg>')


OPTS = {
    "G": dict(
        label="ز", name="الكلمة", latin="Wordmark-led",
        style="مثل Tabby أو Wise: العلامة هي الاسم نفسه، بخط عريض واثق ولون واحد جريء.",
        primary="#FF5B2E", primary_n="يوسفي", second="#141414", second_n="فحمي", ground="#FFF4EA", ground_n="كريمي",
        text_on_p="#FFF4EA", ink="#141414",
        icon=lambda: sym_G("#FFF4EA", "#FF5B2E"), sym=lambda c: sym_G(c),
        ar=("NotoKufiArabic.ttf", 900), la=("Inter.ttf", 800),
        idea=("لا رمز منفصلاً. الاسم «صرفي» مكتوباً بكوفي عريض هو العلامة، وهو الأيقونة أيضاً. "
              "هذا ما تفعله أقوى العلامات المالية الحديثة: كلمة تُعرف من لونها وشكلها قبل قراءتها. "
              "واليوسفي دافئ واثق، ولا يستخدمه بنك ولا محفظة في السوق السعودي."),
        tagline="صرفك… واضح.",
    ),
    "H": dict(
        label="ح", name="صاد كهربائية", latin="Bold monogram",
        style="مثل Revolut أو Cash App: حرف واحد عريض على لون كهربائي.",
        primary="#4B3BFF", primary_n="آيريس كهربائي", second="#D4FF4F", second_n="ليموني", ground="#F4F3FF", ground_n="ضباب",
        text_on_p="#FFFFFF", ink="#16124A",
        icon=lambda: sym_H("#D4FF4F", "#4B3BFF"), sym=lambda c: sym_H(c),
        ar=("Rubik.ttf", 700), la=("Rubik.ttf", 600),
        idea=("مونوغرام واحد ثقيل: حلقة الصاد المسطحة كشقّ العملة، وذيلها يلتف تحتها بضربة واحدة واثقة. "
              "حرف عربي معاصر يُعرف من بعيد، ويعمل وحده أيقونةً وختماً وزرّاً. "
              "الآيريس الكهربائي مع الليموني لغة التطبيقات المالية الشابة اليوم، بعيداً عن أزرق البنوك وأخضرها."),
        tagline="فلوسك، تحت السيطرة.",
    ),
    "I": dict(
        label="ط", name="الزجاج المتقاطع", latin="Glass tiles",
        style="مثل Copilot أو Monarch: أيقونة متدرجة بطبقات زجاجية، وطابع فاخر هادئ للوضع الداكن.",
        primary="#0E1430", primary_n="ليل عميق", second="#FF8A4C", second_n="شفق", ground="#F5F4F8", ground_n="لؤلؤي",
        third="#6B57F0", third_n="بنفسجي",
        text_on_p="#FFF4E6", ink="#0E1430",
        icon=lambda: sym_I(bg=True), sym=lambda c: sym_I(),
        ar=("ReadexPro.ttf", 500), la=("Inter.ttf", 500),
        idea=("لوحان زجاجيان: الشفق لما يدخل، والبنفسجي لما يخرج. يتقاطعان، والتقاطع المضيء هو ما تتحكم فيه فعلاً. "
              "أيقونة بطبقات وتدرّج، كأيقونات تطبيقات الميزانية الأحدث، وخط رفيع هادئ يوحي بالثقة لا بالصخب."),
        tagline="دخلك وصرفك… في صورة واحدة.",
    ),
}

FONT_CSS = f"""
@font-face{{font-family:Kufi;src:url('file://{FONTS}/NotoKufiArabic.ttf');font-weight:100 900}}
@font-face{{font-family:Inter;src:url('file://{FONTS}/Inter.ttf');font-weight:100 900}}
@font-face{{font-family:Rubik;src:url('file://{FONTS}/Rubik.ttf');font-weight:300 900}}
"""

DUMMY = ["#E8E1D8", "#BFD6E8", "#F3C9C1", "#CFE3C8", "#E6D7F0", "#F5E3B3", "#D7DADF", "#C9E5E3",
         "#F0D2DE", "#DADCF2", "#EEDBC9"]


def home_screen(o, icon):
    cells = []
    names = ["الصور", "الطقس", "الخرائط", "التقويم", "الملاحظات", "الساعة", "الإعدادات", "الكاميرا", "الرسائل", "صرفي", "الموسيقى", "الصحة"]
    for i, n in enumerate(names):
        if n == "صرفي":
            ic = f'<div class="ai me">{icon}</div>'
        else:
            ic = f'<div class="ai" style="background:{DUMMY[i % len(DUMMY)]}"></div>'
        cells.append(f'<div class="cell">{ic}<span>{n}</span></div>')
    return f"""<div class="phone wall"><div class="sb"><span>9:41</span></div><div class="grid">{''.join(cells)}</div>
<div class="dock">{''.join(f'<div class="ai" style="background:{c}"></div>' for c in DUMMY[:4])}</div></div>"""


def app_screen(o, sym_small):
    p, s2, ink = o["primary"], o["second"], o["ink"]
    bar = p if o is not OPTS["I"] else "linear-gradient(90deg,#FF8A4C,#6B57F0)"
    dark = o is OPTS["I"]
    bgc = "#0E1430" if dark else "#FFFFFF"
    fg = "#F5F4F8" if dark else ink
    sub = "#9AA0C0" if dark else "#6B6B6B"
    card = "#18204A" if dark else o["ground"]
    rows = [("مثال · مطاعم", "−86.00", "اليوم"), ("مثال · راتب نوفمبر", "+12,500.00", "أمس"), ("مثال · بنزين", "−120.00", "أمس")]
    rws = "".join(
        f'<div class="tx"><div class="dotc" style="background:{card}">{"↓" if v.startswith("+") else "↑"}</div><div class="tt"><b>{n}</b><small>{d}</small></div>'
        f'<div class="amt" style="color:{fg}">{RIYAL} {v}</div></div>' for n, v, d in rows)
    return f"""<div class="phone" style="background:{bgc};color:{fg}"><div class="sb"><span>9:41</span></div>
<div class="hdr"><div class="sm">{sym_small}</div><span>مرحباً، مثال</span></div>
<div class="lab" style="color:{sub}">الرصيد · مثال</div>
<div class="bal">{RIYAL}<span>24,860<small>.50</small></span></div>
<div class="bud" style="background:{card}"><div class="r"><span>صرف نوفمبر</span><span class="n">4,960 / 8,000</span></div>
<div class="track" style="background:{'#2A335F' if dark else '#00000012'}"><i style="background:{bar}"></i></div><small style="color:{sub}">تبقّى 3,040 لنهاية الشهر · 62%</small></div>
<div class="lab" style="color:{sub};margin-top:14px">آخر العمليات</div>{rws}</div>"""


def sheet(k, o):
    icon = o["icon"]()
    p, ink, g = o["primary"], o["ink"], o["ground"]
    ar_on_p = word_svg("صرفي", *o["ar"], o["text_on_p"])
    la_on_p = word_svg("Sarfi", *o["la"], o["text_on_p"])
    ar_l = word_svg("صرفي", *o["ar"], ink)
    la_l = word_svg("Sarfi", *o["la"], ink)
    if k == "G":
        sym_l, sym_p, sym_small = "", "", sym_G(p)
    elif k == "H":
        sym_l, sym_p, sym_small = sym_H(p), sym_H(o["second"]), sym_H(p)
    else:
        sym_l = sym_p = sym_small = sym_I(ov="#FFF4E6" if False else "#FFFFFF")
    sw = [(o["primary"], o["primary_n"]), (o["second"], o["second_n"])]
    if "third" in o:
        sw.append((o["third"], o["third_n"]))
    sw.append((g, o["ground_n"]))

    def on(c):
        r, gg, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
        return "#141414" if (0.299 * r + 0.587 * gg + 0.114 * b) > 150 else "#FFFFFF"
    sws = "".join(f'<div style="background:{c};color:{on(c)}">{n}<small>{c}</small></div>' for c, n in sw)
    hero_bg = p if k != "I" else "radial-gradient(120% 80% at 70% 20%,#26306A 0%,#0E1430 60%)"
    html = f"""<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
*{{box-sizing:border-box;margin:0}}
body{{width:1600px;height:1000px;background:#121212;font-family:Kufi;padding:26px;display:grid;
grid-template-columns:500px 300px 300px 1fr;grid-template-rows:1fr 1fr 1.25fr;gap:16px;color:{ink}}}
.p{{border-radius:18px;overflow:hidden;position:relative}}
.lbl{{position:absolute;top:16px;right:20px;font:500 12.5px Kufi;opacity:.65;z-index:2}}
.hero{{grid-row:1/4;background:{hero_bg};color:{o['text_on_p']};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}}
.hero .sym svg{{width:230px;height:230px;display:block}}
.hero .wm{{display:flex;align-items:center;gap:22px;direction:rtl}} .hero .wm .a svg{{height:{92 if k=='G' else 84}px;width:auto;display:block}} .hero .wm .l svg{{height:{40}px;width:auto;display:block}}
.hero .wm .dv{{width:3px;height:56px;background:currentColor;opacity:.35;border-radius:2px}}
.hero .foot{{position:absolute;bottom:26px;right:30px;left:30px;display:flex;justify-content:space-between;align-items:flex-end}}
.hero h1{{font:800 34px Kufi}} .hero .en{{font:500 14px Inter;opacity:.7;direction:ltr}}
.ph{{grid-row:1/4;background:#E9E7E3;display:flex;align-items:center;justify-content:center}}
.phone{{width:250px;height:520px;border-radius:38px;border:7px solid #0D0D0D;overflow:hidden;position:relative;padding:34px 14px 14px;font-family:Kufi}}
.sb{{position:absolute;top:10px;left:22px;font:600 11px Inter}}
.wall{{background:linear-gradient(160deg,#C9B8A6,#7E8FA6 55%,#3E4A63)}}
.grid{{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 6px;margin-top:14px}}
.cell{{display:flex;flex-direction:column;align-items:center;gap:4px}} .cell span{{font:500 8.5px Kufi;color:#fff;text-shadow:0 1px 2px #0006}}
.ai{{width:44px;height:44px;border-radius:22.37%;overflow:hidden;opacity:.92}} .ai svg{{width:100%;height:100%;display:block}}
.me{{opacity:1;box-shadow:0 4px 12px #0004}}
.dock{{position:absolute;bottom:12px;left:12px;right:12px;height:66px;border-radius:24px;background:#ffffff40;backdrop-filter:blur(6px);display:flex;justify-content:space-around;align-items:center}}
.hdr{{display:flex;align-items:center;gap:8px;font:600 12px Kufi;margin-top:6px}} .hdr .sm{{width:24px;height:24px}} .hdr .sm svg{{width:100%;height:100%;display:block}}
.lab{{font:500 10.5px Kufi;margin-top:18px}}
.bal{{font:700 32px Inter;font-feature-settings:'tnum';direction:ltr;text-align:right;display:flex;align-items:baseline;gap:4px;justify-content:flex-end}}
.bal small{{font-size:18px;opacity:.6}} .bal .sar{{width:20px;height:22px}}
.sar{{width:10px;height:11px;display:inline-block;vertical-align:-1px}}
.bud{{border-radius:14px;padding:10px 12px;margin-top:12px;font:600 11px Kufi}} .bud .r{{display:flex;justify-content:space-between}} .bud .n{{font:600 11px Inter;direction:ltr}}
.track{{height:8px;border-radius:4px;margin:8px 0 6px;overflow:hidden;display:flex;justify-content:flex-start}} .track i{{display:block;width:62%;height:100%;border-radius:4px}}
.bud small{{font:500 9.5px Kufi}}
.tx{{display:flex;align-items:center;gap:8px;margin-top:10px}} .dotc{{width:30px;height:30px;border-radius:10px;display:flex;align-items:center;justify-content:center;font:600 13px Inter}}
.tt{{flex:1;display:flex;flex-direction:column}} .tt b{{font:600 10.5px Kufi}} .tt small{{font:400 9px Kufi;opacity:.6}}
.amt{{font:600 11px Inter;font-feature-settings:'tnum';direction:ltr;white-space:nowrap}}
.lk{{background:{g};display:flex;align-items:center;justify-content:center;gap:16px}}
.lk .s svg{{width:70px;height:70px;display:block}} .lk .a svg{{height:{64 if k=='G' else 50}px;width:auto;display:block}} .lk .l svg{{height:{26 if k=='G' else 24}px;width:auto;display:block}} .lk .dv{{width:2px;height:36px;background:{ink};opacity:.3}}
.sw{{display:flex}} .sw div{{flex:1;padding:16px;display:flex;flex-direction:column;justify-content:flex-end;font:600 13px Kufi}} .sw small{{font:500 11px Inter;opacity:.8;direction:ltr;text-align:right}}
.idea{{background:{g};padding:44px 26px 20px;font:400 13.5px/1.9 Kufi}} .idea b{{display:block;font:800 22px Kufi;margin-bottom:6px;color:{p if k!='I' else '#6B57F0'}}}
.idea em{{display:block;font-style:normal;font:600 12px Kufi;opacity:.6;margin-top:8px}}
</style></head><body>
<div class="p hero"><span class="lbl">الخيار {o['label']}</span>
 {'<div class="sym">' + sym_p + '</div>' if sym_p else ''}
 <div class="wm"><div class="a">{ar_on_p}</div><div class="dv"></div><div class="l">{la_on_p}</div></div>
 <div class="foot"><h1>{o['name']}</h1><span class="en">Option {k} · {o['latin']}</span></div></div>
<div class="p ph"><span class="lbl">على شاشة الجوال</span>{home_screen(o, icon)}</div>
<div class="p ph"><span class="lbl">الشاشة الرئيسية · مثال</span>{app_screen(o, sym_small)}</div>
<div class="p lk"><span class="lbl">الشعار</span>{'<div class="s">' + sym_l + '</div>' if sym_l else ''}<div class="a">{ar_l}</div><div class="dv"></div><div class="l">{la_l}</div></div>
<div class="p sw">{sws}</div>
<div class="p idea"><span class="lbl">الفكرة</span><b>{o['tagline']}</b>{o['idea']}<em>{o['style']}</em></div>
</body></html>"""
    with open(os.path.join(OUT, f"opt{k}_sheet.html"), "w", encoding="utf-8") as f:
        f.write(html)
    with open(os.path.join(OUT, f"opt{k}_icon.svg"), "w", encoding="utf-8") as f:
        f.write(icon)


def overview():
    cols = []
    for k, o in OPTS.items():
        icon = o["icon"]()
        bg = o["primary"] if k != "I" else "radial-gradient(120% 80% at 70% 20%,#26306A 0%,#0E1430 60%)"
        cols.append(f"""<div class="c"><div class="top" style="background:{bg};color:{o['text_on_p']}">
<div class="ic">{icon}</div><div class="wm">{word_svg('صرفي', *o['ar'], o['text_on_p'])}</div></div>
<div class="bot"><h2>{o['label']} · {o['name']}</h2><p>{o['tagline']}</p><em>{o['style']}</em>
<div class="sz">{''.join(f'<div style="width:{s}px;height:{s}px">{icon}</div>' for s in (60, 40, 29))}</div></div></div>""")
    html = f"""<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
*{{margin:0;box-sizing:border-box}} body{{width:1800px;height:1000px;background:#121212;padding:26px;display:flex;gap:16px;font-family:Kufi}}
.c{{flex:1;border-radius:18px;overflow:hidden;display:flex;flex-direction:column;background:#F6F5F2}}
.top{{height:600px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px}}
.ic{{width:220px;height:220px;border-radius:22.37%;overflow:hidden;box-shadow:0 20px 50px #0005}} .ic svg,.sz svg{{width:100%;height:100%;display:block}}
.wm svg{{height:70px;width:auto;display:block}}
.bot{{padding:26px 30px;display:flex;flex-direction:column;gap:8px}} h2{{font:800 24px Kufi;color:#141414}} p{{font:600 16px Kufi;color:#333}} em{{font-style:normal;font:500 13px Kufi;color:#777}}
.sz{{display:flex;gap:14px;align-items:flex-end;margin-top:10px}} .sz div{{border-radius:22.37%;overflow:hidden}}
</style></head><body>{''.join(cols)}</body></html>"""
    with open(os.path.join(OUT, "overview3.html"), "w", encoding="utf-8") as f:
        f.write(html)


if __name__ == "__main__":
    jobs = []
    for k, o in OPTS.items():
        sheet(k, o)
        jobs.append({"in": os.path.join(OUT, f"opt{k}_sheet.html"), "out": os.path.join(OUT, f"opt{k}_sheet.png"), "w": 1600, "h": 1000, "scale": 2})
    overview()
    jobs.append({"in": os.path.join(OUT, "overview3.html"), "out": os.path.join(OUT, "overview3.png"), "w": 1800, "h": 1000, "scale": 2})
    with open(os.path.join(OUT, ".jobs3.json"), "w") as f:
        json.dump(jobs, f)
    print(len(jobs), "jobs")
