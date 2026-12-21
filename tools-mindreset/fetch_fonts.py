"""Download the OFL fonts used by the MIND RESET identity from the google/fonts repository
and freeze variable fonts into static weights (needed for outlining text with HarfBuzz).

    python3 tools-mindreset/fetch_fonts.py
"""
import os, urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
BASE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
STATIC = {  # family dir -> [(file, out name)]
    "ibmplexsansarabic": [(f"IBMPlexSansArabic-{s}.ttf", f"IBMPlexSansArabic-{w}.ttf")
                          for s, w in [("Light", 300), ("Regular", 400), ("Medium", 500), ("SemiBold", 600), ("Bold", 700)]],
}
VARIABLE = {  # family dir -> (file, stem, weights, extra axes)
    "readexpro": ("ReadexPro%5BHEXP,wght%5D.ttf", "ReadexPro", [300, 400, 500, 600, 700], {"HEXP": 0}),
    "alexandria": ("Alexandria%5Bwght%5D.ttf", "Alexandria", [300, 400, 500, 600, 700, 800], {}),
    "ibmplexsans": ("IBMPlexSans%5Bwdth,wght%5D.ttf", "IBMPlexSans", [300, 400, 500, 600, 700], {"wdth": 100}),
    "manrope": ("Manrope%5Bwght%5D.ttf", "Manrope", [400, 500, 600, 700, 800], {}),
    "sora": ("Sora%5Bwght%5D.ttf", "Sora", [300, 400, 600, 700, 800], {}),
    "outfit": ("Outfit%5Bwght%5D.ttf", "Outfit", [300, 400, 500, 600, 700], {}),
    "spacegrotesk": ("SpaceGrotesk%5Bwght%5D.ttf", "SpaceGrotesk", [400, 500, 700], {}),
}
LICENCES = ["ibmplexsansarabic", "readexpro", "alexandria", "ibmplexsans", "manrope", "sora", "outfit", "spacegrotesk"]


def get(url):
    return urllib.request.urlopen(url).read()


os.makedirs(OUT, exist_ok=True)
for fam, files in STATIC.items():
    for src, name in files:
        open(os.path.join(OUT, name), "wb").write(get(BASE + f"{fam}/{src}"))
        print(name)
for fam, (src, stem, weights, extra) in VARIABLE.items():
    vf_path = os.path.join(OUT, f"_{stem}-VF.ttf")
    open(vf_path, "wb").write(get(BASE + f"{fam}/{src}"))
    for w in weights:
        f = instantiateVariableFont(TTFont(vf_path), {"wght": w, **extra}, updateFontNames=True)
        f.save(os.path.join(OUT, f"{stem}-{w}.ttf"))
        print(f"{stem}-{w}.ttf")
    os.remove(vf_path)
for fam in LICENCES:
    open(os.path.join(OUT, f"OFL-{fam}.txt"), "wb").write(get(BASE + f"{fam}/OFL.txt"))
