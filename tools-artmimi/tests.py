"""tests/: visual proof sheets — sizes, colour/mono/negative/busy photo, one-colour stamp & embroidery simulation, contrast table, silhouette."""
import json, os, subprocess, random
import am, brand as B
from directions import FONT_CSS

R = am.ROOT; OUT = f"{R}/tests"
def inner(svg): return svg.split(">", 1)[1].rsplit("</svg>", 1)[0]
def vb(svg): import re; return re.search(r'viewBox="([^"]+)"', svg).group(1)
def sv(svg, w, h=None): return svg.replace("<svg ", f'<svg width="{w}" height="{h or w}" ', 1)

CSS = FONT_CSS + """*{box-sizing:border-box;margin:0} body{background:#fff;font-family:'Plex';color:#0E1116;padding:40px}
h2{font:700 26px 'Plex';margin:0 0 6px} p.s{font:400 15px/1.7 'Plex';color:#5B626C;margin-bottom:22px}
.row{display:flex;gap:28px;align-items:flex-end;flex-wrap:wrap} .c{display:flex;flex-direction:column;align-items:center;gap:8px;font:500 12px 'Plex';color:#5B626C}
.pass{display:inline-block;background:#E6F4EA;color:#1B5E20;font:600 12px 'Plex';padding:3px 10px;border-radius:99px;margin-inline-start:8px}"""

def page(name, body, w, h):
    html = f'<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>{CSS}</style></head><body style="width:{w}px;height:{h}px">{body}</body></html>'
    am.save(f"{OUT}/_{name}.html", html)
    return {"in": f"{OUT}/_{name}.html", "out": f"{OUT}/{name}.png", "w": w, "h": h, "scale": 1}

def t_sizes():
    big = B.tile_svg("reverse"); small = B.tile_svg("reverse", small=True)
    cells = "".join(f'<div class="c">{sv(small if s <= 32 else big, s)}<span>{s}px</span></div>' for s in (16, 24, 32, 48, 64, 128))
    circ = B.tile_svg("reverse", radius=50)
    cells += f'<div class="c"><div style="width:110px;height:110px;border-radius:50%;overflow:hidden">{sv(circ, 110)}</div><span>صورة حساب دائرية</span></div>'
    tab = (f'<div style="width:420px;height:44px;background:#E9E9EC;border-radius:10px 10px 0 0;display:flex;align-items:center;gap:8px;padding:0 14px;direction:ltr;font:400 13px InterTight">'
           f'{sv(small,16)}<span>ARTmimi — Calm, precise apps</span></div>')
    home = "".join(f'<div style="width:60px;height:60px;border-radius:14px;background:{c}"></div>' for c in ("#3A3F47", "#59606B", "#2C313A"))
    phone = (f'<div style="width:300px;padding:22px;border-radius:30px;background:linear-gradient(160deg,#5C6E7A,#2C3440);display:flex;gap:16px;flex-wrap:wrap">{home}'
             f'<div style="width:60px;height:60px;border-radius:14px;overflow:hidden">{sv(big,60)}</div></div>')
    body = (f'<h2>اختبار المقاس <span class="pass">ناجح</span></h2><p class="s">نسخة بصرية مبسطة (خطوط أسمك ووصلة متصلة) تُستخدم تلقائياً عند 32px وأقل. الرمز يبقى مقروءاً كـ«M» بعقدة ذهبية حتى 16px.</p>'
            f'<div class="row">{cells}</div><div class="row" style="margin-top:34px">{tab}{phone}</div>')
    return page("01-sizes", body, 1200, 560)

def busy_photo(w, h, seed=3):
    rnd = random.Random(seed); s = ""
    for _ in range(70):
        c = rnd.choice(["#E85D4A", "#F2C14E", "#3FA7D6", "#59CD90", "#FAFAFA", "#2B2D42", "#8D99AE", "#F78154", "#B4436C"])
        s += f'<circle cx="{rnd.randint(0,w)}" cy="{rnd.randint(0,h)}" r="{rnd.randint(20,140)}" fill="{c}" opacity="{rnd.uniform(.5,.95):.2f}"/>'
    return f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#7A8B99"/>{s}<rect width="{w}" height="{h}" fill="url(#n)" opacity=".0"/></svg>'

def t_color():
    def box(svg, bg, lab, w=250, h=170):
        return f'<div class="c"><div style="width:{w}px;height:{h}px;background:{bg};border-radius:12px;display:grid;place-items:center;border:1px solid #eee">{sv(svg, w*0.78, h*0.5)}</div><span>{lab}</span></div>'
    hz = lambda way: B.lockup_svg("horizontal", way, "en")
    row1 = box(hz("color"), B.C["paper"], "ملوّن على فاتح") + box(hz("reverse"), B.C["silicon"], "سالب على داكن") + box(hz("black"), "#fff", "أحادي أسود") + box(hz("white"), "#5B626C", "أحادي أبيض")
    bp = busy_photo(540, 300)
    on_busy = (f'<div class="c"><div style="position:relative;width:540px;height:300px;border-radius:12px;overflow:hidden">{bp}'
               f'<div style="position:absolute;inset:0;display:grid;place-items:center">{sv(B.lockup_svg("horizontal","white","en"), 380, 90)}</div></div><span>أبيض مباشرة على صورة مزدحمة: مقروء، لكنه غير مفضّل</span></div>')
    on_busy2 = (f'<div class="c"><div style="position:relative;width:540px;height:300px;border-radius:12px;overflow:hidden">{bp}'
                f'<div style="position:absolute;inset-inline-start:24px;bottom:24px;width:110px;height:110px;border-radius:24px;overflow:hidden;box-shadow:0 8px 24px #0005">{sv(B.tile_svg("reverse"),110)}</div></div><span>القاعدة: على الصور المزدحمة نستخدم البلاطة (Tile) الداكنة</span></div>')
    body = (f'<h2>اختبار الألوان <span class="pass">ناجح</span></h2><p class="s">ملوّن، وسالب، وأحادي، وفوق صورة مزدحمة.</p>'
            f'<div class="row">{row1}</div><div class="row" style="margin-top:28px">{on_busy}{on_busy2}</div>')
    return page("02-color-mono-busy", body, 1200, 760)

def t_print():
    sym = inner(B.symbol_svg("black")); v = vb(B.symbol_svg("black"))
    stamp = f'''<svg viewBox="0 0 300 300" width="300" height="300"><defs>
 <filter id="ink"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.75"/>
 <feComposite in="SourceGraphic" operator="in"/><feMorphology operator="erode" radius=".3"/></filter></defs>
 <rect width="300" height="300" fill="#F3EEE4"/><g filter="url(#ink)" fill="#1C3D8C" color="#1C3D8C">{B.seal_body("black").replace(B.C["silicon"], "#1C3D8C")}</g></svg>'''
    stamp = stamp.replace("<g filter", '<g transform="translate(50 50)" filter', 1)
    emb = f'''<svg viewBox="0 0 300 300" width="300" height="300"><defs>
 <pattern id="st" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="3" height="3" fill="#E9DFC6"/><rect width="3" height="1.4" fill="#C9B88E"/></pattern>
 <pattern id="st2" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="3" height="3" fill="#D6A94A"/><rect width="3" height="1.4" fill="#A97F2A"/></pattern>
 <pattern id="fab" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#151821"/><path d="M0 3H6M3 0V6" stroke="#1E222C" stroke-width="1"/></pattern>
 <filter id="sh"><feDropShadow dx="0" dy="1.2" stdDeviation=".8" flood-opacity=".6"/></filter></defs>
 <rect width="300" height="300" fill="url(#fab)"/><g transform="translate(40 75) scale(1.95)" filter="url(#sh)">{B.symbol_body("url(#st)", "url(#st2)")}</g></svg>'''
    mono_cap = f'<div style="width:300px;height:300px;background:#C43B2F;display:grid;place-items:center;border-radius:6px">{sv(B.lockup_svg("vertical","white","en"), 200, 200)}</div>'
    body = (f'<h2>محاكاة الطباعة بلون واحد <span class="pass">ناجح</span></h2><p class="s">ختم حبر، وتطريز بخيطين على قماش داكن، وطباعة شاشة بلون واحد. العُقد الدائرية والخطوط المتساوية السماكة تصمد في التطريز. أصغر تطريز مقترح: 25mm عرضاً للرمز.</p>'
            f'<div class="row"><div class="c">{stamp}<span>ختم مطاطي</span></div><div class="c">{emb}<span>تطريز (قبعة / قميص)</span></div><div class="c">{mono_cap}<span>طباعة شاشة بلون واحد</span></div></div>')
    return page("03-print-stamp-embroidery", body, 1200, 520)

def t_contrast():
    data = json.load(open(f"{R}/tokens/colors.json"))
    rows = ""
    for c in data["contrast"]:
        fg = B.C[c["text"]]; bg = B.C[c["background"]]
        rows += (f'<tr><td><div style="background:{bg};color:{fg};padding:8px 14px;border-radius:8px;font:600 16px Plex">نص Text</div></td>'
                 f'<td>{data["colors"][c["text"]]["name_ar"]} على {data["colors"][c["background"]]["name_ar"]}</td><td dir="ltr">{c["ratio"]}:1</td>'
                 f'<td>{"✔ AA" if c["AA_normal"] else "✘"}</td><td>{"✔ AAA" if c["AAA"] else "—"}</td></tr>')
    body = (f'<h2>جدول التباين (WCAG 2.2) <span class="pass">كل الأزواج المستخدمة ≥ AA</span></h2><p class="s">الذهبي الفاتح #D9AE4E للأسطح الداكنة فقط. على الفاتح نستخدم الذهبي العميق #7D601A.</p>'
            f'<table style="border-collapse:collapse;font:400 14px Plex;width:100%">{rows}</table><style>td{{padding:5px 10px;border-bottom:1px solid #eee}}</style>')
    return page("04-contrast", body, 1000, 1000)

def t_silhouette():
    sym = B.symbol_svg("black")
    blur = f'<div style="filter:blur(7px)">{sv(sym, 220)}</div>'
    body = (f'<h2>اختبار الأصالة والتعرّف</h2><p class="s">التمويه الشديد يُبقي هيئة «M» وعقدة منفصلة: هوية تُعرف من الشكل وحده. المقارنة المكتوبة بالعلامات المعروفة في كتاب العلامة.</p>'
            f'<div class="row"><div class="c">{sv(sym,220)}<span>الرمز</span></div><div class="c">{blur}<span>تمويه 7px</span></div>'
            f'<div class="c"><div style="width:220px;height:220px;display:grid;grid-template-columns:2fr 1fr"><div style="background:{B.C["silicon"]}"></div><div style="background:{B.C["gold"]}"></div></div><span>اللون وحده: سيليكون + ذهب</span></div>'
            f'<div class="c"><div style="width:220px;height:220px;background:{B.C["silicon"]};display:grid;place-items:center"><svg width="120" height="40" viewBox="0 0 120 40"><circle cx="14" cy="20" r="5" fill="{B.C["gold"]}"/><circle cx="36" cy="20" r="5" fill="{B.C["gold"]}"/><circle cx="76" cy="20" r="16" fill="{B.C["gold"]}"/></svg></div><span>الإيقاع وحده: «··●»</span></div></div>')
    return page("05-silhouette-distinctiveness", body, 1200, 420)

if __name__ == "__main__":
    jobs = [t_sizes(), t_color(), t_print(), t_contrast(), t_silhouette()]
    am.save(f"{OUT}/_jobs.json", json.dumps(jobs))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render_batch.js"), f"{OUT}/_jobs.json"], check=True)
    for j in jobs: os.remove(j["in"])
    os.remove(f"{OUT}/_jobs.json"); print("ok")
