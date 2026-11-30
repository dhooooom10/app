"""web/: ARTmimi studio website (index AR, index-en, app page) + Playwright screenshots."""
import os, json, random, subprocess
import am, brand as B

R = am.ROOT
W = f"{R}/web"
C = B.C

def sym(ink, acc, cls="sym"):
    x, y, w, h = B.SYM_BOX
    return f'<svg class="{cls}" viewBox="{x} {y} {w} {h}" aria-hidden="true">{B.symbol_body(ink, acc)}</svg>'

def inline_svg(svgtxt, cls, label):
    return svgtxt.replace("<svg ", f'<svg class="{cls}" role="img" aria-label="{label}" ', 1)

def mesh(n=34, w=1440, h=900, seed=11, ink="#F1EFEA", acc="#D9AE4E"):
    rnd = random.Random(seed)
    pts = [(rnd.randint(0, w), rnd.randint(0, h)) for _ in range(n)]
    s = ""
    for p in pts:
        for q in sorted(pts, key=lambda q: (q[0]-p[0])**2 + (q[1]-p[1])**2)[1:3]:
            s += f'<line x1="{p[0]}" y1="{p[1]}" x2="{q[0]}" y2="{q[1]}"/>'
    dots = "".join(f'<circle cx="{x}" cy="{y}" r="{4 if i % 7 else 6}" {"class=\"a\"" if i % 7 == 0 else ""}/>' for i, (x, y) in enumerate(pts))
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">'
            f'<style>.mesh line{{stroke:{ink};stroke-opacity:.09;stroke-width:1.2}}.mesh circle{{fill:{ink};fill-opacity:.16}}.mesh circle.a{{fill:{acc};fill-opacity:.8}}</style><g class="mesh">{s}{dots}</g></svg>')

# app placeholder icons: (key, name_ar, name_en, cat_ar, cat_en, bg, glyph svg)
APPS = [
 ("wird", "وِرد", "Wird", "القرآن الكريم", "Quran", "#1E3A34",
  '<path d="M26 66 C38 60 46 60 50 64 C54 60 62 60 74 66 V36 C62 30 54 30 50 34 C46 30 38 30 26 36 Z" fill="none" stroke="#F1EFEA" stroke-width="4.5" stroke-linejoin="round"/><path d="M50 34 V64" stroke="#F1EFEA" stroke-width="4.5"/>'),
 ("madar", "مدار", "Madar", "لعبة ألغاز", "Puzzle game", "#D9AE4E",
  '<circle cx="50" cy="50" r="22" fill="none" stroke="#0E1116" stroke-width="4.5"/><circle cx="50" cy="50" r="7" fill="#0E1116"/><circle cx="70" cy="34" r="6" fill="#0E1116"/>'),
 ("raseed", "رصيد", "Raseed", "مالية شخصية", "Personal finance", "#262B33",
  '<path d="M28 68 H72" stroke="#F1EFEA" stroke-width="4.5" stroke-linecap="round"/><path d="M34 68 V50 M46 68 V38 M58 68 V46 M70 68 V30" stroke="#F1EFEA" stroke-width="6" stroke-linecap="round"/><circle cx="70" cy="30" r="5" fill="#D9AE4E"/>'),
 ("yawmi", "يومي", "Yawmi", "عادات وحياة", "Habits & life", "#E4E2DC",
  '<circle cx="50" cy="52" r="16" fill="none" stroke="#0E1116" stroke-width="4.5"/><path d="M50 26 V30 M50 74 V78 M24 52 H28 M72 52 H76" stroke="#0E1116" stroke-width="4.5" stroke-linecap="round"/><circle cx="50" cy="52" r="5" fill="#7D601A"/>'),
]

def app_icon(bg, glyph, size=96, sig=True):
    light_bg = bg in ("#E4E2DC", "#D9AE4E", "#F1EFEA")
    ink = "#0E1116" if light_bg else "#F1EFEA"; acc = "#7D601A" if light_bg else "#D9AE4E"
    x, y, w, h = B.SYM_BOX
    s = 13 / w
    signature = (f'<g transform="translate({86 - w*s} {86 - h*s}) scale({s:.4f}) translate({-x} {-y})">{B.symbol_body(ink, acc, small=True)}</g>' if sig else "")
    return (f'<svg class="appicon" width="{size}" height="{size}" viewBox="0 0 100 100" aria-hidden="true">'
            f'<rect width="100" height="100" rx="23" fill="{bg}"/>{glyph}{signature}</svg>')

def link_divider():
    return '<div class="link" aria-hidden="true"><i></i><b></b><i></i><b class="dots"></b><i class="a"></i></div>'

FONTS = "".join(f"@font-face{{font-family:'{fam}';src:url('../tokens/fonts/{f}.ttf') format('truetype');font-weight:{w};font-display:swap}}\n"
    for fam, f, w in [("Inter Tight", "InterTight-500", 500), ("Inter Tight", "InterTight-700", 700),
                      ("IBM Plex Sans", "IBMPlexSans-400", 400), ("IBM Plex Sans", "IBMPlexSans-500", 500), ("IBM Plex Sans", "IBMPlexSans-600", 600),
                      ("IBM Plex Sans Arabic", "IBMPlexSansArabic-400", 400), ("IBM Plex Sans Arabic", "IBMPlexSansArabic-500", 500),
                      ("IBM Plex Sans Arabic", "IBMPlexSansArabic-700", 700), ("IBM Plex Mono", "IBMPlexMono-400", 400), ("IBM Plex Mono", "IBMPlexMono-500", 500)])

CSS = FONTS + """
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--am-silicon)}
body{font-family:var(--am-font-text);color:var(--am-silicon);background:var(--am-paper);font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased}
:lang(ar) body, body:lang(ar){font-family:var(--am-font-ar);line-height:1.8}
a{color:inherit;text-decoration:none}
.wrap{max-width:1200px;margin-inline:auto;padding-inline:24px}
.mono{font-family:var(--am-font-mono)}
/* header */
.top{position:absolute;inset-inline:0;top:0;z-index:5;color:var(--am-paper)}
.top .wrap{display:flex;align-items:center;gap:32px;height:84px}
.top .logo{height:30px;width:auto;display:block}
.top nav{display:flex;gap:28px;margin-inline-start:auto;font-size:15px}
.top nav a{opacity:.82} .top nav a:hover{opacity:1}
.top .lang{border:1px solid #ffffff33;border-radius:999px;padding:4px 14px;font-family:var(--am-font-display);font-size:13px}
/* hero */
.hero{position:relative;background:var(--am-silicon);color:var(--am-paper);overflow:hidden;padding-block:168px 120px}
.hero .bg{position:absolute;inset:0;opacity:1}
.hero .bg svg{width:100%;height:100%}
.hero .wrap{position:relative;display:grid;grid-template-columns:1.25fr 1fr;gap:56px;align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-family:var(--am-font-mono);font-size:13px;color:var(--am-gold);margin-bottom:22px}
.eyebrow::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--am-gold);box-shadow:0 0 0 5px #D9AE4E22}
.hero h1{font-size:clamp(38px,5.4vw,68px);line-height:1.2;font-weight:700;max-width:13ch}
:lang(en) .hero h1{font-family:var(--am-font-display);letter-spacing:-.02em;line-height:1.05}
.hero p.lead{font-size:19px;color:var(--am-ash);max-width:46ch;margin-block:22px 36px}
.btns{display:flex;gap:14px;flex-wrap:wrap}
.btn{display:inline-flex;align-items:center;gap:10px;padding:13px 24px;border-radius:12px;font-weight:600;font-size:16px}
.btn.gold{background:var(--am-gold);color:var(--am-silicon)}
.btn.ghost{border:1px solid #ffffff2e;color:var(--am-paper)}
.btn.dark{background:var(--am-silicon);color:var(--am-paper)}
.hero .mark{justify-self:center;width:min(380px,80%);}
.hero .mark .sym{width:100%;height:auto;overflow:visible}
.hero .mark .sym circle:last-of-type{animation:pulse 2.6s var(--am-ease) infinite;transform-origin:103px 22px}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@media (prefers-reduced-motion:reduce){.hero .mark .sym circle:last-of-type{animation:none}}
.hero .wrap.sw{display:block}
.strip{position:relative;border-top:1px solid #ffffff14;margin-top:96px;padding-top:26px;display:flex;gap:48px;flex-wrap:wrap;font-family:var(--am-font-mono);font-size:13px;color:var(--am-ash)}
.strip b{display:block;font-family:var(--am-font-display);font-size:30px;color:var(--am-paper);font-weight:500}
/* link divider (the symbol's dotted connection) */
.link{display:flex;align-items:center;gap:0;width:220px;margin-block:0 26px}
.link i{width:11px;height:11px;border-radius:50%;background:var(--am-silicon);flex:none}
.link i.a{background:var(--am-gold-deep);width:13px;height:13px}
.link b{height:2px;background:var(--am-silicon);flex:1}
.link b.dots{height:3px;flex:.5;background:radial-gradient(circle,var(--am-gold-deep) 1.4px,transparent 1.6px) 0 0/8px 3px repeat-x}
.dark .link i{background:var(--am-paper)} .dark .link b{background:var(--am-paper)} .dark .link i.a{background:var(--am-gold)}
.dark .link b.dots{background:radial-gradient(circle,var(--am-gold) 1.4px,transparent 1.6px) 0 0/8px 3px repeat-x}
/* sections */
section{padding-block:112px}
h2{font-size:clamp(30px,3.6vw,44px);line-height:1.25;font-weight:700;max-width:22ch}
:lang(en) h2{font-family:var(--am-font-display);letter-spacing:-.015em;line-height:1.1}
.sub{color:var(--am-slate);font-size:18px;max-width:54ch;margin-top:14px}
.apps{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;margin-top:56px}
.card{background:var(--am-white);border:1px solid var(--am-mist);border-radius:22px;padding:26px;display:flex;flex-direction:column;gap:14px;transition:transform var(--am-dur-2) var(--am-ease),box-shadow var(--am-dur-2)}
.card:hover{transform:translateY(-4px);box-shadow:0 18px 40px #0e111614}
.card .appicon{width:84px;height:84px}
.card h3{font-size:22px;font-weight:700;margin-top:8px}
.card .cat{font-family:var(--am-font-mono);font-size:12.5px;color:var(--am-gold-deep)}
.card p{color:var(--am-slate);font-size:15.5px}
.card .more{margin-top:auto;font-weight:600;font-size:15px;display:flex;align-items:center;gap:8px}
.card .more::after{content:"";width:22px;height:2px;background:currentColor;border-radius:2px}
.soon{font-family:var(--am-font-mono);font-size:11.5px;border:1px solid var(--am-mist);border-radius:999px;padding:2px 10px;align-self:flex-start;color:var(--am-slate)}
/* values */
.dark{background:var(--am-silicon);color:var(--am-paper)}
.dark .sub{color:var(--am-ash)}
.values{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-top:64px;border-top:1px solid #ffffff1c}
.val{padding:30px 28px 10px 0;padding-inline:0 28px;position:relative}
.val::before{content:"";position:absolute;top:-7px;inset-inline-start:0;width:13px;height:13px;border-radius:50%;background:var(--am-paper)}
.val:last-child::before{background:var(--am-gold)}
.val .n{font-family:var(--am-font-mono);font-size:13px;color:var(--am-gold)}
.val h3{font-size:22px;margin-block:10px 8px}
.val p{color:var(--am-ash);font-size:15.5px}
/* code block */
.code{margin-top:72px;display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center}
.term{background:#0A0C10;border:1px solid #ffffff14;border-radius:16px;padding:22px 24px;font-family:var(--am-font-mono);font-size:14px;line-height:1.9;color:var(--am-ash);direction:ltr;text-align:left}
.term .k{color:var(--am-gold)} .term .s{color:var(--am-signal)} .term .c{color:#6E7681}
.term .bar{display:flex;gap:7px;margin-bottom:14px}.term .bar i{width:10px;height:10px;border-radius:50%;background:#2F353E}
/* contact */
.contact{background:var(--am-mist)}
.contact .wrap{display:grid;grid-template-columns:1.2fr 1fr;gap:56px;align-items:end}
.contact .mail{font-family:var(--am-font-display);font-size:clamp(26px,3.4vw,42px);font-weight:500;letter-spacing:-.01em;direction:ltr;display:inline-block;border-bottom:2px solid var(--am-silicon);margin-top:20px}
.handles{display:grid;gap:10px;font-size:15px}
.handles a{display:flex;justify-content:space-between;border-bottom:1px solid #0e111622;padding-block:10px}
.handles a span:last-child{font-family:var(--am-font-mono);direction:ltr;color:var(--am-slate)}
footer{background:var(--am-silicon);color:var(--am-ash);padding-block:56px 40px;font-size:14px}
footer .wrap{display:flex;align-items:center;gap:28px;flex-wrap:wrap}
footer .bi{height:64px;width:auto}
footer .meta{margin-inline-start:auto;text-align:end}
/* app page */
.apphero .wrap{grid-template-columns:1fr 1fr}
.apphero .appicon{width:112px;height:112px;margin-bottom:24px;box-shadow:0 20px 50px #0008;border-radius:26px}
.store{display:inline-flex;flex-direction:column;line-height:1.2;padding:10px 20px;border-radius:12px;border:1px solid #ffffff33;font-family:var(--am-font-display);font-size:17px;font-weight:600;direction:ltr}
.store small{font-size:11px;font-weight:500;opacity:.7}
.phone{justify-self:center;width:300px;height:620px;background:#050608;border-radius:48px;padding:12px;box-shadow:0 40px 80px #0009,0 0 0 1px #ffffff1a}
.screen{background:#F6F3EA;border-radius:38px;height:100%;overflow:hidden;display:flex;flex-direction:column;color:#1E3A34}
.screen .sh{background:#1E3A34;color:#F1EFEA;padding:46px 20px 18px;font-size:14px;display:flex;justify-content:space-between}
.screen .page{flex:1;padding:22px 22px;display:flex;flex-direction:column;gap:12px}
.screen .ln{height:9px;border-radius:5px;background:#1E3A3433}
.screen .orn{align-self:center;border:1.5px solid #1E3A3466;border-radius:999px;padding:4px 18px;font-size:14px;margin-block:6px}
.screen .prog{margin:16px 22px 26px;height:6px;border-radius:3px;background:#1E3A341f;position:relative}
.screen .prog::after{content:"";position:absolute;inset-block:0;inset-inline-start:0;width:62%;border-radius:3px;background:#C9A54A}
.feat{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:56px}
.feat .card h3{font-size:20px}
.sig{display:flex;align-items:center;gap:12px;color:var(--am-slate);font-size:15px;margin-top:64px;padding-top:28px;border-top:1px solid var(--am-mist)}
.sig .sym{width:44px;height:auto}
:lang(ar) .eyebrow, :lang(ar) .card .cat, :lang(ar) .soon, :lang(ar) .strip{font-family:var(--am-font-ar)}
:lang(ar) .strip b{font-family:var(--am-font-display)}
/* responsive */
@media (max-width:980px){
 .apps{grid-template-columns:repeat(2,1fr)} .values{grid-template-columns:repeat(2,1fr);row-gap:20px} .feat{grid-template-columns:1fr}
 .code,.contact .wrap{grid-template-columns:1fr}
}
@media (max-width:720px){
 .top nav a:not(.lang){display:none}
 .hero{padding-block:128px 72px} .hero .wrap,.apphero .wrap{grid-template-columns:1fr;gap:40px}
 .hero .mark{width:58%;justify-self:start;order:-1}
 .apphero .phone{order:2}
 section{padding-block:76px}
 .apps{grid-template-columns:1fr} .values{grid-template-columns:1fr}
 .strip{gap:28px;margin-top:56px}
 footer .meta{margin-inline-start:0;text-align:start}
}
"""

T = {
 "ar": dict(dir="rtl", lang="ar", title="آرت ميمي · ARTmimi — استوديو تطبيقات",
   nav=["التطبيقات", "الاستوديو", "تواصل"], other=("EN", "index-en.html"),
   eyebrow="استوديو تقنية · الرياض", h1="تطبيقات هادئة، مبنية بدقة.",
   lead="آرت ميمي استوديو سعودي يصمم ويبني تطبيقات للإيمان واللعب والمال والحياة اليومية. هندسة صارمة من الداخل، وتجربة هادئة من الخارج.",
   cta=("شاهد تطبيقاتنا", "تحدث معنا"),
   stats=[("4", "تطبيقات قيد البناء"), ("0", "إعلانات مزعجة"), ("2", "لغتان متكافئتان"), ("100%", "تصميم وتطوير داخلي")],
   apps_h="أربعة عوالم، توقيع واحد.", apps_sub="كل تطبيق له اسمه وشخصيته، ويحمل في زاويته عقدة آرت ميمي: وعدٌ بمستوى واحد من الحِرفة.",
   app_desc={"wird": "وِردك اليومي من القرآن، بلا ضجيج ولا إعلانات.", "madar": "ألغاز هادئة من عُقد ومدارات. دقيقتان تكفيان.",
             "raseed": "ميزانية تفهمك بالعربي، وأرقام تراها بوضوح.", "yawmi": "عادات صغيرة، يوم أهدأ. بلا مؤشرات تلومك."},
   more="اكتشف", soon="قريباً",
   val_h="كيف نبني.", val_sub="أربع قواعد نعود إليها قبل كل سطر كود وكل بكسل.",
   vals=[("هدوء مصمَّم", "لا إشعارات تستدرجك، ولا أنماط مظلمة. التطبيق يخدمك ثم يتركك."),
         ("عربية أولاً", "نصمم بالعربية من البداية، لا نترجم إليها. والإنجليزية تكافئها."),
         ("دقة هندسية", "أداء سريع، واختبارات، وكود نظيف. الجمال يبدأ من الداخل."),
         ("خصوصيتك لك", "أقل قدر من البيانات، تُحفظ على جهازك حين يمكن ذلك.")],
   code_h="خلف كل شاشة، شبكة من القرارات الصغيرة.", code_p="نكتب الكود كما نرسم: بعناية، وبنظام، وبنيّة أن يبقى. نبني تطبيقاتنا بأنفسنا، من الفكرة إلى المتجر.",
   contact_h="لنصنع شيئاً هادئاً معاً.", contact_p="شراكات، وفرص عمل، وأسئلة الصحافة.",
   handles=[("إنستغرام", "@artmimi.studio"), ("تيك توك", "@artmimi.studio"), ("إكس", "@artmimi_studio"), ("لينكدإن", "ARTmimi")],
   foot="© 2026 آرت ميمي. جميع الحقوق محفوظة.", foot2="الرياض، المملكة العربية السعودية"),
 "en": dict(dir="ltr", lang="en", title="ARTmimi · آرت ميمي — App Studio",
   nav=["Apps", "Studio", "Contact"], other=("عربي", "index.html"),
   eyebrow="Technology studio · Riyadh", h1="Calm apps, precisely built.",
   lead="ARTmimi is a Saudi studio designing and building apps for faith, play, money and everyday life. Rigorous engineering inside, a calm experience outside.",
   cta=("See our apps", "Talk to us"),
   stats=[("4", "apps in the making"), ("0", "intrusive ads"), ("2", "equal languages"), ("100%", "designed & built in-house")],
   apps_h="Four worlds, one signature.", apps_sub="Each app has its own name and character, and carries the ARTmimi node in its corner: a promise of one standard of craft.",
   app_desc={"wird": "Your daily Quran reading, without noise or ads.", "madar": "Quiet puzzles of nodes and orbits. Two minutes is enough.",
             "raseed": "A budget that speaks Arabic, numbers you can see clearly.", "yawmi": "Small habits, calmer days. No streaks that blame you."},
   more="Explore", soon="Soon",
   val_h="How we build.", val_sub="Four rules we return to before every line of code and every pixel.",
   vals=[("Designed calm", "No bait notifications, no dark patterns. The app serves you, then lets you go."),
         ("Arabic first", "We design in Arabic from day one, never as a translation. English is its equal."),
         ("Engineering rigour", "Fast, tested, clean code. Beauty starts on the inside."),
         ("Your data is yours", "Collect the minimum, keep it on your device whenever possible.")],
   code_h="Behind every screen, a network of small decisions.", code_p="We write code the way we draw: carefully, systematically, meant to last. We build our apps ourselves, from idea to store.",
   contact_h="Let's make something calm together.", contact_p="Partnerships, careers and press.",
   handles=[("Instagram", "@artmimi.studio"), ("TikTok", "@artmimi.studio"), ("X", "@artmimi_studio"), ("LinkedIn", "ARTmimi")],
   foot="© 2026 ARTmimi. All rights reserved.", foot2="Riyadh, Saudi Arabia"),
}

def head(t, extra_title=None):
    return f"""<!doctype html><html lang="{t['lang']}" dir="{t['dir']}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{extra_title or t['title']}</title>
<link rel="icon" href="../icon/web/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="../tokens/tokens.css"><link rel="stylesheet" href="site.css">
<meta name="theme-color" content="#0E1116"></head><body>"""

def header(t, home):
    lang = t["lang"]
    logo = B.lockup_svg("horizontal", "reverse", "ar" if lang == "ar" else "en")
    return f"""<header class="top"><div class="wrap"><a href="{home}">{inline_svg(logo, 'logo', 'ARTmimi')}</a>
<nav><a href="{home}#apps">{t['nav'][0]}</a><a href="{home}#studio">{t['nav'][1]}</a><a href="{home}#contact">{t['nav'][2]}</a><a class="lang" href="{t['other'][1]}">{t['other'][0]}</a></nav></div></header>"""

def footer(t):
    bi = B.lockup_svg("bilingual", "reverse")
    return f"""<footer><div class="wrap">{inline_svg(bi, 'bi', 'ARTmimi آرت ميمي')}<div class="meta">{t['foot']}<br>{t['foot2']}</div></div></footer></body></html>"""

def page_home(lk):
    t = T[lk]; ar = lk == "ar"
    apps = ""
    for k, nar, nen, car, cen, bg, g in APPS:
        apps += (f'<article class="card">{app_icon(bg, g)}<h3>{nar if ar else nen}</h3><span class="cat">{car if ar else cen}</span>'
                 f'<p>{t["app_desc"][k]}</p>' + (f'<a class="more" href="app.html">{t["more"]}</a>' if k == "wird" else f'<span class="soon">{t["soon"]}</span>') + '</article>')
    vals = "".join(f'<div class="val"><span class="n">0{i+1}</span><h3>{h}</h3><p>{p}</p></div>' for i, (h, p) in enumerate(t["vals"]))
    stats = "".join(f'<div><b>{a}</b>{b}</div>' for a, b in t["stats"])
    handles = "".join(f'<a href="#"><span>{a}</span><span>{b}</span></a>' for a, b in t["handles"])
    term = """<div class="term"><div class="bar"><i></i><i></i><i></i></div>
<span class="c">// artmimi/studio.ts</span><br><span class="k">const</span> studio = { name: <span class="s">'ARTmimi'</span>, city: <span class="s">'Riyadh'</span> };<br>
<span class="k">function</span> ship(app) {<br>&nbsp;&nbsp;<span class="k">return</span> calm(precise(app));<br>}<br>
ship(<span class="s">'wird'</span>); <span class="c">// ✓ App Store · Google Play</span></div>"""
    return head(t) + header(t, "index.html" if ar else "index-en.html") + f"""
<section class="hero"><div class="bg">{mesh()}</div><div class="wrap">
 <div><span class="eyebrow">{t['eyebrow']}</span><h1>{t['h1']}</h1><p class="lead">{t['lead']}</p>
 <div class="btns"><a class="btn gold" href="#apps">{t['cta'][0]}</a><a class="btn ghost" href="#contact">{t['cta'][1]}</a></div></div>
 <div class="mark">{sym(C['paper'], C['gold'])}</div>
</div><div class="wrap sw"><div class="strip">{stats}</div></div></section>
<section id="apps"><div class="wrap">{link_divider()}<h2>{t['apps_h']}</h2><p class="sub">{t['apps_sub']}</p><div class="apps">{apps}</div></div></section>
<section id="studio" class="dark"><div class="wrap">{link_divider()}<h2>{t['val_h']}</h2><p class="sub">{t['val_sub']}</p><div class="values">{vals}</div>
 <div class="code"><div><h2 style="font-size:30px">{t['code_h']}</h2><p class="sub">{t['code_p']}</p></div>{term}</div></div></section>
<section id="contact" class="contact"><div class="wrap"><div>{link_divider()}<h2>{t['contact_h']}</h2><p class="sub">{t['contact_p']}</p>
 <a class="mail" href="mailto:hello@artmimi.studio">hello@artmimi.studio</a></div><div class="handles">{handles}</div></div></section>
""" + footer(t)

def page_app():
    t = T["ar"]; k, nar, nen, car, cen, bg, g = APPS[0]
    feats = [("وِرد يومي يناسبك", "حدد مقدار وِردك، ويتابع التطبيق تقدمك بهدوء دون أن يلومك."),
             ("مصحف واضح ومريح", "خط عثماني واضح، ووضع ليلي، وحجم يتكيف مع عينيك."),
             ("بلا إعلانات، بلا حسابات", "لا إعلانات ولا تسجيل. بياناتك تبقى على جهازك.")]
    fc = "".join(f'<article class="card"><span class="cat">0{i+1}</span><h3>{h}</h3><p>{p}</p></article>' for i, (h, p) in enumerate(feats))
    lines = "".join(f'<div class="ln" style="width:{w}%;margin-inline-start:auto"></div>' for w in (100, 92, 100, 86, 100, 95, 70))
    lines2 = "".join(f'<div class="ln" style="width:{w}%;margin-inline-start:auto"></div>' for w in (100, 97, 88, 100, 60))
    return head(t, "وِرد — من آرت ميمي") + header(t, "index.html") + f"""
<section class="hero apphero"><div class="bg">{mesh(seed=4)}</div><div class="wrap">
 <div>{app_icon(bg, g, 112)}<span class="eyebrow">تطبيق من آرت ميمي · القرآن الكريم</span><h1>وِرد</h1>
 <p class="lead">رفيقك اليومي لقراءة القرآن الكريم. تطبيق هادئ، بلا إعلانات، يحفظ وِردك ويذكّرك بلطف.</p>
 <div class="btns"><a class="store" href="#"><small>Download on the</small>App Store</a><a class="store" href="#"><small>Get it on</small>Google Play</a></div></div>
 <div class="phone"><div class="screen"><div class="sh"><span>وِرد</span><span class="mono" style="direction:ltr">٣/٥</span></div>
  <div class="page"><span class="orn">سورة البقرة</span>{lines}<span class="orn" style="font-size:12px">الجزء الأول</span>{lines2}</div>
  <div class="prog"></div></div></div>
</div></section>
<section><div class="wrap">{link_divider()}<h2>صُمم ليبقى معك كل يوم.</h2><p class="sub">ثلاثة أشياء فقط، متقنة.</p><div class="feat">{fc}</div>
<div class="sig">{sym(C['silicon'], C['gold_deep'])}<span>وِرد من آرت ميمي. استوديو تطبيقات سعودي يصنع تطبيقات هادئة ودقيقة.</span></div></div></section>
""" + footer(t)

def main():
    am.save(f"{W}/site.css", CSS)
    am.save(f"{W}/index.html", page_home("ar"))
    am.save(f"{W}/index-en.html", page_home("en"))
    am.save(f"{W}/app.html", page_app())
    shots = []
    for p in ("index", "index-en", "app"):
        shots.append({"in": f"{W}/{p}.html", "out": f"{W}/screenshots/{p}-desktop-1440.png", "w": 1440})
        shots.append({"in": f"{W}/{p}.html", "out": f"{W}/screenshots/{p}-mobile-390.png", "w": 390})
    os.makedirs(f"{W}/screenshots", exist_ok=True)
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();
for(const j of {json.dumps(shots)}){{const p=await b.newPage({{viewport:{{width:j.w,height:900}},deviceScaleFactor:1}});
await p.goto('file://'+j.in);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
await p.screenshot({{path:j.out,fullPage:true,animations:'disabled'}});await p.close();}}await b.close();}})();"""
    am.save("/tmp/claude-0/webshots.js", js)
    subprocess.run(["node", "/tmp/claude-0/webshots.js"], check=True, cwd=os.path.dirname(__file__))

if __name__ == "__main__":
    main(); print("ok")
