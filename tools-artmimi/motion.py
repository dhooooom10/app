"""motion/: 2-second logo reveal — animated SVG (CSS), MP4 (frames via Playwright + ffmpeg) and Lottie JSON.
Story: nodes light up one by one → the links draw between them (the «M») → two pulses travel → the new gold node connects → wordmark settles.
"""
import json, math, os, re, subprocess
import am, brand as B

R = am.ROOT; OUT = f"{R}/motion"
W = H = 1080; FPS = 30; FRAMES = 60
INK, ACC, BG = B.C["paper"], B.C["gold"], B.C["silicon"]

# layout: symbol centred above wordmark
SX, SY, SW_, SH = B.SYM_BOX
S = 560 / SW_                      # symbol width 560px
OX = W / 2 - (SX + SW_ / 2) * S
OY = 330 - (SY + SH / 2) * S
def P(x, y): return (OX + x * S, OY + y * S)
WM_BODY, WM_BB = B.wordmark_en(INK, ACC)
WS = 520 / (WM_BB[2] - WM_BB[0])
WX = W / 2 - (WM_BB[0] + (WM_BB[2] - WM_BB[0]) / 2) * WS
WY = 760 - (WM_BB[1] + (WM_BB[3] - WM_BB[1]) / 2) * WS

NODE_T = [0.00, 0.12, 0.24, 0.36, 0.48]   # seconds
LINE_T = (0.15, 0.85)
DOT_T = [0.95, 1.10]
NEW_T = 1.22
WM_T = (1.35, 1.95)

def css_svg():
    pts = [P(x, y) for x, y in B.NODES]
    seglen = sum(math.dist(pts[i], pts[i + 1]) for i in range(4))
    nr, ar, sw = B.NR * S, B.AR * S, B.SW * S
    st = f"""<style>
 .n{{transform-box:fill-box;transform-origin:center;transform:scale(0);animation:pop .32s cubic-bezier(.2,.9,.25,1.4) forwards}}
 .l{{stroke-dasharray:{seglen:.1f};stroke-dashoffset:{seglen:.1f};animation:draw {LINE_T[1]-LINE_T[0]:.2f}s cubic-bezier(.6,0,.2,1) {LINE_T[0]}s forwards}}
 .d{{opacity:0;animation:fade .18s ease-out forwards}}
 .w{{opacity:0;transform:translateY(24px);animation:rise {WM_T[1]-WM_T[0]:.2f}s cubic-bezier(.2,.7,.1,1) {WM_T[0]}s forwards}}
 @keyframes pop{{to{{transform:scale(1)}}}} @keyframes draw{{to{{stroke-dashoffset:0}}}} @keyframes fade{{to{{opacity:1}}}}
 @keyframes rise{{to{{opacity:1;transform:translateY(0)}}}}
 @media (prefers-reduced-motion: reduce){{.n,.l,.d,.w{{animation-duration:.01s!important;animation-delay:0s!important}}}}
</style>"""
    s = f'<rect width="{W}" height="{H}" fill="{BG}"/>'
    s += f'<polyline class="l" points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="none" stroke="{INK}" stroke-width="{sw:.1f}" stroke-linejoin="round" stroke-linecap="round"/>'
    for (x, y), t in zip(pts, NODE_T):
        s += f'<circle class="n" style="animation-delay:{t}s" cx="{x:.1f}" cy="{y:.1f}" r="{nr:.1f}" fill="{INK}"/>'
    x1 = 72 + B.NR + 4.2; x2 = B.NEW[0] - B.AR - 4
    for i, t in enumerate(DOT_T):
        dx = x1 + (x2 - x1) * i
        x, y = P(dx, 22); s += f'<circle class="d" style="animation-delay:{t}s" cx="{x:.1f}" cy="{y:.1f}" r="{sw*0.45:.1f}" fill="{ACC}"/>'
    x, y = P(*B.NEW); s += f'<circle class="n" style="animation-delay:{NEW_T}s" cx="{x:.1f}" cy="{y:.1f}" r="{ar:.1f}" fill="{ACC}"/>'
    s += f'<g class="w"><g transform="translate({WX:.2f} {WY:.2f}) scale({WS:.4f})">{WM_BODY}</g></g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{st}{s}</svg>'

# ───────── Lottie ─────────
def kf(t0, t1, v0, v1, ease=(0.2, 0.7, 0.1, 1.0)):
    return [{"t": round(t0 * FPS, 2), "s": v0, "o": {"x": [ease[0]], "y": [ease[1]]}, "i": {"x": [ease[2]], "y": [ease[3]]}},
            {"t": round(t1 * FPS, 2), "s": v1}]

def static(v): return {"a": 0, "k": v}
def anim(k): return {"a": 1, "k": k}

def tr(p=(0, 0), s=None, o=None, a=(0, 0)):
    return {"ty": "tr", "p": static(list(p)), "a": static(list(a)), "s": s or static([100, 100]), "r": static(0), "o": o or static(100), "sk": static(0), "sa": static(0)}

def layer(ind, name, shapes, ks=None, ip=0):
    return {"ddd": 0, "ind": ind, "ty": 4, "nm": name, "sr": 1, "ip": ip, "op": FRAMES, "st": 0, "bm": 0,
            "ks": ks or {"o": static(100), "r": static(0), "p": static([0, 0, 0]), "a": static([0, 0, 0]), "s": static([100, 100, 100])},
            "shapes": shapes}

def hexrgb(h): h = h.lstrip("#"); return [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)] + [1]

def circle_layer(ind, name, c, r, col, t):
    k = [{"t": round(t * FPS, 2), "s": [0, 0, 100], "o": {"x": [0.2], "y": [0.9]}, "i": {"x": [0.25], "y": [1.4]}},
         {"t": round((t + 0.32) * FPS, 2), "s": [100, 100, 100]}]
    ks = {"o": static(100), "r": static(0), "p": static([c[0], c[1], 0]), "a": static([0, 0, 0]), "s": anim(k)}
    return layer(ind, name, [{"ty": "gr", "it": [{"ty": "el", "p": static([0, 0]), "s": static([2 * r, 2 * r])},
                                                  {"ty": "fl", "c": static(hexrgb(col)), "o": static(100)}, tr()]}], ks)

def parse_path(d, xf):
    """SVG path (M L Q C Z, absolute — as produced by SVGPathPen) → list of lottie shape dicts."""
    toks = re.findall(r"[MLHVQCZ]|-?\d*\.?\d+(?:e-?\d+)?", d)
    shapes = []; cur = None; i = 0; cmd = None; pos = (0, 0)
    def new():
        return {"v": [], "i": [], "o": [], "c": True}
    def add(pt, inn=None):
        x, y = xf(pt)
        cur["v"].append([x, y]); cur["o"].append([0, 0])
        cur["i"].append([inn[0] - x, inn[1] - y] if inn else [0, 0])
    while i < len(toks):
        t = toks[i]
        if t in ("M","L","H","V","Q","C","Z"): cmd = t; i += 1
        if cmd == "Z":
            if cur and len(cur["v"]) > 1 and cur["v"][0] == cur["v"][-1]:
                cur["i"][0] = cur["i"][-1]; cur["v"].pop(); cur["i"].pop(); cur["o"].pop()
            if cur: shapes.append(cur)
            cur = None; continue
        nums = lambda n: [float(v) for v in toks[i:i + n]]
        if cmd == "M":
            if cur: shapes.append(cur)
            cur = new(); x, y = nums(2); i += 2; pos = (x, y); add(pos); cmd = "L"
        elif cmd == "L":
            x, y = nums(2); i += 2; pos = (x, y); add(pos)
        elif cmd == "H":
            x = float(toks[i]); i += 1; pos = (x, pos[1]); add(pos)
        elif cmd == "V":
            y = float(toks[i]); i += 1; pos = (pos[0], y); add(pos)
        elif cmd == "Q":
            qx, qy, x, y = nums(4); i += 4
            c1 = (pos[0] + 2 / 3 * (qx - pos[0]), pos[1] + 2 / 3 * (qy - pos[1])); c2 = (x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y))
            px, py = xf(pos); a = xf(c1); cur["o"][-1] = [a[0] - px, a[1] - py]; pos = (x, y); add(pos, xf(c2))
        elif cmd == "C":
            x1_, y1_, x2_, y2_, x, y = nums(6); i += 6
            px, py = xf(pos); a = xf((x1_, y1_)); cur["o"][-1] = [a[0] - px, a[1] - py]; pos = (x, y); add(pos, xf((x2_, y2_)))
    if cur: shapes.append(cur)
    return [{"ty": "sh", "ks": static(s)} for s in shapes]

def lottie():
    layers = []; ind = 1
    pts = [P(x, y) for x, y in B.NODES]
    # wordmark (paths + link) — fades/rises
    xf = lambda p: (WX + p[0] * WS, WY + p[1] * WS)
    wm_shapes = []
    for m in re.finditer(r'<path d="([^"]+)" fill="([^"]+)"/>', WM_BODY):
        wm_shapes.append({"ty": "gr", "it": parse_path(m.group(1), xf) + [{"ty": "fl", "c": static(hexrgb(m.group(2))), "o": static(100), "r": 1}, tr()]})
    for m in re.finditer(r'<circle cx="([\d.\-]+)" cy="([\d.\-]+)" r="([\d.]+)" fill="([^"]+)"/>', WM_BODY):
        cx, cy = xf((float(m.group(1)), float(m.group(2)))); r = float(m.group(3)) * WS
        wm_shapes.append({"ty": "gr", "it": [{"ty": "el", "p": static([cx, cy]), "s": static([2 * r, 2 * r])}, {"ty": "fl", "c": static(hexrgb(m.group(4))), "o": static(100)}, tr()]})
    lm = re.search(r'<line x1="([\d.\-]+)" y1="([\d.\-]+)" x2="([\d.\-]+)" y2="([\d.\-]+)" stroke="([^"]+)" stroke-width="([\d.]+)"/>', WM_BODY)
    a_ = xf((float(lm.group(1)), float(lm.group(2)))); b_ = xf((float(lm.group(3)), float(lm.group(4))))
    wm_shapes.append({"ty": "gr", "it": [{"ty": "sh", "ks": static({"v": [list(a_), list(b_)], "i": [[0, 0], [0, 0]], "o": [[0, 0], [0, 0]], "c": False})},
                                         {"ty": "st", "c": static(hexrgb(lm.group(5))), "o": static(100), "w": static(float(lm.group(6)) * WS), "lc": 1, "lj": 1}, tr()]})
    wks = {"o": anim(kf(WM_T[0], WM_T[1], [0], [100])), "r": static(0), "p": anim(kf(WM_T[0], WM_T[1], [0, 24, 0], [0, 0, 0])),
           "a": static([0, 0, 0]), "s": static([100, 100, 100])}
    layers.append(layer(ind, "wordmark", wm_shapes, wks)); ind += 1
    # gold node + dots
    layers.append(circle_layer(ind, "new-node", P(*B.NEW), B.AR * S, ACC, NEW_T)); ind += 1
    x1 = 72 + B.NR + 4.2; x2 = B.NEW[0] - B.AR - 4
    for k, t in enumerate(DOT_T):
        c = P(x1 + (x2 - x1) * k, 22)
        ks = {"o": anim(kf(t, t + .18, [0], [100])), "r": static(0), "p": static([c[0], c[1], 0]), "a": static([0, 0, 0]), "s": static([100, 100, 100])}
        layers.append(layer(ind, f"pulse-{k}", [{"ty": "gr", "it": [{"ty": "el", "p": static([0, 0]), "s": static([B.SW * S * .9] * 2)}, {"ty": "fl", "c": static(hexrgb(ACC)), "o": static(100)}, tr()]}], ks)); ind += 1
    # nodes (above lines)
    for k, (c, t) in enumerate(zip(pts, NODE_T)):
        layers.append(circle_layer(ind, f"node-{k}", c, B.NR * S, INK, t)); ind += 1
    # the M polyline with trim path
    line = {"ty": "gr", "it": [
        {"ty": "sh", "ks": static({"v": [list(p) for p in pts], "i": [[0, 0]] * 5, "o": [[0, 0]] * 5, "c": False})},
        {"ty": "tm", "s": static(0), "e": anim(kf(LINE_T[0], LINE_T[1], [0], [100], (.6, 0, .2, 1))), "o": static(0), "m": 1},
        {"ty": "st", "c": static(hexrgb(INK)), "o": static(100), "w": static(B.SW * S), "lc": 2, "lj": 2}, tr()]}
    layers.append(layer(ind, "M-links", [line])); ind += 1
    bg = layer(ind, "background", [{"ty": "gr", "it": [{"ty": "rc", "p": static([W / 2, H / 2]), "s": static([W, H]), "r": static(0)},
                                                       {"ty": "fl", "c": static(hexrgb(BG)), "o": static(100)}, tr()]}])
    layers.append(bg)
    return {"v": "5.7.4", "fr": FPS, "ip": 0, "op": FRAMES, "w": W, "h": H, "nm": "ARTmimi logo reveal", "ddd": 0, "assets": [], "layers": layers}

def render_frames():
    svg = css_svg(); am.save(f"{OUT}/artmimi-logo-reveal.svg", svg)
    html = f'<!doctype html><html><body style="margin:0;background:{BG}">{svg}</body></html>'
    am.save(f"{OUT}/_frames.html", html)
    fr = f"{OUT}/_frames"; os.makedirs(fr, exist_ok=True)
    js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:{W},height:{H}}}}});
await p.goto('file://{OUT}/_frames.html');
for(let f=0;f<{FRAMES};f++){{await p.evaluate(t=>{{document.getAnimations().forEach(a=>{{a.pause();a.currentTime=t;}});}},f*1000/{FPS});
await p.screenshot({{path:'{fr}/f'+String(f).padStart(3,'0')+'.png'}});}}
// lottie check with lottie-web
const q=await b.newPage({{viewport:{{width:540,height:540}}}});
await q.setContent('<html><body style="margin:0"><div id=a style="width:540px;height:540px"></div></body></html>');
await q.addScriptTag({{url:'https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js'}});
const data=require('fs').readFileSync('{OUT}/artmimi-logo-reveal.lottie.json','utf8');
for (const f of [10,30,59]){{await q.evaluate(([d,f])=>{{document.getElementById('a').innerHTML='';const an=lottie.loadAnimation({{container:document.getElementById('a'),renderer:'svg',loop:false,autoplay:false,animationData:JSON.parse(d)}});an.goToAndStop(f,true);}},[data,f]);
await q.screenshot({{path:'{OUT}/lottie-check-frame-'+f+'.png'}});}}
await b.close();}})();"""
    am.save(f"{OUT}/_render.js", js)
    subprocess.run(["node", f"{OUT}/_render.js"], check=True, cwd=os.path.dirname(__file__))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{fr}/f%03d.png", "-vf", "tpad=stop_mode=clone:stop_duration=1",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", f"{OUT}/artmimi-logo-reveal-1080.mp4"], check=True)
    # vertical 1080×1920 version for reels/stories
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{OUT}/artmimi-logo-reveal-1080.mp4", "-vf", f"pad=1080:1920:0:420:color={BG}",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", f"{OUT}/artmimi-logo-reveal-1080x1920.mp4"], check=True)
    # contact sheet of 6 key frames
    from PIL import Image
    ks = [0, 9, 18, 30, 40, 59]; sheet = Image.new("RGB", (6 * 360, 360))
    for i, f in enumerate(ks): sheet.paste(Image.open(f"{fr}/f{f:03d}.png").resize((360, 360)), (i * 360, 0))
    sheet.save(f"{OUT}/artmimi-logo-reveal-keyframes.png")
    import shutil; shutil.rmtree(fr); os.remove(f"{OUT}/_frames.html"); os.remove(f"{OUT}/_render.js")

if __name__ == "__main__":
    am.save(f"{OUT}/artmimi-logo-reveal.lottie.json", json.dumps(lottie(), separators=(",", ":")))
    render_frames(); print("ok")
