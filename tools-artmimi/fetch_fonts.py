"""Fetch OFL fonts as TTF from Google Fonts CSS API (old UA -> truetype)."""
import re, sys, io, urllib.request
from fontTools.ttLib import TTFont
UA = "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.30 (KHTML, like Gecko) Safari/534.30"
Q = {
 "Readex Pro": "wght@300;400;500;600;700",
 "Alexandria": "wght@300;400;500;600;700;800",
 "IBM Plex Sans Arabic": "wght@300;400;500;600;700",
 "Noto Kufi Arabic": "wght@400;600;700;800",
 "Noto Naskh Arabic": "wght@400;500;600;700",
 "Inter Tight": "wght@300;400;500;600;700;800",
 "Instrument Serif": "ital@0;1",
 "Manrope": "wght@300;400;500;600;700;800",
 "Fraunces": "ital,wght@0,300;0,400;0,600;1,300;1,400",
 "Syne": "wght@400;600;700;800",
 "El Messiri": "wght@400;500;600;700",
 "Rubik": "wght@300;400;500;600;700",
}
out = sys.argv[1]
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA})).read()
for fam, q in Q.items():
    css = get("https://fonts.googleapis.com/css2?family=" + fam.replace(" ", "+") + ":" + q).decode()
    seen = {}
    for blk in re.findall(r"@font-face\s*{[^}]+}", css):
        w = re.search(r"font-weight:\s*(\d+)", blk).group(1)
        it = "i" if "italic" in re.search(r"font-style:\s*(\w+)", blk).group(1) else ""
        url = re.search(r"url\(([^)]+)\)", blk).group(1)
        f = TTFont(io.BytesIO(get(url))); n = len(f.getBestCmap())
        key = f"{fam.replace(' ','')}-{w}{it}"
        if seen.get(key, 0) >= n: continue
        seen[key] = n; f.flavor = None; f.save(f"{out}/{key}.ttf")
    print(fam, sorted(seen))
