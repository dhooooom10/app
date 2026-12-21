import os
from marks import DIRS, lockup_h, wordmark, INK, PAPER, PEARL, NAVY2
HERE = os.path.dirname(os.path.abspath(__file__))
rows = []
for k, D in DIRS.items():
    g, w, h = lockup_h(k, height=160)
    gl, wl, hl = lockup_h(k, fg=INK, sym=D["light"](), height=160)
    rows.append(f'''<div class="r"><div class="p" style="background:{INK}"><svg width="{w}" height="{h}" viewBox="0 0 {w} {h}">{g}</svg></div>
    <div class="p" style="background:{PAPER}"><svg width="{wl}" height="{hl}" viewBox="0 0 {wl} {hl}">{gl}</svg></div></div>''')
html = f'<!doctype html><html><body style="margin:0;background:#070b12;padding:20px;font-family:Inter"><style>.r{{display:flex;gap:16px;margin-bottom:16px}}.p{{flex:1;display:flex;align-items:center;justify-content:center;height:260px;border-radius:14px}}</style>{"".join(rows)}</body></html>'
open(os.path.join(HERE, "sketches", "lockups.html"), "w").write(html)
