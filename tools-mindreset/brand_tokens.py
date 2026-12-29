"""Stage 2: colour, type and design tokens for MIND RESET.

    python3 tools-mindreset/brand_tokens.py

The app's palette (src/theme/palette.generated.ts, built from OKLCH by scripts/palette.mjs) is already the colour
source of truth; this script reads it rather than inventing a second one, adds the brand layer (main colour, mark
colours, icon field, category identities) and writes:

  mind-reset-brand/tokens/colors.json      ramps 50–900, dark and light schemes, brand layer, categories
  mind-reset-brand/tokens/tokens.ts        one file: colours + space + radius + type + motion (same names as the app)
  mind-reset-brand/tokens/typography.json  families, files, licence, scale, rules
  mind-reset-brand/tokens/contrast.md      WCAG table for every brand and UI pair, both modes
  mind-reset-brand/guide/img/{palette,type-compare,type-scale}.png
"""
import json
import os
import re
import sys

from fontTools.ttLib import TTFont

from brand_final import IMG, page, render, write
from color import contrast

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), "mind-reset-brand")
OUT = os.path.join(ROOT, "tokens")
APP = os.environ.get("MR_APP") or sys.exit("Set MR_APP to the brain-rot-recovery folder of a brand/v1 checkout.")
FONTS = os.path.join(HERE, "fonts")
os.makedirs(OUT, exist_ok=True)


def parse_palette(path):
    """Read the app's generated palette: nested `key: '#HEX', // oklch(...)` object literals."""
    top, stack = {}, []
    for line in open(path, encoding="utf-8"):
        s = line.strip()
        m = re.match(r"export const (\w+) = \{", s)
        if m:
            top[m.group(1)] = {}
            stack = [top[m.group(1)]]
            continue
        m = re.match(r"'?(\w+)'?: \{$", s)
        if m and stack:
            stack[-1][m.group(1)] = {}
            stack.append(stack[-1][m.group(1)])
            continue
        m = re.match(r"'?(\w+)'?: '(#[0-9A-Fa-f]{6})',(?: // (oklch\([^)]*\)))?", s)
        if m and stack:
            stack[-1][m.group(1)] = {"hex": m.group(2), "oklch": m.group(3)}
            continue
        if s.startswith("}") and stack:
            stack.pop()
    return top


def flat(d):
    """{"hex", "oklch"} leaves -> plain hex strings."""
    return {k: (v["hex"] if "hex" in v else flat(v)) for k, v in d.items()}


P = parse_palette(os.path.join(APP, "src", "theme", "palette.generated.ts"))
RAMPS, DARK, LIGHT = flat(P["ramps"]), flat(P["darkScheme"]), flat(P["lightScheme"])

CATEGORIES = {
    "focus": dict(ar="التركيز", en="Focus", shape="concentric target", shape_ar="هدف بحلقات", pattern="rings",
                  pattern_ar="حلقات", ramp="lime"),
    "memory": dict(ar="الذاكرة", en="Memory", shape="2×2 squares", shape_ar="أربعة مربعات", pattern="dot grid",
                   pattern_ar="شبكة نقاط", ramp="purple"),
    "logic": dict(ar="المنطق", en="Logic", shape="triangle", shape_ar="مثلث", pattern="triangle lattice",
                  pattern_ar="شبكة مثلثات", ramp="azure"),
    "speed": dict(ar="سرعة المعالجة", en="Processing speed", shape="double chevron", shape_ar="سهمان",
                  pattern="diagonal lines", pattern_ar="خطوط مائلة", ramp="coral"),
    "deep": dict(ar="التركيز العميق", en="Deep focus", shape="moon over waves", shape_ar="هلال فوق موج",
                 pattern="soft waves", pattern_ar="موج هادئ", ramp="pearl"),
}
MARK_ORDER = ["deep", "focus", "speed", "memory"]       # the four strokes: upper-left, upper-right, lower-left, lower-right


def mark_color(S, k):
    """The app's markColors(): Focus in the primary teal (no category shares it), the others in their skill colour."""
    return S["primary"] if k == "focus" else S["skill"][k]

BRAND = {
    "primary": {"dark": DARK["primary"], "light": LIGHT["primary"], "name": "Neural Teal",
                "why_ar": "لون الفعل: الأزرار والتقدّم، وخط التركيز في الرمز. لا تأخذه أي فئة، فلا تبدو بطاقة فئة زراً. هادئ وحيّ معاً، بعيد عن بنفسجي وأزرق تطبيقات الذكاء الاصطناعي، "
                          "ويعطي 10.2:1 على الكحلي و5.3:1 بنسخته الداكنة على الفاتح.",
                "why_en": "The colour of action: buttons, progress and the Focus stroke of the mark. No category uses it, so a category tile never reads as a button. Calm but alive, away from the "
                          "purple-blue of AI apps, 10.2:1 on navy and 5.3:1 (dark tone) on paper."},
    "ink": DARK["bg"], "paper": LIGHT["bg"], "iconField": DARK["surface"],
    "reward": {"dark": DARK["accent"], "light": LIGHT["accent"], "name": "Energy Amber", "rule": "rewards only: XP, streaks, badges"},
    "mark": {"dark": {k: mark_color(DARK, k) for k in MARK_ORDER}, "light": {k: mark_color(LIGHT, k) for k in MARK_ORDER},
             "note": "As the app's markColors(): the Focus stroke is Neural Teal (primary), Memory, Speed and Deep take their "
                     "category colour. Logic (azure) is not in the mark; it stays a category colour."},
}


def colors_json():
    return {
        "name": "MIND RESET colours", "version": "1.0.0",
        "source": "OKLCH spec in the app's scripts/palette.mjs; hex values copied from src/theme/palette.generated.ts",
        "brand": BRAND,
        "ramps": P["ramps"],
        "dark": P["darkScheme"], "light": P["lightScheme"],
        "categories": {k: dict(v, dark=DARK["skill"][k], light=LIGHT["skill"][k], blockDark=DARK["skillBlock"][k],
                               blockLight=LIGHT["skillBlock"][k], softDark=DARK["skillSoft"][k],
                               softLight=LIGHT["skillSoft"][k]) for k, v in CATEGORIES.items()},
        "wellness": {"dark": {k: DARK[k] for k in ("wellness", "wellnessSoft", "wellnessBg", "onWellness")},
                     "light": {k: LIGHT[k] for k in ("wellness", "wellnessSoft", "wellnessBg", "onWellness")},
                     "ramp": "mist", "rule": "slower motion (calm 900 ms), no sounds, no rewards colour"},
        "semantic": {m: {k: S[k] for k in ("success", "successSoft", "danger", "dangerSoft", "miss", "missSoft", "warning")}
                     for m, S in (("dark", DARK), ("light", LIGHT))},
        "rules": ["Dark is the primary mode.", "Amber is for rewards only.", "A wrong answer uses miss (soft rose), never danger red.",
                  "No purple-to-blue gradients, no neon glow.", "Category colour never carries meaning alone: shape and pattern go with it."],
    }


# ── tokens.ts ────────────────────────────────────────────────────────────────
def ts_obj(d, ind=2):
    pad = " " * ind
    out = []
    for k, v in d.items():
        key = k if re.match(r"^[A-Za-z_]\w*$", k) else f"'{k}'"
        if isinstance(v, dict):
            out.append(f"{pad}{key}: {{\n{ts_obj(v, ind + 2)}\n{pad}}},")
        elif isinstance(v, str):
            out.append(f"{pad}{key}: '{v}',")
        else:
            out.append(f"{pad}{key}: {json.dumps(v)},")
    return "\n".join(out)


SPACE = dict(xxs=2, xs=4, sm=8, md=12, lg=16, xl=24, xxl=32, xxxl=48)
RADIUS = dict(sm=12, md=16, lg=22, xl=28, pill=999)
FAMILY = dict(regular="Plex-Regular", medium="Plex-Medium", semibold="Plex-SemiBold", bold="Plex-Bold")
SCALE = {
    "display": (34, 48, "bold", False), "title": (26, 38, "bold", False), "heading": (20, 30, "semibold", False),
    "body": (16, 26, "regular", False), "bodyStrong": (16, 26, "semibold", False), "label": (15, 22, "medium", False),
    "caption": (13, 20, "regular", False), "axis": (13, 20, "regular", True), "number": (28, 36, "bold", True),
    "numberXL": (48, 58, "bold", True),
}
ARABIC = {"caption": (14, 22)}
DURATION = dict(fast=150, normal=250, appear=450, appearSlow=600, calm=900, breatheIn=4000, breatheOut=6000,
                logoReveal=1350, logoShort=483, logoReduced=150)
CURVES = dict(out=[0.25, 1, 0.5, 1], outExpo=[0.16, 1, 0.3, 1], inOut=[0.65, 0, 0.35, 1], exit=[0.5, 0, 0.75, 0])
SPRINGS = dict(press=dict(damping=26, stiffness=420, mass=0.6), settle=dict(damping=24, stiffness=200, mass=0.9),
               gentle=dict(damping=30, stiffness=140, mass=1))


def tokens_ts():
    scale = "\n".join(f"  {k}: {{ size: {s}, line: {l}, family: '{f}'{', tabular: true' if t else ''} }},"
                      for k, (s, l, f, t) in SCALE.items())
    return f"""/* MIND RESET design tokens v1. Generated by tools-mindreset/brand_tokens.py from the app's palette.
 * One file for colour, space, radius, type and motion. Names match the app (src/theme/palette.generated.ts,
 * tokens.ts, motion.ts) so the app can read everything from here on the brand/v1 branch. */

/** Colour ramps 50 (lightest) → 900 (darkest). */
export const ramps = {{
{ts_obj(RAMPS)}
}} as const;

/** Dark mode is the primary mode. */
export const darkScheme = {{
{ts_obj(DARK)}
}} as const;

export const lightScheme = {{
{ts_obj(LIGHT)}
}} as const;

/** Brand layer: the main colour, the mark's four strokes and the icon field. */
export const brand = {{
  primary: {{ dark: '{BRAND["primary"]["dark"]}', light: '{BRAND["primary"]["light"]}' }},
  reward: {{ dark: '{BRAND["reward"]["dark"]}', light: '{BRAND["reward"]["light"]}' }},
  ink: '{BRAND["ink"]}',
  paper: '{BRAND["paper"]}',
  iconField: '{BRAND["iconField"]}',
  /** Stroke order: upper-left, upper-right, lower-left, lower-right. */
  mark: {{
    dark: {{ {", ".join(f"{k}: '{v}'" for k, v in BRAND["mark"]["dark"].items())} }},
    light: {{ {", ".join(f"{k}: '{v}'" for k, v in BRAND["mark"]["light"].items())} }},
  }},
}} as const;

/** 4-pt spacing scale (dp). */
export const space = {{ {", ".join(f"{k}: {v}" for k, v in SPACE.items())} }} as const;

export const radius = {{ {", ".join(f"{k}: {v}" for k, v in RADIUS.items())} }} as const;

/** IBM Plex Sans Arabic (OFL 1.1): one family for Arabic and Latin; Latin digits are tabular by default. */
export const fontFamily = {{ {", ".join(f"{k}: '{v}'" for k, v in FAMILY.items())} }} as const;

export type TextVariant = {" | ".join(f"'{k}'" for k in SCALE)};

/** Fixed scale (≈1.25 steps). Arabic lines are 1.5–1.6× the size; never letter-spacing or uppercase on Arabic. */
export const typeScale: Record<TextVariant, {{ size: number; line: number; family: keyof typeof fontFamily; tabular?: boolean }}> = {{
{scale}
}};

/** Arabic reads small at the Latin caption size: one step larger. */
export const arabicType: Partial<Record<TextVariant, {{ size: number; line: number }}>> = {{
{chr(10).join(f"  {k}: {{ size: {s}, line: {l} }}," for k, (s, l) in ARABIC.items())}
}};

/** Minimum touch target (dp). */
export const HIT = 48;

/** Durations (ms). logo*: the animated mark (mind-reset-brand/motion). */
export const duration = {{ {", ".join(f"{k}: {v}" for k, v in DURATION.items())} }} as const;

/** Delay between items in a staged reveal (ms). */
export const stagger = 70;

/** Cubic-bezier control points. In the app: Easing.bezier(...curves.out). No bounce anywhere. */
export const curves = {{
{chr(10).join(f"  {k}: {v}," for k, v in CURVES.items())}
}} as const;

/** Reanimated withSpring presets; damping ratio ≥ 0.9, so no visible overshoot. */
export const springs = {{
{chr(10).join(f"  {k}: {{ damping: {v['damping']}, stiffness: {v['stiffness']}, mass: {v['mass']} }}," for k, v in SPRINGS.items())}
}} as const;

export const pressScale = 0.97;

/** Flash safety: at most 3 flashes per second anywhere (WCAG 2.3.1). */
export const maxFlashesPerSecond = 3;
"""


# ── typography.json ──────────────────────────────────────────────────────────
def digit_info(fname):
    t = TTFont(os.path.join(FONTS, fname))
    cmap, hm = t.getBestCmap(), t["hmtx"]
    widths = {hm[cmap[ord(c)]][0] for c in "0123456789"}
    feats = {fr.FeatureTag for fr in t["GSUB"].table.FeatureList.FeatureRecord} if "GSUB" in t else set()
    return len(widths) == 1, "tnum" in feats


def typography_json():
    return {
        "family": "IBM Plex Sans Arabic", "designer": "Mike Abbink, Bold Monday (IBM)",
        "licence": "SIL Open Font License 1.1", "licenceFile": "tools-mindreset/fonts/OFL-ibmplexsansarabic.txt",
        "covers": ["Arabic", "Latin"], "weights": {"regular": 400, "medium": 500, "semibold": 600, "bold": 700},
        "files": {k: f"IBMPlexSansArabic-{w}.ttf" for k, w in (("regular", 400), ("medium", 500), ("semibold", 600), ("bold", 700))},
        "wordmark": {"family": "IBM Plex Sans", "MIND": 500, "RESET": 300, "tracking": 0.1,
                     "tagline": "IBM Plex Sans Arabic 400, set to the wordmark's width", "note": "outlined in every logo file"},
        "numerals": {"style": "Western digits 0–9, tabular by default in this family", "bidi": "use the app's ltr isolate for ranges and times"},
        "scale": {k: {"size": s, "line": l, "weight": FAMILY[f].split("-")[1].lower(), "tabular": t} for k, (s, l, f, t) in SCALE.items()},
        "arabicOverrides": {k: {"size": s, "line": l} for k, (s, l) in ARABIC.items()},
        "rules": ["Arabic line height 1.5–1.6× the size; numbers tighter.", "No letter-spacing and no uppercase on Arabic.",
                  "Do not set body text below 15 px in Arabic or 13 px in Latin.", "Use weight, not colour, for hierarchy first.",
                  "Both languages are first-class: the same scale and the same weights in each."],
        "comparison": {f: dict(zip(("tabularDefault", "hasTnum"), digit_info(fn))) for f, fn in
                       (("IBM Plex Sans Arabic", "IBMPlexSansArabic-400.ttf"), ("Readex Pro", "ReadexPro-400.ttf"),
                        ("Alexandria", "Alexandria-400.ttf"))},
    }


# ── contrast ─────────────────────────────────────────────────────────────────
def contrast_rows():
    rows = []
    for mode, S in (("dark", DARK), ("light", LIGHT)):
        pairs = [
            ("text", "bg", 4.5), ("text", "surface", 4.5), ("textMuted", "bg", 4.5), ("textMuted", "surface", 4.5),
            ("primary", "bg", 4.5), ("primary", "surface", 4.5), ("onPrimary", "primary", 4.5),
            ("accent", "surface", 4.5), ("success", "surface", 4.5), ("danger", "surface", 4.5), ("miss", "surface", 4.5),
            ("wellness", "wellnessBg", 4.5), ("text", "wellnessBg", 4.5), ("onWellness", "wellness", 4.5),
        ]
        for a, b, need in pairs:
            rows.append((mode, f"{a} on {b}", S[a], S[b], need))
        for k in CATEGORIES:
            rows.append((mode, f"{k}: text on surface", S["skill"][k], S["surface"], 4.5))
            rows.append((mode, f"{k}: onSkillBlock on block", S["onSkillBlock"], S["skillBlock"][k], 4.5))
        field = BRAND["iconField"] if mode == "dark" else S["bg"]
        for k in MARK_ORDER:
            rows.append((mode, f"mark stroke {k} on {'icon field' if mode == 'dark' else 'paper'}", mark_color(S, k), field, 3.0))
    return [(m, n, f, b, need, contrast(f, b)) for m, n, f, b, need in rows]


def contrast_md(rows):
    out = ["# جدول التباين (WCAG 2.2)", "",
           "النص يحتاج 4.5:1، والأشكال والنص الكبير 3:1. يولّده `tools-mindreset/brand_tokens.py` من ألوان التطبيق نفسها. "
           "الجدول الكامل لكل أزواج الواجهة في التطبيق: `docs/design/CONTRAST.md`.", ""]
    for mode, title in (("dark", "الوضع الداكن (الأساسي)"), ("light", "الوضع الفاتح")):
        out += [f"## {title}", "", "| الزوج | الأمامي | الخلفية | النسبة | المطلوب | النتيجة |", "|---|---|---|---|---|---|"]
        for m, n, f, b, need, r in rows:
            if m == mode:
                out.append(f"| {n} | `{f}` | `{b}` | {r:.2f} | {need:g} | {'AA' if r >= need else 'لا'} |")
        out.append("")
    return "\n".join(out)


# ── guide images ─────────────────────────────────────────────────────────────
def lum_ink(hexc):
    return "#0E1624" if contrast(hexc, "#0E1624") > contrast(hexc, "#FFFFFF") else "#FFFFFF"


def palette_page():
    names = dict(navy="Deep Navy", teal="Neural Teal", lime="Signal Lime · التركيز", purple="Electric Purple · الذاكرة",
                 amber="Energy Amber", azure="Azure · المنطق", coral="Peach · السرعة", pearl="Soft White · العميق", mist="Mist · العافية", rose="Rose · الخطأ اللطيف")
    rows = []
    for r, stops in RAMPS.items():
        cells = "".join(f'<div class="sw" style="background:{h};color:{lum_ink(h)}"><b>{k}</b><span>{h}</span></div>' for k, h in stops.items())
        rows.append(f'<div class="ramp"><div class="rn">{names.get(r, r)}</div>{cells}</div>')
    def scheme(S, label, fg):
        keys = ["bg", "surface", "surfaceAlt", "text", "textMuted", "primary", "accent", "success", "danger", "miss", "wellness", "wellnessBg"]
        chips = "".join(f'<div class="ch"><i style="background:{S[k]}"></i><b>{k}</b><span>{S[k]}</span></div>' for k in keys)
        cats = "".join(f'<div class="ch"><i style="background:{S["skill"][k]}"></i><b>{CATEGORIES[k]["ar"]}</b><span>{S["skill"][k]}</span></div>' for k in CATEGORIES)
        return (f'<div class="sc" style="background:{S["bg"]};color:{fg}"><h3>{label}</h3><div class="chips">{chips}</div>'
                f'<h4>الفئات</h4><div class="chips">{cats}</div></div>')
    body = (f'<style>body{{padding:36px;box-sizing:border-box}}h2{{margin:0 0 18px;font-size:28px}}.ramp{{display:flex;gap:6px;margin-bottom:6px;direction:ltr}}'
            f'.rn{{width:190px;font:600 15px Plex;display:flex;align-items:center;justify-content:flex-end;padding-right:12px;direction:rtl}}'
            f'.sw{{flex:1;height:58px;border-radius:8px;display:flex;flex-direction:column;justify-content:flex-end;padding:6px 8px;font:12px PlexL}}'
            f'.sw b{{font-weight:600}}.schemes{{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:26px}}'
            f'.sc{{border-radius:18px;padding:22px;border:1px solid #353D4D}}h3{{margin:0 0 14px;font-size:20px}}h4{{margin:16px 0 10px;font-size:16px;font-weight:600}}'
            f'.chips{{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}}.ch{{display:flex;flex-direction:column;gap:3px;font:12px PlexL}}'
            f'.ch span{{direction:ltr;unicode-bidi:isolate;display:block;text-align:right}}.sw span{{direction:ltr;unicode-bidi:isolate}}.ch i{{display:block;height:34px;border-radius:8px;border:1px solid rgba(128,128,128,.35)}}.ch b{{font:600 13px Plex}}'
            f'.brand{{display:flex;gap:16px;margin-bottom:20px;align-items:stretch}}.bp{{flex:1;border-radius:16px;padding:18px 20px;font-size:15px}}</style>'
            f'<h2>الألوان</h2>'
            f'<div class="brand"><div class="bp" style="background:{DARK["primary"]};color:#0E1624"><b style="font-size:22px">Neural Teal</b><br>اللون الرئيسي · <bdi>{DARK["primary"]}</bdi> داكن · <bdi>{LIGHT["primary"]}</bdi> فاتح</div>'
            f'<div class="bp" style="background:{DARK["bg"]};border:1px solid #353D4D">Deep Navy · الخلفية · <bdi>{DARK["bg"]}</bdi></div>'
            f'<div class="bp" style="background:{DARK["accent"]};color:#0E1624">Energy Amber · للمكافآت فقط · <bdi>{DARK["accent"]}</bdi></div>'
            f'<div class="bp" style="background:{LIGHT["bg"]};color:#161F30">Soft White · <bdi>{LIGHT["bg"]}</bdi></div></div>'
            f'{"".join(rows)}<div class="schemes">{scheme(DARK, "الوضع الداكن (الأساسي)", DARK["text"])}{scheme(LIGHT, "الوضع الفاتح", LIGHT["text"])}</div>')
    return page(body, 1600, 1500)


AR_SAMPLE = "تحدّي اليوم جاهز. ثلاث دقائق للتركيز، ثم استراحة قصيرة."
LAT_SAMPLE = "Today's challenge is ready. 3 min · 12/15 · 00:45"


def type_compare_page():
    fams = [("IBM Plex Sans Arabic", "IBMPlexSansArabic", "مختار", True),
            ("Readex Pro", "ReadexPro", "", False), ("Alexandria", "Alexandria", "", False)]
    css = "".join(f"@font-face{{font-family:'{n}';src:url(file://{FONTS}/{p}-{w}.ttf);font-weight:{w}}}"
                  for n, p, _, _ in fams for w in (400, 600, 700))
    info = typography_json()["comparison"]
    notes = {
        "IBM Plex Sans Arabic": ["عائلة واحدة للعربي واللاتيني بالتصميم نفسه", "الأرقام جدولية تلقائياً: المؤقّت والنتيجة لا يهتزّان",
                                 "فتحات الحروف واضحة وارتفاع x معتدل", "خط التطبيق الحالي: لا تكلفة انتقال"],
        "Readex Pro": ["دائري ودود، أعرض قليلاً", "الأرقام متناسبة ولا ميزة tnum: تهتزّ في المؤقّت", "يقترب من طابع الألعاب أكثر من الهدوء"],
        "Alexandria": ["هندسي وواسع، شخصية قوية في العناوين", "الأرقام متناسبة؛ فيه tnum لكن أندرويد لا يطبّقه دائماً في React Native",
                       "أثقل في النصوص الطويلة"],
    }
    cards = []
    for name, p, badge, chosen in fams:
        tab = info[name]
        cards.append(
            f'<div class="card{" on" if chosen else ""}"><div class="hd"><b style="font-family:\'{name}\'">{name}</b>{f"<em>{badge}</em>" if badge else ""}</div>'
            f'<div class="big" style="font-family:\'{name}\';font-weight:700">أعد تشغيل عقلك</div>'
            f'<div class="ar" style="font-family:\'{name}\'">{AR_SAMPLE}</div>'
            f'<div class="la" style="font-family:\'{name}\'">{LAT_SAMPLE}</div>'
            f'<div class="num" style="font-family:\'{name}\';font-weight:600">111 · 888 · 1:11 · 8:88</div>'
            f'<ul>{"".join(f"<li>{n}</li>" for n in notes[name])}</ul>'
            f'<div class="meta">أرقام جدولية تلقائياً: {"نعم" if tab["tabularDefault"] else "لا"} · ميزة tnum: {"نعم" if tab["hasTnum"] else "لا"} · الرخصة: OFL 1.1</div></div>')
    body = (f'<style>{css}body{{padding:36px;box-sizing:border-box}}h2{{margin:0 0 6px;font-size:28px}}p.s{{margin:0 0 22px;color:#BCB7A9}}'
            f'.g{{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}}.card{{background:#182030;border-radius:18px;padding:22px;border:1px solid #222B3D}}'
            f'.card.on{{border:2px solid #37D8C9}}.hd{{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;font-size:17px}}'
            f'em{{font-style:normal;background:#37D8C9;color:#0E1624;border-radius:99px;padding:2px 12px;font-size:13px;font-weight:600}}'
            f'.big{{font-size:40px;line-height:1.5;margin-bottom:8px}}.ar{{font-size:17px;line-height:1.6}}.la{{font-size:15px;line-height:1.6;direction:ltr;text-align:left;color:#BCB7A9;margin-top:6px}}'
            f'.num{{font-size:30px;direction:ltr;text-align:left;margin:12px 0;color:#FCBE54;letter-spacing:0}}ul{{margin:0;padding-right:18px;font-size:14px;line-height:1.8;color:#F5F2E9}}'
            f'.meta{{margin-top:12px;font-size:12.5px;color:#BCB7A9}}</style>'
            f'<h2>اختيار الخط</h2><p class="s">النص نفسه بالخطوط الثلاثة. سطر الأرقام يبيّن الفرق: في الخط الجدولي تتساوى «111» و«888» عرضاً.</p>'
            f'<div class="g">{"".join(cards)}</div>')
    return page(body, 1600, 900)


def type_scale_page():
    rows = []
    for k, (s, l, f, t) in SCALE.items():
        w = {"regular": 400, "medium": 500, "semibold": 600, "bold": 700}[f]
        ar_s, ar_l = ARABIC.get(k, (s, l))
        sample_ar = "12 / 15" if t else "أعد تشغيل عقلك"
        sample_en = "12 / 15" if t else "Reset your mind"
        rows.append(f'<div class="r"><div class="k">{k}<span>{s}/{l}{f" · AR {ar_s}/{ar_l}" if k in ARABIC else ""} · {w}{" · tabular" if t else ""}</span></div>'
                    f'<div class="a" style="font-size:{ar_s}px;line-height:{ar_l}px;font-weight:{w}">{sample_ar}</div>'
                    f'<div class="e" style="font-size:{s}px;line-height:{l}px;font-weight:{w}">{sample_en}</div></div>')
    css = "".join(f"@font-face{{font-family:PX;src:url(file://{FONTS}/IBMPlexSansArabic-{w}.ttf);font-weight:{w}}}" for w in (400, 500, 600, 700))
    body = (f'<style>{css}body{{padding:36px;box-sizing:border-box;font-family:PX}}h2{{margin:0 0 20px;font-size:28px}}'
            f'.r{{display:grid;grid-template-columns:260px 1fr 1fr;align-items:center;border-bottom:1px solid #222B3D;padding:8px 0}}'
            f'.k{{font:600 15px PlexL;direction:ltr;text-align:right}}.k span{{display:block;font:12.5px PlexL;color:#9AA6BA}}'
            f'.a{{padding-right:28px}}.e{{direction:ltr;text-align:left}}</style><h2>سلّم أحجام الخط · IBM Plex Sans Arabic</h2>{"".join(rows)}')
    return page(body, 1600, 900)


if __name__ == "__main__":
    json.dump(colors_json(), open(os.path.join(OUT, "colors.json"), "w"), indent=2, ensure_ascii=False)
    open(os.path.join(OUT, "tokens.ts"), "w").write(tokens_ts())
    json.dump(typography_json(), open(os.path.join(OUT, "typography.json"), "w"), indent=2, ensure_ascii=False)
    rows = contrast_rows()
    open(os.path.join(OUT, "contrast.md"), "w").write(contrast_md(rows))
    fails = [r for r in rows if r[5] < r[4]]
    render([
        {"in": write("palette.html", palette_page()), "out": os.path.join(IMG, "palette.png"), "w": 1600, "h": 1500, "scale": 1},
        {"in": write("type-compare.html", type_compare_page()), "out": os.path.join(IMG, "type-compare.png"), "w": 1600, "h": 900, "scale": 1},
        {"in": write("type-scale.html", type_scale_page()), "out": os.path.join(IMG, "type-scale.png"), "w": 1600, "h": 900, "scale": 1},
    ])
    print(len(rows), "contrast pairs,", len(fails), "below target:", [(m, n, round(r, 2)) for m, n, _, _, _, r in fails])
