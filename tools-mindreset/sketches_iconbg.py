import os
from marks import DIRS, INK, TEAL, PURPLE, PEARL, still_point, spark_m, into_place, squircle_path
HERE = os.path.dirname(os.path.abspath(__file__))
OPTS = {
  "A": [("navy", INK, still_point()), ("lifted navy", "#18233A", still_point()), ("teal field", TEAL, still_point(INK, INK)),
        ("deep teal", "#0D3B3E", still_point(TEAL, PEARL)), ("pearl field", PEARL, still_point("#0E8A80", INK))],
  "B": [("navy", INK, spark_m()), ("lifted navy", "#18233A", spark_m(ground="#18233A")), ("purple field", PURPLE, spark_m(INK, PEARL, PURPLE)),
        ("deep purple", "#2A1846", spark_m(PURPLE, PEARL, "#2A1846")), ("pearl field", PEARL, spark_m("#6E36C2", INK, PEARL))],
  "C": [("navy", INK, into_place()), ("lifted navy", "#18233A", into_place()), ("teal field", TEAL, into_place(INK, INK)),
        ("purple field", PURPLE, into_place(INK, TEAL)), ("pearl field", PEARL, into_place("#7C3BD0", "#0E8A80"))],
}
def ic(bg, inner, s, k=0.66):
    off = (1-k)/2*100
    return f'<svg viewBox="0 0 100 100" width="{s}" height="{s}"><path d="{squircle_path(100)}" fill="{bg}"/><g transform="translate({off} {off}) scale({k})">{inner}</g></svg>'
rows = []
for k, opts in OPTS.items():
    for wall in ("radial-gradient(120% 80% at 20% 0%, #2a3550, #0a0f19)", "radial-gradient(120% 70% at 80% 10%, #d8e1ea, #e9e4da)"):
        cells = "".join(f'<div class="c">{ic(bg, inner, 64)}{ic(bg, inner, 29)}<span>{n}</span></div>' for n, bg, inner in opts)
        rows.append(f'<div class="r" style="background:{wall}"><b>{k}</b>{cells}</div>')
html = f'<!doctype html><html><body style="margin:0;background:#070b12;font:12px Inter;color:#888"><style>.r{{display:flex;gap:30px;align-items:center;padding:14px 24px}} .c{{display:flex;flex-direction:column;align-items:center;gap:6px;width:110px}} b{{color:#888;font-size:20px;width:20px}}</style>{"".join(rows)}</body></html>'
open(os.path.join(HERE,"sketches","iconbg.html"),"w").write(html)
