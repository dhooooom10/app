"""Download OFL fonts from Google Fonts (full arabic + latin subsets) and save TTF."""
import re, sys, urllib.request, io
from fontTools.ttLib import TTFont
UA = "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.30 (KHTML, like Gecko) Safari/534.30"
FAMS = {"Reem Kufi":[400,500,600,700],"Amiri":[400,700],"Amiri Quran":[400],"El Messiri":[400,600,700],
        "IBM Plex Sans Arabic":[300,400,500,600,700],"IBM Plex Sans":[300,400,500,600],"Noto Kufi Arabic":[400,600,700],
        "Aref Ruqaa":[400,700],"Readex Pro":[300,400,600]}
out = sys.argv[1]
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent":UA})).read()
for fam, ws in FAMS.items():
    q = fam.replace(" ","+") + (":wght@" + ";".join(map(str,ws)) if fam!="Amiri Quran" else "")
    css = get("https://fonts.googleapis.com/css2?family="+q+"&display=swap").decode()
    # without subset param old UA returns one full file per weight
    for blk in re.findall(r"@font-face\s*{[^}]+}", css):
        w = re.search(r"font-weight:\s*(\d+)", blk).group(1)
        url = re.search(r"url\(([^)]+)\)", blk).group(1)
        f = TTFont(io.BytesIO(get(url))); f.flavor=None
        key = 0x61 if fam=="IBM Plex Sans" else 0x0648
        cm = f.getBestCmap()
        if key not in cm or (key==0x61 and 0x0648 in cm): continue
        f.save(f"{out}/{fam.replace(' ','')}-{w}.ttf")
        print(fam, w, len(f.getBestCmap()))
