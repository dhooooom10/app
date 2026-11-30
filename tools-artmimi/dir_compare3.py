import json, subprocess, os, am
import directions3; from directions2 import D, tile_svg, sym_svg, FONT_CSS; import directions2; OUT=directions2.OUT
rows = []
for k in "GHI":
    d = D[k]; t = tile_svg(k); c = tile_svg(k, 50)
    sizes = "".join(f'<div class="s"><div style="width:{s}px;height:{s}px">{t}</div><span>{s}px</span></div>' for s in (16, 32, 64, 128))
    rows.append(f'<div class="r"><h3>{k} · {d["name_ar"]}</h3>{sizes}<div class="s"><div class="circ">{c}</div><span>صورة دائرية</span></div>'
                f'<div class="s"><div style="width:64px;height:64px;filter:grayscale(1) contrast(1.4)">{t}</div><span>رمادي</span></div></div>')
html = f"""<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;padding:36px;background:#fff;font-family:'Plex';width:1100px}} .r{{display:flex;align-items:flex-end;gap:34px;padding:16px 0;border-bottom:1px solid #eee}}
h3{{width:160px;font:600 22px 'Plex';margin:0}} .s{{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:12px;color:#888}}
.s svg{{width:100%;height:100%;display:block}} .circ{{width:96px;height:96px;border-radius:50%;overflow:hidden}}</style></head>
<body>{''.join(rows)}</body></html>"""
am.save(f"{OUT}/compare_sizes.html", html)
am.save(f"{OUT}/jobs2.json", json.dumps([{"in": f"{OUT}/compare_sizes.html", "out": f"{OUT}/compare_sizes.png", "w": 1100, "h": 600, "scale": 2}]))
subprocess.run(["node", "render_batch.js", f"{OUT}/jobs2.json"], check=True)
