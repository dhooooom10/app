"""tokens/: colors.json (HEX/RGB/CMYK/Pantone≈ + roles), contrast table, tokens.css, typography.json, fonts + licences."""
import json, os, shutil
import am, brand as B

R = am.ROOT
PALETTE = [
 # key, ar name, en name, role, pantone (approx), cmyk (print build, coated)
 ("silicon",   "سيليكون",     "Silicon",     "primary",   "Black 6 C",      (75, 65, 55, 85)),
 ("gold",      "ذهب الوصلات", "Contact Gold", "primary",  "7563 C ≈",       (12, 30, 78, 2)),
 ("gold_deep", "ذهب عميق",    "Deep Gold",    "secondary","7560 C ≈",       (25, 40, 100, 35)),
 ("graphite",  "جرافيت",      "Graphite",     "secondary","433 C ≈",        (70, 58, 45, 65)),
 ("signal",    "إشارة",       "Signal",       "secondary","298 C ≈",        (65, 10, 5, 0)),
 ("paper",     "ورق",         "Paper",        "neutral",  "Warm Gray 1 C (tint) ≈", (3, 3, 6, 0)),
 ("mist",      "ضباب",        "Mist",         "neutral",  "Warm Gray 1 C ≈", (8, 7, 11, 0)),
 ("slate",     "أردواز",      "Slate",        "neutral",  "Cool Gray 10 C ≈", (55, 42, 35, 25)),
 ("ash",       "رماد",        "Ash",          "neutral",  "Cool Gray 6 C ≈",  (32, 22, 20, 2)),
 ("white",     "أبيض",        "White",        "neutral",  "—",              (0, 0, 0, 0)),
]

def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def lum(h):
    c = [v / 255 for v in rgb(h)]; c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]
def cr(a, b): a, b = lum(a), lum(b); return round((max(a, b) + .05) / (min(a, b) + .05), 2)

# every text/background pair the system actually uses
PAIRS = [("silicon", "paper"), ("silicon", "white"), ("silicon", "mist"), ("paper", "silicon"), ("white", "silicon"),
         ("paper", "graphite"), ("gold", "silicon"), ("gold", "graphite"), ("gold_deep", "paper"), ("gold_deep", "white"),
         ("slate", "paper"), ("slate", "white"), ("ash", "silicon"), ("ash", "graphite"), ("signal", "silicon"), ("silicon", "gold")]

def build():
    out = {"meta": {"brand": "ARTmimi", "version": "1.0", "note": "Pantone values are approximate; confirm with a physical swatch book before printing."}, "colors": {}, "contrast": []}
    for k, ar, en, role, pms, cmyk in PALETTE:
        out["colors"][k] = {"name_ar": ar, "name_en": en, "role": role, "hex": B.C[k], "rgb": rgb(B.C[k]), "cmyk": cmyk, "pantone": pms}
    for fg, bg in PAIRS:
        r = cr(B.C[fg], B.C[bg])
        out["contrast"].append({"text": fg, "background": bg, "ratio": r, "AA_normal": r >= 4.5, "AA_large": r >= 3, "AAA": r >= 7})
    am.save(f"{R}/tokens/colors.json", json.dumps(out, ensure_ascii=False, indent=2))
    scale = {"micro": 12, "caption": 14, "body": 16, "lead": 20, "h4": 25, "h3": 31, "h2": 39, "h1": 49, "display": 61, "hero": 76}
    typo = {
        "ratio": 1.25, "base_px": 16,
        "families": {
            "display_latin": {"family": "Inter Tight", "weights": [500, 700], "license": "SIL OFL 1.1"},
            "text_latin": {"family": "IBM Plex Sans", "weights": [400, 500, 600], "license": "SIL OFL 1.1"},
            "arabic": {"family": "IBM Plex Sans Arabic", "weights": [400, 500, 700], "license": "SIL OFL 1.1"},
            "mono": {"family": "IBM Plex Mono", "weights": [400, 500], "license": "SIL OFL 1.1", "use": "numbers, code, data labels"}},
        "scale_px": scale,
        "line_height": {"latin_display": 1.1, "latin_text": 1.5, "arabic_display": 1.35, "arabic_text": 1.8},
        "rules": ["No letter-spacing and no all-caps on Arabic.", "Latin display tracking -1% to -2%; caps labels +6%.",
                  "Arabic sits one step larger than Latin at the same role when set side by side.", "Numbers: Western digits (ar-SA-u-nu-latn) in product UI."]}
    am.save(f"{R}/tokens/typography.json", json.dumps(typo, ensure_ascii=False, indent=2))
    css = [":root {"]
    for k, *_ in PALETTE: css.append(f"  --am-{k.replace('_','-')}: {B.C[k]};")
    css += ["  /* semantic — light */", "  --am-bg: var(--am-paper);", "  --am-surface: var(--am-white);", "  --am-text: var(--am-silicon);",
            "  --am-text-muted: var(--am-slate);", "  --am-accent: var(--am-gold-deep);", "  --am-accent-fill: var(--am-gold);", "  --am-border: var(--am-mist);",
            "  --am-font-display: 'Inter Tight', 'IBM Plex Sans Arabic', system-ui, sans-serif;",
            "  --am-font-text: 'IBM Plex Sans', 'IBM Plex Sans Arabic', system-ui, sans-serif;",
            "  --am-font-ar: 'IBM Plex Sans Arabic', 'IBM Plex Sans', system-ui, sans-serif;", "  --am-font-mono: 'IBM Plex Mono', ui-monospace, monospace;"]
    css += [f"  --am-size-{k}: {v / 16:.4g}rem;" for k, v in scale.items()]
    css += ["  --am-space-1: 4px; --am-space-2: 8px; --am-space-3: 12px; --am-space-4: 16px; --am-space-5: 24px; --am-space-6: 32px; --am-space-7: 48px; --am-space-8: 64px; --am-space-9: 96px;",
            "  --am-radius-s: 8px; --am-radius-m: 14px; --am-radius-l: 22px; --am-radius-pill: 999px;",
            "  --am-node: 0.4375em; /* node diameter relative to text, from the symbol */",
            "  --am-ease: cubic-bezier(.2,.7,.1,1); --am-dur-1: 160ms; --am-dur-2: 320ms; --am-dur-3: 640ms;", "}",
            "[data-theme='dark'], .am-dark {", "  --am-bg: var(--am-silicon);", "  --am-surface: var(--am-graphite);", "  --am-text: var(--am-paper);",
            "  --am-text-muted: var(--am-ash);", "  --am-accent: var(--am-gold);", "  --am-accent-fill: var(--am-gold);", "  --am-border: #2F353E;", "}",
            "@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) {",
            "  --am-bg: var(--am-silicon); --am-surface: var(--am-graphite); --am-text: var(--am-paper); --am-text-muted: var(--am-ash); --am-accent: var(--am-gold); --am-border: #2F353E; } }",
            ":lang(ar) { font-family: var(--am-font-ar); letter-spacing: 0; line-height: 1.8; }"]
    am.save(f"{R}/tokens/tokens.css", "\n".join(css) + "\n")
    # fonts + licences
    fd = f"{R}/tokens/fonts"; os.makedirs(fd, exist_ok=True)
    for f in ["InterTight-500", "InterTight-700", "IBMPlexSans-400", "IBMPlexSans-500", "IBMPlexSans-600", "IBMPlexSansArabic-400",
              "IBMPlexSansArabic-500", "IBMPlexSansArabic-700", "IBMPlexMono-400", "IBMPlexMono-500"]:
        shutil.copy(am.F(f), f"{fd}/{f}.ttf")
    src = f"{R}/_src/fonts-full"
    shutil.copy(f"{src}/intertight__OFL.txt", f"{fd}/OFL-InterTight.txt")
    shutil.copy(f"{src}/ibmplexsansarabic__OFL.txt", f"{fd}/OFL-IBMPlex.txt")
    return out

if __name__ == "__main__":
    o = build()
    for c in o["contrast"]: print(f'{c["text"]:>10} on {c["background"]:<9} {c["ratio"]:>5}  AA={c["AA_normal"]}')
