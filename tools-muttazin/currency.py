"""Currency kit for «متّزن»: the Saudi riyal sign (U+20C1) SVG fallback, an amount formatter, and the
amount-writing examples sheet. python3 tools-muttazin/currency.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from brand import ROOT, FONTS  # noqa: E402

OUT = os.path.join(ROOT, "currency")

# Official SAMA symbol geometry (Wikimedia Commons «Saudi Riyal Symbol.svg», public-domain government mark).
RIYAL_PATHS = [
    "M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z",
    "M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37"
    "l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99"
    "v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37"
    "l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4"
    "l424.53-90.28Z",
]
VB = "0 0 1124.14 1256.39"


def riyal_svg(color="currentColor", title=True):
    t = "<title>ريال سعودي (U+20C1)</title>" if title else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" fill="{color}" role="img" aria-label="ريال سعودي">{t}'
            + "".join(f'<path d="{d}"/>' for d in RIYAL_PATHS) + "</svg>")


AR_DIGITS = str.maketrans("0123456789,.", "٠١٢٣٤٥٦٧٨٩٬٫")


def fmt(amount, digits="latn", decimals=2, sign="auto", compact=False, lang="ar"):
    """Format an amount following the Muttazin rules. Returns (sign, number) strings; the riyal sign is
    drawn separately (SVG) between them: [sign][riyal][thin gap][number]."""
    s = ""
    if amount < 0:
        s = "−"
    elif sign == "always" and amount > 0:
        s = "+"
    v = abs(amount)
    if compact and v >= 10_000:
        if v >= 1_000_000:
            n, unit = v / 1_000_000, ("مليون" if lang == "ar" else "M")
        else:
            n, unit = v / 1_000, ("ألف" if lang == "ar" else "K")
        n = f"{n:.1f}".rstrip("0").rstrip(".")
        # Arabic: the unit sits between the riyal sign and the number so RTL readers get «12.5 ألف ⃁»;
        # this string is rendered inside the LTR amount run.
        num = f"{unit} \u2066{n}\u2069" if lang == "ar" else f"{n}{unit}"
    else:
        num = f"{v:,.{decimals}f}"
    if digits == "arab":
        num = num.translate(AR_DIGITS)
    return s, num


JS = r"""// «متّزن» amount formatter — mirrors tools-muttazin/currency.py. No dependencies.
// formatAmount(-86, {digits:'latn'}) → { sign:'−', number:'86.00' }   render as: sign + <RiyalIcon/> + number
export function formatAmount(amount, { digits = 'latn', decimals = 2, sign = 'auto', compact = false, lang = 'ar' } = {}) {
  let s = amount < 0 ? '−' : (sign === 'always' && amount > 0 ? '+' : '');
  const v = Math.abs(amount);
  let number;
  if (compact && v >= 10000) {
    const big = v >= 1e6;
    const n = (big ? v / 1e6 : v / 1e3).toFixed(1).replace(/\.0$/, '');
    const unit = lang === 'ar' ? (big ? 'مليون' : 'ألف') : (big ? 'M' : 'K');
    // Arabic: unit between the riyal sign and the number inside the LTR run → reads «12.5 ألف ⃁» in RTL
    number = lang === 'ar' ? `${unit} \u2066${n}\u2069` : `${n}${unit}`;  // LRI…PDI keeps the number from being reordered
  } else {
    number = v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }
  if (digits === 'arab') number = number.replace(/[0-9.,]/g, c => '٠١٢٣٤٥٦٧٨٩'['0123456789'.indexOf(c)] ?? (c === ',' ? '٬' : '٫'));
  return { sign: s, number };
}
// When a font ships U+20C1, use the character; until then render currency/sar-symbol.svg at 0.82em wide,
// 0.22em before the number, baseline-aligned (see tokens.css .muttazin-riyal).
export const RIYAL_CHAR = '⃁';
"""


def examples_html():
    r = riyal_svg()

    def amt(a, cls="", **kw):
        s, n = fmt(a, **kw)
        return f'<span class="amt {cls}"><span class="sg">{s}</span><span class="rs">{r}</span><span class="n">{n}</span></span>'
    rows = [
        ("الرصيد الكبير (الشاشة الرئيسية)", "الهللات أصغر وأخفت، ولا تُحذف", f'<span class="hero">{amt(24860.5, digits="latn").replace(".50", "<small>.50</small>")}</span>'),
        ("المبلغ في القوائم", "خانتان دائماً، أرقام مجدولة", amt(1250, "list") + "&nbsp;&nbsp;" + amt(86, "list")),
        ("صرف (سالب)", "علامة الطرح − (U+2212) قبل الرمز، بلون النص", amt(-86, "list")),
        ("دخل (موجب)", "+ قبل الرمز، بلون الدخل + سهم", amt(12500, "list inc", sign="always")),
        ("الأرقام الهندية (اختياري)", "فاصل الآلاف ٬ وفاصل الكسور ٫ — بخط Noto Kufi", amt(24860.5, "list ind", digits="arab")),
        ("الاختصار (≥ 10,000)", "للرسوم والبطاقات المضغوطة فقط", amt(12500, "list", compact=True) + "&nbsp;&nbsp;" + amt(1_250_000, "list", compact=True)),
        ("بالإنجليزية", "K / M، الرمز يسار الرقم أيضاً", amt(12500, "list", compact=True, lang="en") + "&nbsp;&nbsp;" + amt(-86, "list")),
    ]
    trs = "".join(f"<tr><td><b>{a}</b><small>{b}</small></td><td class='v'>{c}</td></tr>" for a, b, c in rows)
    return f"""<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>
@font-face{{font-family:Kufi;src:url('file://{FONTS}/NotoKufiArabic.ttf');font-weight:100 900}}
@font-face{{font-family:Inter;src:url('file://{FONTS}/Inter.ttf');font-weight:100 900}}
*{{margin:0;box-sizing:border-box}} body{{width:1400px;height:1120px;background:#F7F5F0;font-family:Kufi;color:#0C0F16;padding:56px 64px}}
h1{{font:700 34px Kufi}} p.l{{font:400 16px/1.8 Kufi;color:#4A5061;margin:8px 0 28px}}
.spec{{display:flex;gap:40px;align-items:center;background:#fff;border-radius:20px;padding:26px 34px;margin-bottom:24px}}
.big{{font:700 120px Inter;direction:ltr;display:flex;align-items:baseline;gap:0;position:relative;font-feature-settings:'tnum'}}
.big svg{{height:.72em;width:auto;margin-right:.22em}}
.notes{{font:500 15px/2 Kufi;color:#4A5061}} .notes b{{color:#0C0F16}}
table{{width:100%;border-collapse:collapse;background:#fff;border-radius:20px;overflow:hidden}}
td{{padding:13px 28px;border-bottom:1px solid #EFECE6;vertical-align:middle}} td b{{display:block;font:600 16px Kufi}} td small{{font:400 13px Kufi;color:#646A7B}}
td.v{{text-align:left}}
.amt{{display:inline-flex;align-items:baseline;direction:ltr;font-family:Inter;font-feature-settings:'tnum';unicode-bidi:isolate}}
.amt .rs svg{{height:.72em;width:auto;margin-right:.22em;vertical-align:baseline}} .amt .sg{{margin-right:.08em}}
.list{{font:600 22px Inter}} .ind{{font-family:Kufi}} .inc{{color:#0B7653}}
.hero .amt{{font:700 44px Inter}} .hero small{{font-size:.6em;color:#646A7B}}
</style></head><body>
<h1>الأرقام والعملة</h1>
<p class="l">رمز الريال السعودي الجديد (U+20C1) يُرسم من ملف SVG الرسمي إلى أن تدعمه الخطوط. القاعدة واحدة بالعربية والإنجليزية: الرمز يسار الرقم.</p>
<div class="spec"><div class="big">{r}<span>1,250</span></div>
<div class="notes"><b>الارتفاع:</b> 72% من حجم الخط، أي بارتفاع الأرقام تقريباً، على خط القاعدة نفسه.<br>
<b>المسافة:</b> ‎0.22em بين الرمز والرقم، ولا يُفصل عنه عند التفاف السطر.<br>
<b>اللون:</b> لون المبلغ نفسه دائماً، ولا يُلوّن وحده.<br>
<b>الموضع:</b> يسار الرقم بالعربية والإنجليزية. والإشارة (+/−) قبل الرمز.</div></div>
<table>{trs}</table></body></html>"""


def build():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "sar-symbol.svg"), "w", encoding="utf-8") as f:
        f.write(riyal_svg("#000000"))
    with open(os.path.join(OUT, "sar-symbol-currentColor.svg"), "w", encoding="utf-8") as f:
        f.write(riyal_svg())
    with open(os.path.join(OUT, "format-amount.js"), "w", encoding="utf-8") as f:
        f.write(JS)
    with open(os.path.join(OUT, "amount-examples.html"), "w", encoding="utf-8") as f:
        f.write(examples_html())
    return [{"in": os.path.join(OUT, "amount-examples.html"), "out": os.path.join(OUT, "amount-examples.png"), "w": 1400, "h": 1120, "scale": 2}]


if __name__ == "__main__":
    jobs = build()
    jf = os.path.join(OUT, ".jobs.json")
    json.dump(jobs, open(jf, "w"))
    os.system(f"node {os.path.join(HERE, 'render_batch.js')} {jf} && rm {jf}")
    assert fmt(-86) == ("−", "86.00") and fmt(12500, compact=True) == ("", "ألف \u206612.5\u2069") and fmt(24860.5, digits="arab")[1] == "٢٤٬٨٦٠٫٥٠"
    print("ok")
