"""Stage 1 deliverable: three creative directions, each with symbol, lockups, two colours, a concept,
two quick mockups (home screen, splash) and pre-approval tests (sizes, masks, mono, grayscale, CVD).

    python3 tools-mindreset/directions.py
Outputs go to mind-reset-brand/explorations/.
"""
import json
import os
import subprocess

import brains  # noqa: F401  registers D, E, F
import brains_round3  # noqa: F401  registers G, H, I
import brains_round4  # noqa: F401  registers J
import brains_round5  # noqa: F401  registers K
from marks import (AMBER, DIRS, INK, NAVY2, PAPER, PEARL, PURPLE, TEAL, icon_svg, lockup_h, squircle_path)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "mind-reset-brand", "explorations")
FONTS = os.path.join(HERE, "fonts")
os.makedirs(OUT, exist_ok=True)

FONT_CSS = f"""
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-400.ttf);font-weight:400}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-500.ttf);font-weight:500}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-600.ttf);font-weight:600}}
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-700.ttf);font-weight:700}}
@font-face{{font-family:PlexL;src:url(file://{FONTS}/IBMPlexSans-400.ttf);font-weight:400}}
@font-face{{font-family:PlexL;src:url(file://{FONTS}/IBMPlexSans-500.ttf);font-weight:500}}
@font-face{{font-family:PlexL;src:url(file://{FONTS}/IBMPlexSans-600.ttf);font-weight:600}}
"""

# Machado, Oliveira & Fernandes (2009), severity 1.0; SVG filters run in linearRGB by default.
CVD = {
    "protan": "0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0",
    "deutan": "0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0",
    "tritan": "1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0",
    "gray": "0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0",
}
CVD_DEFS = "<svg width='0' height='0' style='position:absolute'><defs>" + "".join(
    f"<filter id='{k}'><feColorMatrix type='matrix' values='{v}'/></filter>" for k, v in CVD.items()) + "</defs></svg>"

# Generic neighbours for the home-screen mockup: invented icons, no real brands.
NEIGHBOURS = [
    ("الطقس", "#3B82C4", "sun"), ("الملاحظات", "#E9C46A", "lines"), ("الصور", "#F4F1EA", "petals"), ("الساعة", "#1F1F1F", "clock"),
    ("الخرائط", "#5BAA7A", "pin"), ("الموسيقى", "#E04F6B", "note"), ("التقويم", "#FFFFFF", "cal"), ("الرسائل", "#3CC46B", "bubble"),
    ("الكاميرا", "#8A8F98", "lens"), ("البريد", "#2F7FE0", "env"), ("الكتب", "#F08A3C", "book"), ("الإعدادات", "#9AA0A6", "gear0"),
    ("المحفظة", "#222222", "cards"), ("الحاسبة", "#F59E0B", "grid"), ("اللياقة", "#111827", "bars"),
]


def glyph(kind, bg):
    fg = "#fff" if bg not in ("#F4F1EA", "#FFFFFF", "#E9C46A") else "#333"
    g = {
        "sun": f'<circle cx="50" cy="50" r="16" fill="#FFD25A"/><circle cx="66" cy="62" r="14" fill="#fff" opacity=".95"/>',
        "lines": f'<rect x="26" y="30" width="48" height="6" rx="3" fill="{fg}"/><rect x="26" y="47" width="48" height="6" rx="3" fill="{fg}" opacity=".6"/><rect x="26" y="64" width="30" height="6" rx="3" fill="{fg}" opacity=".6"/>',
        "petals": "".join(f'<ellipse cx="50" cy="34" rx="8" ry="15" fill="{c}" opacity=".85" transform="rotate({a} 50 50)"/>' for a, c in zip(range(0, 360, 60), ["#F28B50", "#F6C243", "#7CC36E", "#4FB0E5", "#8A6FE0", "#E66A9A"])),
        "clock": f'<circle cx="50" cy="50" r="28" fill="#fff"/><path d="M50 50 V32 M50 50 L62 58" stroke="#111" stroke-width="4" stroke-linecap="round"/>',
        "pin": f'<path d="M50 24 C36 24 30 34 30 42 C30 56 50 76 50 76 C50 76 70 56 70 42 C70 34 64 24 50 24 Z" fill="#fff"/><circle cx="50" cy="42" r="7" fill="{bg}"/>',
        "note": f'<path d="M42 66 V32 L66 28 V60" fill="none" stroke="#fff" stroke-width="5"/><circle cx="37" cy="66" r="7" fill="#fff"/><circle cx="61" cy="61" r="7" fill="#fff"/>',
        "cal": f'<rect x="24" y="24" width="52" height="14" fill="#E5484D"/><text x="50" y="72" font-family="PlexL" font-weight="500" font-size="30" text-anchor="middle" fill="#222">21</text>',
        "bubble": f'<ellipse cx="50" cy="48" rx="26" ry="20" fill="#fff"/><path d="M34 62 L30 74 L44 66 Z" fill="#fff"/>',
        "lens": f'<rect x="24" y="34" width="52" height="34" rx="8" fill="#2A2D33"/><circle cx="50" cy="51" r="11" fill="#5B6270" stroke="#fff" stroke-width="3"/>',
        "env": f'<rect x="24" y="32" width="52" height="36" rx="5" fill="#fff"/><path d="M26 35 L50 54 L74 35" fill="none" stroke="{bg}" stroke-width="4"/>',
        "book": f'<path d="M50 34 C42 28 30 28 24 30 V70 C30 68 42 68 50 74 C58 68 70 68 76 70 V30 C70 28 58 28 50 34 Z" fill="#fff"/>',
        "gear0": f'<circle cx="50" cy="50" r="20" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="7 4"/><circle cx="50" cy="50" r="7" fill="#fff"/>',
        "cards": f'<rect x="24" y="30" width="52" height="16" rx="4" fill="#4C8BF5"/><rect x="24" y="42" width="52" height="16" rx="4" fill="#F5B83D"/><rect x="24" y="54" width="52" height="16" rx="4" fill="#E95E5E"/>',
        "grid": "".join(f'<circle cx="{34 + 16 * (i % 3)}" cy="{34 + 16 * (i // 3)}" r="5.5" fill="#fff"/>' for i in range(9)),
        "bars": "".join(f'<rect x="{28 + 14 * i}" y="{70 - h}" width="9" height="{h}" rx="4" fill="{c}"/>' for i, (h, c) in enumerate([(22, "#F43F5E"), (36, "#A3E635"), (28, "#22D3EE"), (40, "#F43F5E")])),
    }[kind]
    return f'<svg viewBox="0 0 100 100" width="100%" height="100%"><rect width="100" height="100" fill="{bg}"/>{g}</svg>'


def phone(screen_html, bg):
    return f"""<div class="phone"><div class="scr" style="background:{bg}">
<div class="sb"><span>9:41</span><span class="isl"></span><span class="bat"></span></div>{screen_html}</div></div>"""


PHONE_CSS = """
.phone{width:390px;height:844px;border-radius:58px;background:#05070b;padding:12px;box-shadow:0 0 0 2px #2a3140 inset,0 30px 60px rgba(0,0,0,.45);box-sizing:content-box}
.scr{width:390px;height:844px;border-radius:47px;overflow:hidden;position:relative}
.sb{height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 34px;font:600 16px PlexL;color:#fff;direction:ltr}
.isl{width:120px;height:34px;border-radius:20px;background:#000;position:absolute;left:135px;top:11px}
.bat{width:26px;height:12px;border-radius:4px;border:1.5px solid rgba(255,255,255,.8);box-sizing:border-box}
"""


def home_screen(key, light=False):
    wall = ("radial-gradient(120% 70% at 80% 10%, #d8e1ea 0%, #eef0ef 45%, #e9e4da 100%)" if light else
            "radial-gradient(120% 80% at 20% 0%, #2a3550 0%, #121a2b 45%, #0a0f19 100%)")
    lab = "#1d2433" if light else "#fff"
    ic = lambda inner, name, mine=False: (
        f'<div class="app"><div class="ico{" mine" if mine else ""}">{inner}</div><div class="lbl" style="color:{lab}">{name}</div></div>')
    cells = []
    order = NEIGHBOURS[:5] + [None] + NEIGHBOURS[5:15]
    for item in order:
        if item is None:
            cells.append(ic(icon_svg(key, 60, shape="square"), "MIND RESET", True))
        else:
            cells.append(ic(glyph(item[2], item[1]), item[0]))
    dock = "".join(f'<div class="ico">{glyph(k, c)}</div>' for _, c, k in [NEIGHBOURS[7], NEIGHBOURS[9], NEIGHBOURS[8], NEIGHBOURS[5]])
    html = f"""<div style="position:absolute;inset:0;background:{wall}"></div>
<div class="grid" dir="rtl">{"".join(cells)}</div>
<div class="dots"><i></i><i class="on"></i><i></i></div>
<div class="dock">{dock}</div>"""
    css = f"""
.grid{{position:absolute;top:70px;left:22px;right:22px;display:grid;grid-template-columns:repeat(4,1fr);row-gap:26px;justify-items:center}}
.app{{width:76px;display:flex;flex-direction:column;align-items:center;gap:6px}}
.ico{{width:62px;height:62px;border-radius:14px;overflow:hidden;clip-path:path('{squircle_path(62)}')}}
.ico svg{{display:block;width:62px;height:62px}}
.lbl{{font:500 11.5px Plex;white-space:nowrap;letter-spacing:.01em}}
.dots{{position:absolute;bottom:126px;left:0;right:0;display:flex;justify-content:center;gap:8px}}
.dots i{{width:7px;height:7px;border-radius:50%;background:{"rgba(0,0,0,.25)" if light else "rgba(255,255,255,.35)"}}} .dots i.on{{background:{lab}}}
.dock{{position:absolute;bottom:20px;left:14px;right:14px;height:92px;border-radius:32px;background:{"rgba(255,255,255,.45)" if light else "rgba(255,255,255,.12)"};
backdrop-filter:blur(20px);display:flex;justify-content:space-around;align-items:center;padding:0 10px}}
"""
    return phone(html, "#000"), css


def splash(key):
    D = DIRS[key]
    g, w, h = lockup_h(key, height=120)
    sym = D["symbol"]()
    html = f"""<div style="position:absolute;inset:0;background:{INK}"></div>
<div style="position:absolute;left:0;right:0;top:300px;display:flex;justify-content:center">
<svg viewBox="0 0 100 100" width="132" height="132">{sym}</svg></div>
<div style="position:absolute;left:0;right:0;bottom:118px;display:flex;flex-direction:column;align-items:center;gap:14px">
{wordmark_block(key)}</div>
<div style="position:absolute;left:0;right:0;bottom:44px;text-align:center;font:400 12px Plex;color:rgba(245,242,233,.6)" dir="rtl">اضغط للتخطّي</div>"""
    return phone(html, INK), ""


def wordmark_block(key):
    from marks import tagline, wordmark
    stacked = DIRS[key].get("wm", key) == "C"
    wm, ww, wh = wordmark(key, PEARL, size=30 if stacked else 34)
    tg, tw, th = tagline(key, PEARL, fit=ww) if stacked else tagline(key, PEARL, size=21)
    return (f'<svg width="{ww:.0f}" height="{wh:.0f}" viewBox="0 0 {ww:.2f} {wh:.2f}" style="overflow:visible">{wm}</svg>'
            f'<svg width="{tw:.0f}" height="{th:.0f}" viewBox="0 0 {tw:.2f} {th:.2f}" style="overflow:visible;opacity:.8">{tg}</svg>')


def page(body, css, w, h, bg="#070B12"):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
html,body{{margin:0;width:{w}px;height:{h}px;background:{bg};color:#E6EAF2;font-family:Plex}}
{PHONE_CSS}{css}</style></head><body>{CVD_DEFS}{body}</body></html>"""


def write(name, html):
    p = os.path.join(OUT, ".src", name)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(html)
    return p


# ── Boards ──────────────────────────────────────────────────────────────────
def board(key, home_png, splash_png):
    D = DIRS[key]
    gd, wd, hd = lockup_h(key, height=150)
    gl, wl, hl = lockup_h(key, fg=INK, sym=D["light"](), height=150)
    cw = D.get("chip_w", 118)
    sw = "".join(f'<div class="sw"><div class="chip" style="background:{c};width:{cw}px"></div><b>{n}</b><span>{c}</span></div>'
                 for n, c in D["colors"] + [("Deep Navy" if cw > 80 else "Navy", INK)])
    sizes = "".join(f'<div class="sz"><div style="width:{s}px;height:{s}px">{icon_svg(key, s)}</div><span>{s}</span></div>' for s in (120, 60, 40, 29, 20))
    css = """
.b{display:grid;grid-template-columns:520px 1fr 1fr;grid-template-rows:470px 600px;gap:18px;padding:26px;box-sizing:border-box;height:100%}
.p{background:#0E1624;border-radius:20px;position:relative;overflow:hidden}
.lab{position:absolute;top:20px;right:24px;font:500 14px Plex;color:#8e99ad;letter-spacing:.02em}
.labl{position:absolute;top:20px;left:24px;font:500 13px PlexL;color:#8e99ad;letter-spacing:.08em}
.cover{display:flex;flex-direction:column;align-items:center;justify-content:center}
.cover h1{font:700 40px Plex;margin:26px 0 0;color:#F5F2E9}
.cover h2{font:400 17px PlexL;margin:6px 0 0;color:#a8b2c4;letter-spacing:.14em;text-transform:uppercase}
.big{position:absolute;bottom:20px;left:24px;font:700 120px PlexL;color:rgba(245,242,233,.06);line-height:1}
.lk{grid-column:2/4;display:grid;grid-template-rows:1fr 1fr;padding:0}
.lk>div{display:flex;align-items:center;justify-content:center;position:relative}
.idea{padding:64px 34px 30px;direction:rtl}
.idea p{font:400 17.5px/1.85 Plex;color:#d6dce8;margin:0 0 22px}
.mood{font:600 15px Plex;color:#F5F2E9;margin-bottom:22px}
.sws{display:flex;gap:14px;margin-bottom:24px;direction:ltr}
.sw{display:flex;flex-direction:column;gap:4px;font:500 12px PlexL;color:#a8b2c4}
.sw b{font:600 13px PlexL;color:#E6EAF2}
.chip{width:118px;height:64px;border-radius:12px;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset}
.sizes{display:flex;gap:16px;align-items:flex-end;direction:ltr;background:#3A4459;border-radius:14px;padding:14px 18px;width:max-content}
.sz{display:flex;flex-direction:column;align-items:center;gap:6px;font:500 11px PlexL;color:#cfd6e4}
.mk{display:flex;align-items:center;justify-content:center;padding-top:30px}
.mk img{height:540px}
"""
    body = f"""<div class="b">
<div class="p cover"><span class="labl">DIRECTION {key}</span><svg viewBox="0 0 100 100" width="250" height="250">{D["symbol"]()}</svg>
<h1>{D["ar"]}</h1><h2>{D["en"]}</h2></div>
<div class="p lk"><div style="background:{INK}"><span class="lab">الشعار الأفقي · الداكن</span><svg width="{wd:.0f}" height="{hd:.0f}" viewBox="0 0 {wd:.2f} {hd:.2f}">{gd}</svg></div>
<div style="background:{PAPER}"><span class="lab" style="color:#6b7383">الفاتح</span><svg width="{wl:.0f}" height="{hl:.0f}" viewBox="0 0 {wl:.2f} {hl:.2f}">{gl}</svg></div></div>
<div class="p idea"><span class="lab">الفكرة</span><div class="mood">{D["mood_ar"]}</div><p>{D["idea_ar"]}</p>
<div class="sws">{sw}</div><div class="sizes">{sizes}</div></div>
<div class="p mk"><span class="lab">الأيقونة على الشاشة الرئيسية</span><img src="file://{home_png}"></div>
<div class="p mk"><span class="lab">شاشة البداية</span><img src="file://{splash_png}"></div>
</div>"""
    return page(body, css, 1600, 1140)


def tests(key):
    D = DIRS[key]
    sizes = [1024, 180, 120, 60, 40, 29, 20]
    row_sizes = "".join(
        f'<div class="t"><div class="box" style="width:{min(s, 240)}px;height:{min(s, 240)}px">{icon_svg(key, min(s, 240))}</div>'
        f'<span>{s}px{" (مصغّرة للعرض)" if s > 240 else ""}</span></div>' for s in sizes)
    sq = squircle_path(100)
    masks = [
        ("iOS", f"path('{squircle_path(150)}')"),
        ("دائرة", "circle(50%)"),
        ("قطرة", "inset(0 round 50% 50% 12% 50%)"),
        ("مربع مدوّر", "inset(0 round 22%)"),
    ]
    row_masks = "".join(f'<div class="t"><div class="box" style="width:150px;height:150px;clip-path:{m}">{icon_svg(key, 150, shape="square")}</div><span>{n}</span></div>' for n, m in masks)
    # Adaptive icon: 108 dp layer with the 66 dp safe circle and the 72 dp visible viewport drawn on top.
    adaptive = (f'<div class="t"><div class="box" style="width:216px;height:216px;position:relative">{icon_svg(key, 216, shape="square", scale=0.64 * 72 / 108)}'
                f'<svg viewBox="0 0 108 108" width="216" height="216" style="position:absolute;inset:0">'
                f'<rect x="18" y="18" width="72" height="72" fill="none" stroke="#FCBE54" stroke-width=".6" stroke-dasharray="2 2"/>'
                f'<circle cx="54" cy="54" r="33" fill="none" stroke="#FF6B6B" stroke-width=".7"/></svg></div>'
                f'<span>Adaptive <bdi>108dp</bdi> · الآمنة <bdi>66dp</bdi> (أحمر) · الظاهرة <bdi>72dp</bdi> (أصفر)</span></div>')
    themed = [
        ("Android 13 · فاتح", "#DDE6F3", "#1D3A5F"), ("Android 13 · داكن", "#1F2A37", "#BFD3EA"),
        ("iOS 18 · ملوّنة", "#2B2B2B", "#E8C46A"),
    ]
    row_mono = "".join(f'<div class="t"><div class="box" style="width:120px;height:120px">{icon_svg(key, 120, bg=b, mono=f)}</div><span>{n}</span></div>' for n, b, f in themed)
    row_mono += f'<div class="t"><div class="box" style="width:120px;height:120px">{icon_svg(key, 120, bg="#ffffff", mono="#000000")}</div><span>أسود على أبيض</span></div>'
    row_mono += f'<div class="t"><div class="box" style="width:120px;height:120px">{icon_svg(key, 120, bg="#000000", mono="#ffffff")}</div><span>أبيض على أسود</span></div>'
    row_cvd = "".join(f'<div class="t"><div class="box" style="width:120px;height:120px;{"filter:url(#" + k + ")" if k else ""}">{icon_svg(key, 120)}</div><span>{n}</span></div>'
                      for k, n in [(None, "رؤية عادية"), ("protan", "Protanopia"), ("deutan", "Deuteranopia"), ("tritan", "Tritanopia"), ("gray", "رمادي")])
    css = """.w{padding:28px 34px;direction:rtl} h1{font:700 26px Plex;margin:0 0 4px;color:#F5F2E9} .sub{font:400 15px Plex;color:#9aa6ba;margin:0 0 18px}
.sec{background:#3A4459;border-radius:16px;padding:16px 20px;margin-bottom:14px} .sec h3{font:600 15px Plex;margin:0 0 12px;color:#cfd6e4}
.row{display:flex;gap:26px;align-items:flex-end;flex-wrap:wrap;direction:ltr} .t{display:flex;flex-direction:column;align-items:center;gap:8px;font:500 12px Plex;color:#9aa6ba}
.box svg{display:block}"""
    body = f"""<div class="w"><h1>الاتجاه {key} · {D["ar"]}: اختبارات قبل الاعتماد</h1>
<p class="sub">كل الأيقونات هنا بحجمها الفعلي بالبكسل (عدا 1024 مصغّرة للعرض). المحاكاة: Machado وآخرون 2009 بشدة كاملة.</p>
<div class="sec"><h3>المقاسات: 1024 · 180 · 120 · 60 · 40 · 29 · 20</h3><div class="row">{row_sizes}</div></div>
<div class="sec"><h3>الأقنعة والأيقونة المتكيّفة</h3><div class="row">{row_masks}{adaptive}</div></div>
<div class="sec"><h3>أحادية اللون (أيقونات الثيم) والأبيض والأسود</h3><div class="row">{row_mono}</div></div>
<div class="sec"><h3>عمى الألوان والرمادي</h3><div class="row">{row_cvd}</div></div></div>"""
    return page(body, css, 1600, 1260)


def overview(keys="ABC", recommend="A"):
    cols = []
    for k in keys:
        D = DIRS[k]
        g, w, h = lockup_h(k, height=96)
        rec = '<div class="rec">التوصية</div>' if k == recommend else ""
        sw = "".join(f'<i style="background:{c}"></i>' for _, c in D["colors"])
        cols.append(f"""<div class="col{' on' if k == recommend else ''}">{rec}<div class="k">{k}</div>
<svg viewBox="0 0 100 100" width="190" height="190">{D["symbol"]()}</svg>
<h2>{D["ar"]}</h2><h3>{D["en"]}</h3><div class="sw">{sw}</div>
<div class="lk"><svg width="{w:.0f}" height="{h:.0f}" viewBox="0 0 {w:.2f} {h:.2f}">{g}</svg></div>
<div class="ics">{icon_svg(k, 96)}{icon_svg(k, 60)}{icon_svg(k, 29)}</div><p>{D["mood_ar"]}</p>
<div class="pc"><div><b>+</b> {D["pro_ar"]}</div><div><b>−</b> {D["con_ar"]}</div></div></div>""")
    css = """.o{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding:30px;direction:rtl;height:100%;box-sizing:border-box}
.col{background:#0E1624;border-radius:22px;display:flex;flex-direction:column;align-items:center;padding:40px 24px 26px;position:relative;border:2px solid transparent}
.col.on{border-color:#37D8C9}
.k{position:absolute;top:18px;left:22px;font:600 15px PlexL;color:#6f7b90;letter-spacing:.1em}
.rec{position:absolute;top:16px;right:18px;background:#37D8C9;color:#0E1624;font:600 14px Plex;padding:4px 14px;border-radius:999px}
h2{font:700 30px Plex;margin:22px 0 0;color:#F5F2E9} h3{font:400 15px PlexL;margin:4px 0 14px;color:#9aa6ba;letter-spacing:.12em;text-transform:uppercase}
.sw{display:flex;gap:8px;margin-bottom:24px} .sw i{width:34px;height:34px;border-radius:50%;box-shadow:0 0 0 1px rgba(255,255,255,.1) inset}
.lk{height:100px;display:flex;align-items:center;margin-bottom:24px;direction:ltr}
.ics{display:flex;gap:18px;align-items:flex-end;direction:ltr;margin-bottom:16px;background:#3A4459;border-radius:14px;padding:12px 16px} p{font:500 16px Plex;color:#cfd6e4;margin:0}
.pc{margin-top:18px;display:flex;flex-direction:column;gap:8px;font:400 14.5px/1.7 Plex;color:#b8c1d1;width:100%} .pc b{color:#F5F2E9;font-weight:700}"""
    return page(f'<div class="o">{"".join(cols)}</div>', css, 1600, 900)


def render(jobs):
    jf = os.path.join(OUT, ".src", "jobs.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)


if __name__ == "__main__":
    jobs = []
    for k, D in DIRS.items():
        d = os.path.join(OUT, f"{k}-{D['slug']}")
        os.makedirs(d, exist_ok=True)
        # symbol and icon sources (paths only)
        open(os.path.join(d, "symbol.svg"), "w").write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">{D["symbol"]()}</svg>')
        open(os.path.join(d, "icon-1024.svg"), "w").write(icon_svg(k, 1024, shape="square"))
        g, w, h = lockup_h(k, height=200)
        open(os.path.join(d, "lockup-horizontal.svg"), "w").write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" height="{h:.0f}"><rect width="100%" height="100%" fill="{INK}"/>{g}</svg>')
        hs, hcss = home_screen(k)
        sp, scss = splash(k)
        hp = write(f"{k}-home.html", page(f'<div style="padding:14px">{hs}</div>', hcss, 442, 896, bg="transparent"))
        spp = write(f"{k}-splash.html", page(f'<div style="padding:14px">{sp}</div>', scss, 442, 896, bg="transparent"))
        home_png, splash_png = os.path.join(d, "mockup-home-screen.png"), os.path.join(d, "mockup-splash.png")
        jobs += [{"in": hp, "out": home_png, "w": 442, "h": 896, "scale": 2, "transparent": True},
                 {"in": spp, "out": splash_png, "w": 442, "h": 896, "scale": 2, "transparent": True}]
        jobs.append({"in": write(f"{k}-board.html", board(k, home_png, splash_png)), "out": os.path.join(d, "board.png"), "w": 1600, "h": 1140, "scale": 1})
        jobs.append({"in": write(f"{k}-tests.html", tests(k)), "out": os.path.join(d, "tests.png"), "w": 1600, "h": 1260, "scale": 1})
    jobs.append({"in": write("overview.html", overview("ABC", "A")), "out": os.path.join(OUT, "overview.png"), "w": 1600, "h": 900, "scale": 1})
    jobs.append({"in": write("overview-brain.html", overview("DEF", "D")), "out": os.path.join(OUT, "overview-brain.png"), "w": 1600, "h": 900, "scale": 1})
    jobs.append({"in": write("overview-brain-2.html", overview("GHI", "G")), "out": os.path.join(OUT, "overview-brain-2.png"), "w": 1600, "h": 900, "scale": 1})
    render(jobs)
    print("ok")
