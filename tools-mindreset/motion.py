"""Stage 2, motion (brief §8): the logo reveal for direction K, as Lottie + MP4.

Story: the app's current mark (BrandRing, src/ui/Brand.tsx: five round-capped arcs) fades in and folds into the brain.
Each stroke keeps its colour and quadrant and settles one after another; the blue arc, which has no place in the
brain, draws in toward its middle and fades. The last frame is exactly the static mark (brain6.top_strokes()).

Timing and curves come from the app's src/theme/motion.ts (no new numbers):
    fast 150 · normal 250 · appear 450 · calm 900 · stagger 70
    inOut  (0.65, 0, 0.35, 1)  things that move from A to B while visible  -> the fold
    exit   (0.5, 0, 0.75, 0)   things leaving                               -> the blue arc
    out    (0.25, 1, 0.5, 1)   things entering                              -> short version, reduced fade, wordmark
Keyframes sit on whole frames at 60 fps, so the last frame of each version is the finished mark, not 99.9 % of it.

Outputs (mind-reset-brand/motion/):
    logo-reveal.json / -light.json      1.35 s (81 frames), 60 fps, 1024 x 1024, transparent
    logo-short.json / -light.json       0.48 s (29 frames), for later launches
    logo-reduced.json / -light.json     0.17 s (10 frames) fade, for reduce motion
    logo-reveal.mp4, logo-reveal-light.mp4, logo-short.mp4 (1080 x 1080), splash-reveal.mp4 (1080 x 1920)
    logo-reveal-sound.mp4               the reveal with the sound logo, to check the sync
    frames.png                          frame strip + timing chart for the guide

Every MP4 frame is rendered by lottie-web playing the JSON above, so the video also validates the Lottie files.

    npm install lottie-web@5 --prefix <somewhere>          (once; outside the repo)
    LOTTIE_JS=<somewhere>/node_modules/lottie-web/build/player/lottie.min.js python3 tools-mindreset/motion.py
"""
import json
import math
import os
import shutil
import subprocess
import tempfile

from brain5 import ORDER, SKILL_DARK, SKILL_LIGHT, ring_strokes
from brain6 import top_brain, top_strokes
from directions import FONT_CSS
from marks import INK, PAPER, PEARL, tagline, wordmark

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "mind-reset-brand", "motion")
LOTTIE_JS = os.environ.get("LOTTIE_JS", "/tmp/claude-0/s/848717869348/scratchpad/node_modules/lottie-web/build/player/lottie.min.js")

FPS = 60
SIZE = 1024
K = SIZE / 100                      # the mark is drawn in a 100 x 100 box
MARK_SW = 8.0                       # brain6 stroke

# src/theme/motion.ts
CURVES = {"out": (0.25, 1, 0.5, 1), "outExpo": (0.16, 1, 0.3, 1), "inOut": (0.65, 0, 0.35, 1), "exit": (0.5, 0, 0.75, 0)}
STAGGER, FAST, NORMAL, APPEAR, CALM = 70, 150, 250, 450, 900

# the reveal
HOLD = FAST                         # the familiar ring fades in, in place, for one beat before anything moves
FOLD = CALM                         # each stroke's ring -> brain move (inOut); the first thing users see moves calmly
SPLASH = 1500                       # splash only: the wordmark arrives 1000 -> 1450 ms (appear, out)
WORD_IN = 1000
# sound logo (mind-reset-brand/sound/sound-logo.wav, 1.8 s): four rising notes at 0/120/240/360 ms, the settling chord at
# 620 ms and its third (E5) at 700 ms. Started at 430 ms, when the last stroke starts to move, the chord lands at 1050 ms,
# when the strokes are on average 95 % home, and E5 at 1130 ms, when the last one is.
SOUND_AT = 430
SOUND_LOGO = os.path.join(os.path.dirname(HERE), "mind-reset-brand", "sound", "sound-logo.wav")


def fr(ms):
    return ms * FPS / 1000


def frame(ms):
    return round(fr(ms))


def ms_of(frames):
    return frames * 1000 / FPS


# ── geometry ────────────────────────────────────────────────────────────────
def app_ring():
    """BrandRing at its default size 22 / stroke 3.4, scaled into the 100 box: same radius, stroke and gaps."""
    size, st = 22.0, 3.4
    k = 100 / size
    r, sw = (size - st) / 2 * k, st * k
    return ring_strokes(sw=sw, gap=math.radians(12) * r, r=r), sw


def dedupe(pts):
    out = [pts[0]]
    for p in pts[1:]:
        if math.dist(p, out[-1]) > 1e-6:
            out.append(p)
    return out


def fractions(pts):
    acc = [0.0]
    for p, q in zip(pts, pts[1:]):
        acc.append(acc[-1] + math.dist(p, q))
    return [a / acc[-1] for a in acc]


def at(pts, f):
    fs = fractions(pts)
    for i in range(1, len(pts)):
        if fs[i] >= f:
            t = (f - fs[i - 1]) / ((fs[i] - fs[i - 1]) or 1)
            return (pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t)
    return pts[-1]


def pair(ring_pts, brain_pts):
    """Give the ring arc exactly the brain stroke's vertices (same count, same length fractions), in the direction
    that travels least. The brain side is the static mark's own polyline, so the last frame is the mark itself."""
    b = dedupe(brain_pts)
    fs = fractions(b)
    best = None
    for r in (ring_pts, list(reversed(ring_pts))):
        a = [at(r, f) for f in fs]
        cost = sum(math.dist(p, q) for p, q in zip(a, b))
        if best is None or cost < best[0]:
            best = (cost, a)
    return best[1], b


# ── bodymovin helpers ───────────────────────────────────────────────────────
def shape(pts):
    n = len(pts)
    return {"c": False, "v": [[round(x * K, 3), round(y * K, 3)] for x, y in pts], "i": [[0, 0]] * n, "o": [[0, 0]] * n}


def anim(kfs, curve):
    """kfs = [(ms, value), (ms, value)]; value is a list (or a shape dict). One eased segment."""
    (t0, v0), (t1, v1) = kfs
    x1, y1, x2, y2 = CURVES[curve]
    return {"a": 1, "k": [{"t": frame(t0), "s": v0, "o": {"x": [x1], "y": [y1]}, "i": {"x": [x2], "y": [y2]}},
                          {"t": frame(t1), "s": v1}]}


def static(v):
    return {"a": 0, "k": v}


def rgba(hex_):
    h = hex_.lstrip("#")
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [1]


def group(name, path, stroke_hex, width, trim=None, opacity=None):
    items = [{"ty": "sh", "nm": "path", "ks": path}]
    if trim:
        items.append({"ty": "tm", "nm": "trim", "s": trim[0], "e": trim[1], "o": static(0), "m": 1})
    items.append({"ty": "st", "nm": "stroke", "c": static(rgba(stroke_hex)), "o": opacity or static(100),
                  "w": width, "lc": 2, "lj": 2, "ml": 4, "bm": 0})
    items.append({"ty": "tr", "p": static([0, 0]), "a": static([0, 0]), "s": static([100, 100]), "r": static(0),
                  "o": static(100), "sk": static(0), "sa": static(0)})
    return {"ty": "gr", "nm": name, "it": items}


def layer(ind, name, grp, op, opacity=None):
    return {"ddd": 0, "ind": ind, "ty": 4, "nm": name, "sr": 1, "ao": 0, "bm": 0, "ip": 0, "op": op, "st": 0,
            "ks": {"o": opacity or static(100), "r": static(0), "p": static([0, 0, 0]), "a": static([0, 0, 0]),
                   "s": static([100, 100, 100])}, "shapes": [grp]}


def comp(name, layers, op):
    return {"v": "5.7.4", "fr": FPS, "ip": 0, "op": op, "w": SIZE, "h": SIZE, "nm": name, "ddd": 0,
            "assets": [], "layers": layers, "markers": []}


# ── the three versions ──────────────────────────────────────────────────────
def starts():
    return {k: HOLD + i * STAGGER for i, k in enumerate(ORDER)}


def reveal(colors):
    ring, ring_sw = app_ring()
    brain = top_strokes()
    st = starts()
    op = max(frame(st[k] + (FOLD if k in brain else APPEAR)) for k in ORDER) + 1
    layers = []
    for k in ORDER:
        if k in brain:
            a, b = pair(ring[k], brain[k])
            path = anim([(st[k], [shape(a)]), (st[k] + FOLD, [shape(b)])], "inOut")
            width = anim([(st[k], [ring_sw * K]), (st[k] + FOLD, [MARK_SW * K])], "inOut")
            g = group(k, path, colors[k], width)
        else:   # blue: draws in toward its middle and fades, in place
            t0, t1 = st[k], st[k] + APPEAR
            g = group(k, static(shape(dedupe(ring[k]))), colors[k], static(ring_sw * K),
                      trim=(anim([(t0, [0]), (t1, [50])], "exit"), anim([(t0, [100]), (t1, [50])], "exit")),
                      opacity=anim([(t0, [100]), (t1, [0])], "exit"))
        # every version starts on an empty frame, so it follows a background-only native splash without a cut
        layers.append(layer(len(layers) + 1, k, g, op, anim([(0, [0]), (HOLD, [100])], "out")))
    return comp("MIND RESET logo reveal", layers, op)


def short(colors):
    """Later launches: the brain draws itself on, stroke after stroke (normal 250 ms, out, stagger 70)."""
    brain = top_strokes()
    keys = [k for k in ORDER if k in brain]
    op = frame((len(keys) - 1) * STAGGER + NORMAL) + 1
    layers = []
    for i, k in enumerate(keys):
        t0 = i * STAGGER
        g = group(k, static(shape(dedupe(brain[k]))), colors[k], static(MARK_SW * K),
                  trim=(static(0), anim([(t0, [0]), (t0 + NORMAL, [100])], "out")),
                  opacity=anim([(t0, [0]), (t0 + FAST, [100])], "out"))
        layers.append(layer(i + 1, k, g, op))
    return comp("MIND RESET logo short", layers, op)


def reduced(colors):
    """Reduce motion: no movement, the finished mark fades in over fast (150 ms), as the app's reduced transitions do."""
    brain = top_strokes()
    op = frame(FAST) + 1
    fade = anim([(0, [0]), (FAST, [100])], "out")
    layers = [layer(i + 1, k, group(k, static(shape(dedupe(brain[k]))), colors[k], static(MARK_SW * K)), op, fade)
              for i, k in enumerate(k for k in ORDER if k in brain)]
    return comp("MIND RESET logo reduced", layers, op)


# ── rendering ───────────────────────────────────────────────────────────────
def bez(curve, x):
    """y for x on a CSS cubic-bezier (for the splash wordmark overlay, computed here, not in the page)."""
    x1, y1, x2, y2 = CURVES[curve]
    lo, hi = 0.0, 1.0
    for _ in range(60):
        t = (lo + hi) / 2
        bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3
        lo, hi = (t, hi) if bx < x else (lo, t)
    t = (lo + hi) / 2
    return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3


def page(data, w, h, bg, box, overlay="", over=None):
    """One lottie-web player in a w x h page; box = (x, y, size) of the 1024 comp; window.seek(f) pins a frame."""
    x, y, s = box
    over_js = json.dumps(over or [])
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
html,body{{margin:0;background:{bg};width:{w}px;height:{h}px;overflow:hidden}}
#a{{position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px}} #o{{position:absolute;left:0;top:0}}</style>
<script src="file://{LOTTIE_JS}"></script></head><body><div id="a"></div>{overlay}
<script>
const OVER = {over_js};
const anim = lottie.loadAnimation({{container: document.getElementById('a'), renderer: 'svg', loop: false, autoplay: false,
  animationData: {json.dumps(data)}}});
window.seek = f => {{
  anim.goToAndStop(Math.min(f, anim.totalFrames - 1), true);
  const o = document.getElementById('o');
  if (o && OVER.length) {{ const v = OVER[Math.min(f, OVER.length - 1)]; o.style.opacity = v[0]; o.style.transform = `translateY(${{v[1]}}px)`; }}
}};
const ready = () => {{ window.seek(0); window.__ready = true; }};
if (anim.isLoaded) ready(); else anim.addEventListener('DOMLoaded', ready);
</script></body></html>'''


def splash_overlay(w, h, mark_box):
    """Wordmark + Arabic tagline under the mark, as outlines (same construction as the lockups)."""
    x, y, s = mark_box
    wm, ww, wh = wordmark("K", PEARL, size=96)
    sc = 560 / ww
    tg, tw, th = tagline("K", PEARL, size=96 * 0.556)
    top = y + s + 64
    tag_top = top + wh * sc + 30
    return (f'<svg id="o" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="opacity:0">'
            f'<g transform="translate({(w - 560) / 2:.2f} {top:.2f}) scale({sc:.4f})">{wm}</g>'
            f'<g transform="translate({(w - tw * sc) / 2:.2f} {tag_top:.2f}) scale({sc:.4f})" opacity=".78">{tg}</g></svg>')


def frames_sheet(data):
    """Frame strip (RTL, like the explorations) + timing chart, rendered with lottie-web."""
    end = ms_of(data["op"] - 1)
    times = [(HOLD, "الحلقة الحالية"), (450, ""), (700, ""), (950, ""), (end, "الشعار")]
    cells = "".join(f'<div class="f"><div class="p" id="p{i}"></div><b dir="ltr">{ms:.0f} ms</b><span>{lab}</span></div>'
                    for i, (ms, lab) in enumerate(times))
    names = dict(focus="التركيز", memory="الذاكرة", logic="المنطق", speed="السرعة", deep="التركيز العميق")
    st = starts()
    rows = [("الحلقة كلها", "#8B96AA", 0, HOLD, "تظهر · out · 150")]
    rows += [(names[k], SKILL_DARK[k], st[k], st[k] + (APPEAR if k == "logic" else FOLD),
             "ينكمش ويتلاشى · exit · 450" if k == "logic" else "ينثني إلى مكانه · inOut · 900") for k in ORDER]
    rows.append(("الاسم (شاشة البداية)", PEARL, WORD_IN, WORD_IN + APPEAR, "يظهر ويرتفع قليلاً · out · 450"))
    rows.append(("التوقيع الصوتي", "#8B96AA", SOUND_AT, SOUND_AT + 1800, "تصعد أربع نغمات، ثم يستقر التآلف عند 1050، وينتهي الصوت عند 2230"))
    X0, W, RH, T = 30, 1300, 46, 1600
    sx = lambda ms: X0 + W - ms / T * W          # time runs right to left
    bars = ""
    for i, (n, c, a, b, note) in enumerate(rows):
        b = min(b, T)
        y = 40 + i * RH
        bars += (f'<rect x="{sx(b):.1f}" y="{y}" width="{sx(a) - sx(b):.1f}" height="26" rx="13" fill="{c}"/>'
                 f'<text x="{sx(a) + 12:.1f}" y="{y + 19}" class="n" text-anchor="start">{n}</text>'
                 f'<text x="{sx(a) - 14:.1f}" y="{y + 18}" class="m" text-anchor="start">{note}</text>')
    ticks = "".join(f'<line x1="{sx(t):.1f}" x2="{sx(t):.1f}" y1="30" y2="{40 + len(rows) * RH}" class="g"/>'
                    f'<text x="{sx(t):.1f}" y="{60 + len(rows) * RH}" class="t" text-anchor="middle">{t}</text>'
                    for t in range(0, T + 1, 100))
    mark_end = (f'<line x1="{sx(end):.1f}" x2="{sx(end):.1f}" y1="24" y2="{44 + len(rows) * RH}" class="e"/>'
                f'<text x="{sx(end) - 8:.1f}" y="20" class="t" text-anchor="end">الشعار مكتمل {end:.0f}</text>')
    chart_h = 80 + len(rows) * RH
    players = "".join(
        f"(function () {{ const a = lottie.loadAnimation({{container: document.getElementById('p{i}'), renderer: 'svg',"
        f" loop: false, autoplay: false, animationData: DATA}}); const go = () => {{ a.goToAndStop({min(fr(ms), data['op'] - 1):.3f}, true); done(); }};"
        f" if (a.isLoaded) go(); else a.addEventListener('DOMLoaded', go); }})();"
        for i, (ms, _) in enumerate(times))
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;background:#070b12;padding:36px;font-family:Plex;color:#cfd6e4;width:1528px}}
h1{{font-size:28px;margin:0 0 6px;direction:rtl}} .sub{{direction:rtl;color:#8b96aa;margin:0 0 22px;font-size:17px}}
.s{{display:flex;direction:rtl;justify-content:space-between;background:{INK};border-radius:22px;padding:28px 34px 18px}}
.f{{display:flex;flex-direction:column;align-items:center;gap:4px}} .p{{width:250px;height:250px}}
.f b{{font:600 17px PlexL;color:#cfd6e4}} .f span{{font-size:15px;color:#8b96aa;height:22px}}
.c{{margin-top:22px;background:#0d1420;border-radius:22px;padding:18px 24px}}
.n{{font:600 16px Plex;fill:#cfd6e4}} .m{{font:600 14px Plex;fill:#0E1624;opacity:.72;direction:rtl;unicode-bidi:embed}} .t{{font:500 13px PlexL;fill:#6d7890}}
.g{{stroke:#1f2a3c;stroke-width:1}} .e{{stroke:#cfd6e4;stroke-width:1.5;stroke-dasharray:4 4}}</style>
<script src="file://{LOTTIE_JS}"></script></head><body>
<h1>ظهور الشعار المتحرك · 1.35 ثانية</h1>
<p class="sub">الحلقة الحالية تنثني دماغاً. كل خط يتحرك بعد الذي قبله بـ 70 ms، والأزرق ينكمش ويتلاشى. المنحنيات والمدد من motion.ts.</p>
<div class="s">{cells}</div>
<div class="c"><svg width="1480" height="{chart_h}">{ticks}{mark_end}{bars}</svg></div>
<script>const DATA = {json.dumps(data)}; let n = 0; function done() {{ if (++n === {len(times)}) window.__ready = true; }}
{players}</script></body></html>''', 36 * 2 + 28 + 6 + 17 + 22 + 30 + 316 + 22 + 36 + chart_h + 24


def ffmpeg(frames_dir, out):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", os.path.join(frames_dir, "frame-%04d.png"),
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow", "-movflags", "+faststart",
                    out], check=True)


def ffmpeg_sound(frames_dir, out, video_ms, hold_ms):
    """The reveal with the sound logo, last frame held until the sound ends: for checking the sync, not for the app."""
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", os.path.join(frames_dir, "frame-%04d.png"),
                    "-i", SOUND_LOGO, "-filter_complex",
                    f"[0:v]tpad=stop_mode=clone:stop_duration={hold_ms / 1000:.3f}[v];[1:a]adelay={SOUND_AT}:all=1,apad[a]",
                    "-map", "[v]", "-map", "[a]", "-t", f"{(video_ms + hold_ms) / 1000:.3f}",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "slow",
                    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)


def flash_check(tmp, dirs, grid=4):
    """WCAG 2.3.1 general flash. A transition is a change in relative luminance of 10 % or more, the darker state below
    0.80, opposite in direction to the one before; a flash is a pair of opposing transitions. Counted per region (a 4 x 4
    grid, each tile larger than the 25 % of 10 degrees of view the rule names) in any one-second window.
    WCAG allows 3 flashes a second; the app's own budget (src/theme/flashSafety.ts) is 1."""
    import numpy as np
    from PIL import Image
    lut = [((c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4) for c in range(256)]
    lut = np.array(lut)
    worst, report = 0, {}
    for d in dirs:
        vid_worst = 0
        lum = []
        for f in sorted(os.listdir(d)):
            im = np.asarray(Image.open(os.path.join(d, f)).convert("RGB").reduce(8))
            y = lut[im] @ np.array([0.2126, 0.7152, 0.0722])
            h, w = y.shape
            lum.append([y[i * h // grid:(i + 1) * h // grid, j * w // grid:(j + 1) * w // grid].mean()
                        for i in range(grid) for j in range(grid)])
        lum = np.array(lum)
        for t in range(lum.shape[1]):
            series, events, ref, direction = lum[:, t], [], lum[0, t], 0
            for i, v in enumerate(series):
                if abs(v - ref) >= 0.1 and min(v, ref) < 0.8:
                    sgn = 1 if v > ref else -1
                    if sgn != direction:
                        events.append(i)
                        direction = sgn
                    ref = v
                elif (v - ref) * direction > 0:
                    ref = v
            per_s = max((sum(1 for e in events if s0 <= e < s0 + FPS) // 2 for s0 in range(len(series))), default=0)
            vid_worst = max(vid_worst, per_s)
        worst = max(worst, vid_worst)
        report[os.path.basename(d)] = vid_worst
        step = np.abs(np.diff(lum, axis=0)).max() if len(lum) > 1 else 0
        print(f"{os.path.basename(d)}: {vid_worst} flashes in any second; largest frame-to-frame change in a region "
              f"{step:.4f} relative luminance")
    assert worst <= 1, report          # SAFE_FLASHES_PER_SECOND in the app
    return report


def main():
    if not os.path.exists(LOTTIE_JS):
        raise SystemExit(f"lottie-web not found at {LOTTIE_JS}; see the module docstring")
    os.makedirs(OUT, exist_ok=True)
    files = {}
    for suffix, colors in (("", SKILL_DARK), ("-light", SKILL_LIGHT)):
        files[f"logo-reveal{suffix}"] = reveal(colors)
        files[f"logo-short{suffix}"] = short(colors)
        files[f"logo-reduced{suffix}"] = reduced(colors)
    for name, data in files.items():
        with open(os.path.join(OUT, f"{name}.json"), "w") as f:
            json.dump(data, f, separators=(",", ":"))

    tmp = tempfile.mkdtemp(prefix="motion-", dir=os.environ.get("MOTION_TMP"))
    jobs, videos = [], []

    def job(name, data, w, h, bg, box, n, overlay="", over=None, out=None):
        html = os.path.join(tmp, f"{name}.html")
        with open(html, "w") as f:
            f.write(page(data, w, h, bg, box, overlay, over))
        d = os.path.join(tmp, name)
        jobs.append({"html": html, "w": w, "h": h, "outDir": d, "frames": list(range(n))})
        videos.append((d, out or os.path.join(OUT, f"{name}.mp4")))

    sq = (28, 28, 1024)                          # 1024 comp centred in 1080
    for name in ("logo-reveal", "logo-reveal-light", "logo-short"):
        job(name, files[name], 1080, 1080, PAPER if name.endswith("-light") else INK, sq, files[name]["op"])
    mark_box = (310, 560, 460)
    over = []
    for i in range(frame(SPLASH)):
        u = min(1, max(0, (i * 1000 / FPS - WORD_IN) / APPEAR))
        e = bez("out", u) if u > 0 else 0
        over.append((round(e, 4), round(16 * (1 - e), 2)))
    job("splash-reveal", files["logo-reveal"], 1080, 1920, INK, mark_box, frame(SPLASH),
        overlay=splash_overlay(1080, 1920, mark_box), over=over)
    sheet, sheet_h = frames_sheet(files["logo-reveal"])
    sheet_html = os.path.join(tmp, "frames.html")
    with open(sheet_html, "w") as f:
        f.write(sheet)
    jobs.append({"html": sheet_html, "w": 1600, "h": sheet_h, "out": os.path.join(OUT, "frames.png")})
    # the static mark, for the last-frame check
    still = os.path.join(tmp, "static.html")
    with open(still, "w") as f:
        f.write(f'<!doctype html><html><body style="margin:0;background:{INK}"><svg style="position:absolute;left:28px;top:28px" '
                f'width="1024" height="1024" viewBox="0 0 100 100">{top_brain()}</svg><script>window.__ready=true</script></body></html>')
    jobs.append({"html": still, "w": 1080, "h": 1080, "out": os.path.join(tmp, "static.png")})
    # every Lottie file, played by lottie-web to its last frame (the ones without a video are checked here)
    for name, data in files.items():
        html = os.path.join(tmp, f"valid-{name}.html")
        bg = PAPER if name.endswith("-light") else INK
        with open(html, "w") as f:
            f.write(page(data, 540, 540, bg, (14, 14, 512)).replace("window.seek(0); window.__ready", f"window.seek({data['op'] - 1}); window.__ready"))
        jobs.append({"html": html, "w": 540, "h": 540, "out": os.path.join(tmp, f"valid-{name}.png")})
    jf = os.path.join(tmp, "jobs.json")
    with open(jf, "w") as f:
        json.dump(jobs, f)
    subprocess.run(["node", os.path.join(HERE, "motion_render.js"), jf], check=True)
    for d, out in videos:
        ffmpeg(d, out)
    if os.path.exists(SOUND_LOGO):
        reveal_ms = ms_of(files["logo-reveal"]["op"])
        ffmpeg_sound(os.path.join(tmp, "logo-reveal"), os.path.join(OUT, "logo-reveal-sound.mp4"), reveal_ms,
                     SOUND_AT + 1800 - reveal_ms)

    flash_check(tmp, [d for d, _ in videos])

    # check: the reveal's last frame is the static mark
    from PIL import Image, ImageChops
    last = sorted(os.listdir(os.path.join(tmp, "logo-reveal")))[-1]
    a = Image.open(os.path.join(tmp, "logo-reveal", last)).convert("RGB")
    b = Image.open(os.path.join(tmp, "static.png")).convert("RGB")
    diff = ImageChops.difference(a, b).convert("L")
    hist = diff.histogram()
    over_8 = sum(hist[9:]) / (a.width * a.height)
    print(f"last frame vs static mark: {over_8:.4%} of pixels differ by more than 8/255")
    for name in files:
        im = Image.open(os.path.join(tmp, f"valid-{name}.png")).convert("RGB")
        bgc = im.getpixel((2, 2))
        raw = im.tobytes()
        pixels = zip(raw[0::3], raw[1::3], raw[2::3])
        inked = sum(1 for px in pixels if max(abs(a - b) for a, b in zip(px, bgc)) > 40) / (im.width * im.height)
        assert inked > 0.03, (name, inked)
        print(f"{name}.json plays; last frame {inked:.1%} inked")
    for k in ("logo-reveal", "splash-reveal"):
        for i, ms in ((0, 0), (round(fr(650)), 650), (None, "end")):
            src = sorted(os.listdir(os.path.join(tmp, k)))[-1 if i is None else i]
            shutil.copy(os.path.join(tmp, k, src), os.path.join(tmp, f"check-{k}-{ms}.png"))
    print("checks in", tmp)


if __name__ == "__main__":
    main()
