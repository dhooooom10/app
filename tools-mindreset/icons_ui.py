"""MIND RESET UI icons: 12 icons on a 24 x 24 grid, drawn in the spirit of the mark.

Rules (shared with the K mark):
  - 2 px stroke, round caps, round joins, currentColor; paths only.
  - Shapes 12 px and larger are left open by one small gap (2 px clear, measured after the round caps),
    as the mark's strokes are; shapes smaller than that stay closed, because a gap there reads as noise.
  - At most one inward hook per icon, and only where it carries meaning (wellness sprout, streak flame).
  - The only fills are small solid dots (r <= 2), used as "nodes", exactly as in the illustration style.
  - Live area 2..22; optical size kept even across the set (outer shapes reach 2.5..21.5).

    python3 tools-mindreset/icons_ui.py   ->  mind-reset-brand/icons-ui/*.svg, sheet.png, README.md stays hand-written
"""
import json
import math
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "mind-reset-brand", "icons-ui")
SRC = os.path.join(HERE, "sketches", ".src_ui")
FONTS = os.path.join(HERE, "fonts")
SW = 2.0          # stroke
GAP = 2.0         # clear gap between stroke ends, after the round caps
NODE_GAP = 1.2    # clear gap between a line end and a node (dot), after the round cap


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def arc(cx, cy, r, a0, a1):
    """Clockwise arc (screen coords) from angle a0 to a1, degrees."""
    p0 = (cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0)))
    p1 = (cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1)))
    large = 1 if (a1 - a0) % 360 > 180 else 0
    return f"M{f(p0[0])} {f(p0[1])}A{f(r)} {f(r)} 0 {large} 1 {f(p1[0])} {f(p1[1])}"


def ring_gaps(cx, cy, r, gaps_at):
    """A circle broken by one visible gap (GAP) at each angle in gaps_at."""
    cut = math.degrees((GAP + SW) / r)
    gaps_at = sorted(a % 360 for a in gaps_at)
    out = []
    for i, g in enumerate(gaps_at):
        nxt = gaps_at[(i + 1) % len(gaps_at)] + (360 if i == len(gaps_at) - 1 else 0)
        out.append(arc(cx, cy, r, g + cut / 2, nxt - cut / 2))
    return out


def dot(cx, cy, r):
    """A solid dot as a path (two half arcs)."""
    return f"M{f(cx - r)} {f(cy)}a{f(r)} {f(r)} 0 1 0 {f(2 * r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2 * r)} 0Z"


def circle(cx, cy, r):
    return f"M{f(cx - r)} {f(cy)}a{f(r)} {f(r)} 0 1 0 {f(2 * r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2 * r)} 0"


def poly(pts, closed=False):
    return "M" + " L".join(f"{f(x)} {f(y)}" for x, y in pts) + ("Z" if closed else "")


def node_trim(r):
    """How far a line must stop from a node's centre to leave NODE_GAP clear after its round cap."""
    return r + SW / 2 + NODE_GAP


def seg(p, q, trim_p=0.0, trim_q=0.0):
    """Line p -> q, shortened at either end (to leave room around a node)."""
    L = math.dist(p, q)
    ux, uy = (q[0] - p[0]) / L, (q[1] - p[1]) / L
    a = (p[0] + ux * trim_p, p[1] + uy * trim_p)
    b = (q[0] - ux * trim_q, q[1] - uy * trim_q)
    return poly([a, b])


def rounded_open(pts, r, gap_after=None, closed=True):
    """Polygon with rounded corners (radius r) as one path. If gap_after is an index i, the outline is left
    open by GAP in the middle of edge i -> i+1 (the path starts and ends there)."""
    n = len(pts)
    corners = []
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        v1 = ((p0[0] - p1[0]), (p0[1] - p1[1])); l1 = math.hypot(*v1)
        v2 = ((p2[0] - p1[0]), (p2[1] - p1[1])); l2 = math.hypot(*v2)
        ang = math.acos(max(-1, min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2))))
        t = r / math.tan(ang / 2)
        a = (p1[0] + v1[0] / l1 * t, p1[1] + v1[1] / l1 * t)
        b = (p1[0] + v2[0] / l2 * t, p1[1] + v2[1] / l2 * t)
        cross = v1[0] * v2[1] - v1[1] * v2[0]
        corners.append((a, b, 0 if cross > 0 else 1))
    if gap_after is None:
        d = f"M{f(corners[0][1][0])} {f(corners[0][1][1])}"
        for i in range(1, n + 1):
            a, b, sweep = corners[i % n]
            d += f"L{f(a[0])} {f(a[1])}A{f(r)} {f(r)} 0 0 {sweep} {f(b[0])} {f(b[1])}"
        return d + "Z"
    i = gap_after
    p, q = pts[i], pts[(i + 1) % n]
    L = math.dist(p, q); ux, uy = (q[0] - p[0]) / L, (q[1] - p[1]) / L
    half = (GAP + SW) / 2
    m = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
    start = (m[0] + ux * half, m[1] + uy * half)
    end = (m[0] - ux * half, m[1] - uy * half)
    d = f"M{f(start[0])} {f(start[1])}"
    for k in range(1, n + 1):
        a, b, sweep = corners[(i + k) % n]
        d += f"L{f(a[0])} {f(a[1])}A{f(r)} {f(r)} 0 0 {sweep} {f(b[0])} {f(b[1])}"
    return d + f"L{f(end[0])} {f(end[1])}"


def hexagon(cx, cy, r, rot=-90):
    return [(cx + r * math.cos(math.radians(rot + 60 * i)), cy + r * math.sin(math.radians(rot + 60 * i))) for i in range(6)]


# Each icon: list of ("s", d) strokes and ("f", d) small solid dots.
ICONS = {}

# ── the five categories (same ideas as CategoryArt.tsx, so people keep recognising them) ──
ICONS["focus"] = dict(
    ar="التركيز", en="Focus",
    parts=[("s", d) for d in ring_gaps(12, 12, 9.25, [-45])] +
          [("s", d) for d in ring_gaps(12, 12, 4.75, [135])] + [("f", dot(12, 12, 1.6))])

# memory: the 2 x 2 pattern of the app glyph, as a memory game mid-play: two cards face up, two face down (dots)
ICONS["memory"] = dict(
    ar="الذاكرة", en="Memory",
    parts=[("s", rounded_open([(x, y), (x + 7.4, y), (x + 7.4, y + 7.4), (x, y + 7.4)], 2)) for x, y in ((3.3, 3.3), (13.3, 13.3))] +
          [("f", dot(17, 7, 2.0)), ("f", dot(7, 17, 2.0))])

# logic: the app's triangle, drawn as three premises (nodes) joined by open links, so it never reads as a warning sign
TRI = [(12, 4.2), (20, 18.6), (4, 18.6)]
ICONS["logic"] = dict(
    ar="المنطق", en="Logic",
    parts=[("s", seg(TRI[i], TRI[(i + 1) % 3], node_trim(2.0), node_trim(2.0))) for i in range(3)] + [("f", dot(x, y, 2.0)) for x, y in TRI])

ICONS["speed"] = dict(
    ar="سرعة المعالجة", en="Processing speed",
    parts=[("s", poly([(4.5, 5), (11.5, 12), (4.5, 19)])), ("s", poly([(12.5, 5), (19.5, 12), (12.5, 19)]))])

ICONS["deep"] = dict(
    ar="التركيز العميق", en="Deep focus",
    parts=[("f", dot(12, 6.6, 2.0)),
           ("s", "M3.5 14 Q7.75 11 12 14 T20.5 14"),
           ("s", "M6.5 19 Q9.25 17 12 19 T17.5 19")])

# ── main navigation (the app's five tabs) ──
PLAN = []
for i in range(5):
    cut = math.degrees((GAP + SW) / 8.75)
    PLAN.append(arc(12, 12, 8.75, -90 + 72 * i + cut / 2, -90 + 72 * (i + 1) - cut / 2))
ICONS["today"] = dict(ar="اليوم", en="Today", parts=[("s", d) for d in PLAN] + [("f", dot(12, 12, 2.0))])

ICONS["games"] = dict(
    ar="الألعاب", en="Games",
    parts=[("s", circle(7, 7, 3.6)),
           ("s", rounded_open([(13.4, 3.4), (20.6, 3.4), (20.6, 10.6), (13.4, 10.6)], 1.8)),
           ("s", rounded_open([(7, 13.4), (10.8, 20.4), (3.2, 20.4)], 1.2)),
           ("s", rounded_open([(17, 13.2), (20.8, 17), (17, 20.8), (13.2, 17)], 1.2))])

# progress: the app's rising line on a baseline, ending in one node: "where you are now"
ICONS["progress"] = dict(
    ar="التقدم", en="Progress",
    parts=[("s", poly([(3, 21), (21, 21)])),
           ("s", poly([(3.6, 16.6), (8.8, 11.4), (12.6, 14.4), (17, 9.6)])),
           ("f", dot(19.8, 6.4, 2.0))])

# sprout as a fiddlehead: the stem rises and curls in once (the mark's hook), one open leaf
ICONS["wellness"] = dict(
    ar="العافية", en="Wellness",
    parts=[("s", "M11 21.5 V12.5 C11 8.2 13.2 5.2 16.4 5.2 C18.6 5.2 19.8 6.8 19.6 8.6 C19.4 10.2 18 11 16.6 10.6 C15.5 10.3 15.1 9.2 15.6 8.3"),
           ("s", "M11 17 C7.6 17.2 4.8 15.2 4.4 11.2 C7 11 9.6 12.2 10.6 14.6")])

ICONS["profile"] = dict(
    ar="حسابي", en="Profile",
    parts=[("s", circle(12, 8.2, 3.8)), ("s", "M4.8 20.8 C5.6 16.9 8.5 14.6 12 14.6 C15.5 14.6 18.4 16.9 19.2 20.8")])

# ── the two the app shows most after these ──
ICONS["streak"] = dict(
    ar="السلسلة", en="Streak",
    parts=[("s", "M9.4 20.9 C6.3 20 4.6 17.4 4.8 14.4 C5 11.6 6.8 10 7.6 7.8 C9.4 9 10.2 10.6 10.2 12.4 "
                 "C12.2 11 13.2 8 12.6 3.4 C16.8 5.6 19.4 9.6 19.2 14 C19 17.6 16.8 20.2 13.4 21"),
           ("s", "M14.2 18.2 C12.4 18.4 11.2 17 11.8 15.2")])

# achievement: the app's hexagon medal on a notched ribbon, open at the top like the mark's strokes
HEX = hexagon(12, 9, 6.6)
ICONS["achievement"] = dict(
    ar="الإنجازات", en="Achievements",
    parts=[("s", rounded_open(HEX, 1.6, gap_after=0)),
           ("s", "M8.9 15.9 L8 21.4 L12 19.4 L16 21.4 L15.1 15.9"),
           ("f", dot(12, 9, 1.9))])

ORDER = ["focus", "memory", "logic", "speed", "deep", "today", "games", "progress", "wellness", "profile", "streak", "achievement"]
FILES = {k: k for k in ORDER}


def inner(k, color="currentColor", sw=SW):
    return "".join(
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>' if t == "s"
        else f'<path d="{d}" fill="{color}"/>' for t, d in ICONS[k]["parts"])


def svg(k, color="currentColor", size=24):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 24 24" '
            f'fill="none">{inner(k, color)}</svg>\n')


FONT_CSS = "".join(f"@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-{w}.ttf);font-weight:{w}}}" for w in (400, 500, 600))


def sheet():
    rows = ""
    for k in ORDER:
        I = ICONS[k]
        cells = ""
        for bg, fg in (("#0E1624", "#F5F2E9"), ("#F9F7F1", "#161F30")):
            cells += (f'<div class="sz" style="background:{bg};color:{fg}">'
                      + "".join(f'<svg width="{s}" height="{s}" viewBox="0 0 24 24">{inner(k, fg)}</svg>' for s in (24, 48, 96))
                      + "</div>")
        rows += f'<div class="row"><div class="nm"><b>{I["ar"]}</b><span>{I["en"]} · {FILES[k]}.svg</span></div>{cells}</div>'
    grid = "".join(
        '<div class="g"><svg width="168" height="168" viewBox="0 0 24 24">'
        '<rect x="2" y="2" width="20" height="20" fill="none" stroke="#E86A5C" stroke-width="0.06" stroke-dasharray="0.3 0.3"/>'
        + "".join(f'<path d="M{i} 0V24M0 {i}H24" stroke="#3A4459" stroke-width="0.03"/>' for i in range(1, 24))
        + f'{inner(k, "#37D8C9")}</svg><p>{ICONS[k]["en"]}</p></div>' for k in ("focus", "today", "wellness", "streak"))
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}
body{{margin:0;background:#070B12;color:#E6EAF2;font-family:Plex;padding:36px 40px;width:1520px}}
h1{{font-size:30px;margin:0 0 6px}} .sub{{color:#9AA6BA;margin:0 0 22px;font-size:17px}}
.row{{display:flex;align-items:center;gap:16px;margin-bottom:10px}}
.nm{{width:300px;display:flex;flex-direction:column}} .nm b{{font-size:20px}} .nm span{{color:#9AA6BA;font-size:14px;direction:ltr;text-align:right}}
.sz{{display:flex;align-items:center;gap:30px;padding:12px 26px;border-radius:14px;width:520px}}
.grids{{display:flex;gap:22px;margin-top:26px}} .g{{background:#0E1624;border-radius:14px;padding:16px;text-align:center}} .g p{{margin:8px 0 0;color:#9AA6BA}}
</style></head><body dir="rtl"><h1>أيقونات الواجهة · 12 أيقونة</h1>
<p class="sub">شبكة 24، خط 2، نهايات مستديرة، فجوة واحدة صغيرة في الأشكال الكبيرة، ونقاط مصمتة صغيرة فقط. بالمقاسات 24 و48 و96، داكن وفاتح.</p>
{rows}<div class="grids">{grid}</div></body></html>"""
    os.makedirs(SRC, exist_ok=True)
    p = os.path.join(SRC, "icons-sheet.html")
    open(p, "w").write(html)
    return p


def render(jobs):
    os.makedirs(SRC, exist_ok=True)
    jf = os.path.join(SRC, "jobs-icons.json")
    json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(HERE, "render_batch.js"), jf], check=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for k in ORDER:
        open(os.path.join(OUT, f"{FILES[k]}.svg"), "w").write(svg(k))
    render([{"in": sheet(), "out": os.path.join(OUT, "sheet.png"), "w": 1600, "h": 1980, "scale": 1}])
    print("ok")
