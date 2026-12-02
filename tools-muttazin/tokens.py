"""Design tokens for «متّزن»: colors.json, tokens.css, typography.json, chart-palette.json and the
WCAG contrast table (tests/contrast.json). One source → every format.

python3 tools-muttazin/tokens.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from brand import BRAND, ROOT  # noqa: E402

OUT = os.path.join(ROOT, "tokens")

# ------------------------------------------------------------------ colour roles
# name: (arabic name, light, dark, usage)
NEUTRAL = {
    "bg":          ("الخلفية",          "#F7F5F0", "#0C0F16", "خلفية الشاشة"),
    "surface":     ("السطح",            "#FFFFFF", "#161B26", "البطاقات والقوائم"),
    "surface-2":   ("السطح الثانوي",    "#EFECE6", "#1F2533", "المسارات، الحقول، الخلفيات الفرعية"),
    "border":      ("الحد",             "#E2DED6", "#2A3142", "الفواصل وحدود البطاقات"),
    "text":        ("النص",             "#0C0F16", "#F3F1EC", "العناوين والمبالغ والنص الأساسي"),
    "text-2":      ("النص الثانوي",     "#4A5061", "#B9BECB", "الوصف والتواريخ"),
    "text-3":      ("النص الخافت",      "#646A7B", "#8E94A4", "التلميحات (AA للنص ≥ 14px عريض أو 18px)"),
}
BRANDROLE = {
    "brand-gold":  ("ذهب الرمل",        "#EFAA3F", "#FFC864", "بلاطة الدخل، لمسات الإنجاز، نقطة النون — للأشكال لا للنص"),
    "brand-turq":  ("فيروز البحر الأحمر", "#2AA3C2", "#6FDCE3", "بلاطة الصرف، التركيز — للأشكال لا للنص"),
    "brand-night": ("حبر الليل",        "#0C0F16", "#0C0F16", "أرضية الأيقونة وشاشة البداية والوضع الداكن"),
    "brand-ivory": ("عاجي",             "#FFF8EC", "#FFF8EC", "التقاطع على الداكن"),
    "gold-text":   ("ذهبي للنص",        "#8A5300", "#FFC864", "نص بلون الذهب (روابط الإنجاز، شارات)"),
    "turq-text":   ("فيروزي للنص",      "#0A6580", "#6FDCE3", "روابط وأزرار نصية"),
    "on-brand":    ("نص على الأرضية الداكنة", "#FFF8EC", "#FFF8EC", "النص فوق حبر الليل"),
}
SEMANTIC = {
    "income":      ("دخل",              "#0B7653", "#4ED3A3", "مع + وسهم داخل؛ لا يعتمد على اللون وحده"),
    "expense":     ("صرف",              "#0C0F16", "#F3F1EC", "لون النص نفسه مع −؛ الصرف ليس خطأ"),
    "warning":     ("قارب الحد",        "#965400", "#FFB547", "من 80% من ميزانية الفئة، مع أيقونة ساعة"),
    "over":        ("تجاوز الميزانية",   "#B0392B", "#FF8B7E", "بعد 100%: مرجاني هادئ لا أحمر صارخ، مع أيقونة ونص"),
    "success":     ("نجاح الهدف",       "#0B7653", "#4ED3A3", "اكتمال هدف الادخار، مع شارة ذهبية"),
    "info":        ("معلومة",           "#0A6580", "#6FDCE3", "تلميحات ونصائح"),
}
# backgrounds for semantic chips (tinted)
CHIPS = {
    "income-bg":   ("#E3F4EC", "#123227"),
    "warning-bg":  ("#FCEFD9", "#33270F"),
    "over-bg":     ("#FBE6E2", "#3A1E1C"),
    "info-bg":     ("#E1F1F6", "#0F2B33"),
}

# categorical chart palette — validated with the dataviz skill's validator (adjacent pairs, CVD ΔE ≥ 8)
CHART = [
    ("housing",       "سكن",               "#257DE0", "#338CED"),
    ("food",          "طعام وبقالة",       "#F47230", "#E76624"),
    ("transport",     "مواصلات",           "#00B894", "#00A888"),
    ("bills",         "فواتير",            "#F2A600", "#D28E05"),
    ("shopping",      "تسوق",              "#EE7FAC", "#E24D8B"),
    ("health",        "صحة",               "#008A17", "#0AAC23"),
    ("entertainment", "ترفيه",             "#6A4CE2", "#9887EF"),
    ("other",         "أخرى",              "#EC4647", "#EB6263"),
]


# ------------------------------------------------------------------ contrast
def _lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def lum(h):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def contrast_table():
    rows = []
    texts = {k: v for k, v in {**NEUTRAL, **SEMANTIC, **BRANDROLE}.items()
             if k in ("text", "text-2", "text-3", "income", "expense", "warning", "over", "success", "info", "gold-text", "turq-text")}
    for mode, idx in (("light", 1), ("dark", 2)):
        bgs = {"bg": NEUTRAL["bg"][idx], "surface": NEUTRAL["surface"][idx], "surface-2": NEUTRAL["surface-2"][idx]}
        for tk, tv in texts.items():
            for bk, bv in bgs.items():
                r = contrast(tv[idx], bv)
                need = 3.0 if tk == "text-3" else 4.5
                rows.append(dict(mode=mode, text=tk, text_hex=tv[idx], bg=bk, bg_hex=bv, ratio=round(r, 2),
                                 aa_normal=r >= 4.5, aa_large=r >= 3.0, required=need, ok=r >= need))
        for ck, (cl, cd) in CHIPS.items():
            fg = {"income-bg": "income", "warning-bg": "warning", "over-bg": "over", "info-bg": "info"}[ck]
            v = SEMANTIC[fg][idx]
            c = cl if mode == "light" else cd
            r = contrast(v, c)
            rows.append(dict(mode=mode, text=fg, text_hex=v, bg=ck, bg_hex=c, ratio=round(r, 2), aa_normal=r >= 4.5,
                             aa_large=r >= 3.0, required=4.5, ok=r >= 4.5))
    # brand fixed pairs
    for t, b_, need in ((BRAND["ivory"], BRAND["night"], 4.5), (BRAND["night"], BRAND["gold"], 4.5), (BRAND["night"], BRAND["turq-hi"], 4.5)):
        r = contrast(t, b_)
        rows.append(dict(mode="brand", text=t, text_hex=t, bg=b_, bg_hex=b_, ratio=round(r, 2), aa_normal=r >= 4.5,
                         aa_large=r >= 3, required=need, ok=r >= need))
    return rows


# ------------------------------------------------------------------ typography
TYPE = {
    "families": {
        "arabic": {"name": "Noto Kufi Arabic", "license": "SIL OFL 1.1", "source": "github.com/google/fonts/ofl/notokufiarabic",
                   "why": "الخط الوحيد المفحوص الذي يجعل الأرقام العربية 0123 والهندية ٠١٢٣ مجدولة افتراضياً"},
        "latin": {"name": "Inter", "license": "SIL OFL 1.1", "source": "github.com/google/fonts/ofl/inter",
                  "why": "أرقام مجدولة عبر tnum، ومتوازن مع الكوفي في الارتفاع والوزن"},
        "wordmark-arabic": {"name": "Readex Pro (معدّل، محوّل إلى مسارات)", "license": "SIL OFL 1.1"},
        "wordmark-latin": {"name": "Inter (محوّل إلى مسارات)", "license": "SIL OFL 1.1"},
    },
    "stack": "'Noto Kufi Arabic', 'Inter', system-ui, sans-serif",
    "numeric": {"font-feature-settings": "'tnum' 1, 'lnum' 1", "default-digits": "latn (0123)", "option": "arab (٠١٢٣)"},
    "scale": [
        # name, size px, line-height, weight, usage
        {"name": "display-amount", "size": 40, "line": 48, "weight": 700, "use": "الرصيد في الشاشة الرئيسية"},
        {"name": "title-1", "size": 28, "line": 40, "weight": 700, "use": "عناوين الشاشات"},
        {"name": "title-2", "size": 22, "line": 32, "weight": 700, "use": "عناوين الأقسام"},
        {"name": "headline", "size": 17, "line": 28, "weight": 600, "use": "عناوين البطاقات، أسماء العمليات"},
        {"name": "body", "size": 15, "line": 26, "weight": 400, "use": "النص الأساسي (العربي يحتاج سطراً أطول)"},
        {"name": "amount-list", "size": 15, "line": 22, "weight": 600, "use": "المبالغ في القوائم (tnum)"},
        {"name": "caption", "size": 13, "line": 20, "weight": 500, "use": "التواريخ والتلميحات"},
        {"name": "micro", "size": 11, "line": 16, "weight": 600, "use": "شارات صغيرة — لا تستخدم للنص الطويل"},
    ],
}

SPACE = [0, 4, 8, 12, 16, 20, 24, 32, 40, 56]
RADIUS = {"sm": 8, "md": 14, "lg": 20, "xl": 28, "tile": "25%"}


def css():
    def block(idx):
        out = []
        for d in (NEUTRAL, BRANDROLE, SEMANTIC):
            for k, v in d.items():
                out.append(f"  --muttazin-{k}: {v[idx]};")
        for k, (l, d_) in CHIPS.items():
            out.append(f"  --muttazin-{k}: {l if idx == 1 else d_};")
        for i, (k, ar, l, d_) in enumerate(CHART, 1):
            out.append(f"  --muttazin-chart-{i}: {l if idx == 1 else d_};  /* {k} · {ar} */")
        return "\n".join(out)
    static = [
        f"  --muttazin-gradient-income: linear-gradient(135deg, {BRAND['gold-hi']}, {BRAND['gold-lo']});",
        f"  --muttazin-gradient-spend: linear-gradient(135deg, {BRAND['turq-hi']}, {BRAND['turq-lo']});",
        f"  --muttazin-gradient-night: linear-gradient(180deg, {BRAND['night-2']}, {BRAND['night']});",
        f"  --muttazin-font: {TYPE['stack']};",
        "  --muttazin-numeric: 'tnum' 1, 'lnum' 1;",
    ] + [f"  --muttazin-space-{i}: {v}px;" for i, v in enumerate(SPACE)] + \
        [f"  --muttazin-radius-{k}: {v}{'' if isinstance(v, str) else 'px'};" for k, v in RADIUS.items()] + \
        [f"  --muttazin-type-{t['name']}: {t['weight']} {t['size']}px/{t['line']}px var(--muttazin-font);" for t in TYPE["scale"]]
    return f"""/* «متّزن | Muttazin» design tokens — generated by tools-muttazin/tokens.py. Do not edit by hand. */
/* Fonts: Noto Kufi Arabic + Inter (SIL OFL 1.1). Ship them with the app. */
:root {{
  color-scheme: light;
{chr(10).join(static)}
{block(1)}
}}
@media (prefers-color-scheme: dark) {{
  :root:where(:not([data-theme="light"])) {{
    color-scheme: dark;
{block(2)}
  }}
}}
:root[data-theme="dark"] {{
  color-scheme: dark;
{block(2)}
}}

/* Amounts: always tabular, Latin digits by default; opt into Arabic-Indic digits with [data-digits="arab"]. */
.muttazin-amount {{ font-feature-settings: var(--muttazin-numeric); font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate; }}
.muttazin-riyal {{ display: inline-block; width: 0.82em; height: 0.92em; vertical-align: -0.06em; margin-inline-end: 0.22em; background: currentColor;
  -webkit-mask: url(../currency/sar-symbol.svg) center / contain no-repeat; mask: url(../currency/sar-symbol.svg) center / contain no-repeat; }}
"""


def main():
    os.makedirs(OUT, exist_ok=True)
    colors = {"brand": {k: v for k, v in BRAND.items()}, "roles": {}}
    for group, d in (("neutral", NEUTRAL), ("brand", BRANDROLE), ("semantic", SEMANTIC)):
        for k, (ar, l, dk, use) in d.items():
            colors["roles"][k] = {"group": group, "name_ar": ar, "light": l, "dark": dk, "usage": use}
    for k, (l, d_) in CHIPS.items():
        colors["roles"][k] = {"group": "semantic-bg", "light": l, "dark": d_}
    rows = contrast_table()
    colors["contrast_min"] = {"light": min(r["ratio"] for r in rows if r["mode"] == "light"),
                              "dark": min(r["ratio"] for r in rows if r["mode"] == "dark")}
    with open(os.path.join(OUT, "colors.json"), "w", encoding="utf-8") as f:
        json.dump(colors, f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT, "chart-palette.json"), "w", encoding="utf-8") as f:
        json.dump({"order": "fixed — never cycle; a 9th category folds into «أخرى»",
                   "validated": "dataviz validate_palette.js: light on #F7F5F0, dark on #161B26 — all checks pass; worst adjacent CVD ΔE 11.8 / 10.1",
                   "relief": "slots 2,3,4,5 are < 3:1 on the light surface → always show direct labels or the legend + list",
                   "categories": [{"slot": i, "key": k, "name_ar": ar, "light": l, "dark": d_} for i, (k, ar, l, d_) in enumerate(CHART, 1)]},
                  f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT, "typography.json"), "w", encoding="utf-8") as f:
        json.dump({**TYPE, "space": SPACE, "radius": RADIUS}, f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT, "tokens.css"), "w", encoding="utf-8") as f:
        f.write(css())
    os.makedirs(os.path.join(ROOT, "tests"), exist_ok=True)
    with open(os.path.join(ROOT, "tests", "contrast.json"), "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)
    bad = [r for r in rows if not r["ok"]]
    print(f"{len(rows)} pairs; failing: {len(bad)}")
    for r in bad:
        print("  FAIL", r)
    for r in sorted(rows, key=lambda r: r["ratio"])[:6]:
        print("  low", r["mode"], r["text"], r["bg"], r["ratio"])


if __name__ == "__main__":
    main()
