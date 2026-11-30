"""Download candidate OFL fonts from Google Fonts as TTF (full arabic+latin)."""
import re, sys, urllib.request, io
from fontTools.ttLib import TTFont
UA = "Mozilla/5.0 (Windows NT 6.1) AppleWebKit/534.30 (KHTML, like Gecko) Safari/534.30"
FAMS = {"Readex Pro":[300,400,500,600,700],"Alexandria":[400,500,600,700],"IBM Plex Sans Arabic":[400,500,600,700],
        "Noto Kufi Arabic":[400,500,600,700],"Cairo":[400,600,700],"Inter":[400,500,600,700],"Almarai":[400,700],
        "Noto Sans Arabic":[400,500,600,700],"Tajawal":[400,500,700],"IBM Plex Sans":[400,500,600]}
out = sys.argv[1]
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent":UA})).read()
for fam, ws in FAMS.items():
    q = fam.replace(" ","+") + ":wght@" + ";".join(map(str,ws))
    try:
        css = get("https://fonts.googleapis.com/css2?family="+q+"&display=swap").decode()
    except Exception as e:
        print("FAIL", fam, e); continue
    for blk in re.findall(r"@font-face\s*{[^}]+}", css):
        w = re.search(r"font-weight:\s*(\d+)", blk).group(1)
        url = re.search(r"url\(([^)]+)\)", blk).group(1)
        f = TTFont(io.BytesIO(get(url))); f.flavor=None
        f.save(f"{out}/{fam.replace(' ','')}-{w}.ttf")
