"""MIND RESET sound identity: the sound logo and the UI sounds, generated from code (no samples).

Our own synthesis, dedicated to the public domain (CC0). Deterministic: the same files on every run.

    python3 tools-mindreset/sound.py   ->  mind-reset-brand/sound/*.wav, preview.png

One timbre and one key for the whole family:
- C major, mid register (nothing above G6), so every sound belongs to the same piece.
- Timbre: a sine with soft 2nd/3rd/4th partials and a slightly detuned twin voice, a gentle attack and an
  exponential decay; a small synthetic room (four feedback combs and two all-passes) mixed in lightly.
- Sound logo: four soft notes, one per stroke of the mark, rising on an open fifth with no third (G C D G):
  unsettled, like the scattered ring. Then the chord settles and the third (E) arrives last: clarity.
"""
import math
import os
import subprocess
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "mind-reset-brand", "sound")
FONTS = os.path.join(HERE, "fonts")
RATE = 48000
PEAK_DB = -3.0          # family level; quieter cues set their own (see SOUNDS)
NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def note_name(midi):
    m = int(round(midi))
    return f"{NAMES[m % 12]}{m // 12 - 1}"


def voice(n, start, dur, midi, amp, attack=0.008, tau=0.30, glide=0.0, vibrato=0.0, partials=(1, 0.22, 0.07, 0.03)):
    """One note, added into an array of n samples. tau is the decay time constant (s)."""
    out = np.zeros(n)
    s0 = int(round(start * RATE))
    m = min(int(round(dur * RATE)), n - s0)
    if m <= 0:
        return out
    t = np.arange(m) / RATE
    f = hz(midi) * 2 ** ((glide * (t / dur)) / 12)
    if vibrato:
        f = f * 2 ** (vibrato / 1200 * np.sin(2 * math.pi * 5.0 * t) * np.clip(t / 0.15, 0, 1))
    env = np.exp(-t / tau)
    a = int(attack * RATE)
    if a > 0:
        env[:a] *= 0.5 - 0.5 * np.cos(np.linspace(0, math.pi, a))     # raised-cosine attack, no click
    r = min(int(0.02 * RATE), m)
    env[-r:] *= 0.5 + 0.5 * np.cos(np.linspace(0, math.pi, r))        # every note ends at zero
    sig = np.zeros(m)
    for detune in (-1.5, 1.5):                                        # two voices 3 cents apart: warmth
        ph = 2 * math.pi * np.cumsum(f * 2 ** (detune / 1200)) / RATE
        for k, p in enumerate(partials, start=1):
            sig += p * np.sin(k * ph)
    sig /= 2 * sum(partials)
    out[s0:s0 + m] = amp * env * sig
    return out


def comb(x, delay_s, g):
    d = int(delay_s * RATE)
    y = x.copy()
    for k in range(d, len(y), d):                                     # y[n] = x[n] + g y[n-d], in blocks of d
        e = min(k + d, len(y))
        y[k:e] += g * y[k - d:e - d]
    return y


def allpass(x, delay_s, g):
    d = int(delay_s * RATE)
    y = np.zeros_like(x)
    buf = np.zeros(len(x) + d)
    for k in range(0, len(x), d):                                     # v[n] = x[n] + g v[n-d]; y = -g v + v[n-d]
        e = min(k + d, len(x))
        buf[d + k:d + e] = x[k:e] + g * buf[k:e]
        y[k:e] = -g * buf[d + k:d + e] + buf[k:e]
    return y


def room(x, wet=0.16):
    """A small, soft room: four parallel combs, two all-passes, a gentle low-pass on the wet signal."""
    w = sum(comb(x, d, g) for d, g in ((0.0297, 0.62), (0.0371, 0.60), (0.0411, 0.58), (0.0437, 0.56))) / 4
    w = allpass(allpass(w, 0.005, 0.6), 0.0017, 0.6)
    w = lowpass(w, 3500)
    return x + wet * w


def lowpass(x, fc):
    a = math.exp(-2 * math.pi * fc / RATE)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def dc_block(x):
    y = np.empty_like(x)
    prev_x = prev_y = 0.0
    for i, v in enumerate(x):
        prev_y = v - prev_x + 0.9985 * prev_y
        prev_x = v
        y[i] = prev_y
    return y


# Each sound: total length (s), peak (dBFS), and its notes (start, dur, midi, amp, extra kwargs)
SOUNDS = {
    "sound-logo": dict(length=1.8, peak=PEAK_DB, notes=[
        # four strokes rising on an open fifth (no third yet): G4 C5 D5 G5
        (0.00, 0.55, 67, 0.55, dict(tau=0.32)),
        (0.12, 0.55, 72, 0.55, dict(tau=0.32)),
        (0.24, 0.55, 74, 0.55, dict(tau=0.32)),
        (0.36, 0.60, 79, 0.60, dict(tau=0.34)),
        # they settle: C major, and the third (E5) arrives last
        (0.62, 1.15, 48, 0.30, dict(attack=0.03, tau=0.55, partials=(1, 0.3, 0.1, 0.03))),
        (0.62, 1.15, 60, 0.38, dict(attack=0.03, tau=0.60)),
        (0.62, 1.15, 67, 0.40, dict(attack=0.03, tau=0.60)),
        (0.62, 1.15, 72, 0.42, dict(attack=0.03, tau=0.60)),
        (0.70, 1.07, 76, 0.50, dict(attack=0.04, tau=0.62, vibrato=6)),
    ]),
    "correct": dict(length=0.34, peak=PEAK_DB, notes=[
        # a fourth up to the tonic: resolved, quick
        (0.00, 0.20, 79, 0.65, dict(attack=0.005, tau=0.10)),
        (0.07, 0.27, 84, 0.75, dict(attack=0.005, tau=0.12)),
    ]),
    "match": dict(length=0.32, peak=PEAK_DB, notes=[
        # two notes that lock together (a fifth, played at once): a pair found
        (0.00, 0.32, 72, 0.70, dict(attack=0.004, tau=0.11)),
        (0.00, 0.32, 79, 0.60, dict(attack=0.004, tau=0.11)),
        (0.045, 0.27, 84, 0.25, dict(attack=0.004, tau=0.09)),
    ]),
    "miss": dict(length=0.32, peak=-9.0, notes=[
        # one low, rounded note that leans down a semitone; slow attack, quieter than the rest: never a buzzer
        (0.00, 0.32, 62, 0.70, dict(attack=0.04, tau=0.16, glide=-1.0, partials=(1, 0.12, 0.03, 0))),
    ]),
    "achievement": dict(length=1.15, peak=PEAK_DB, notes=[
        # the major arpeggio climbs to the octave, which rings with a soft shimmer
        (0.00, 0.30, 72, 0.50, dict(tau=0.16)),
        (0.09, 0.30, 76, 0.52, dict(tau=0.16)),
        (0.18, 0.32, 79, 0.55, dict(tau=0.18)),
        (0.27, 0.88, 84, 0.70, dict(tau=0.36, vibrato=7)),
        (0.27, 0.88, 91, 0.14, dict(tau=0.30, partials=(1,))),
        (0.27, 0.88, 60, 0.22, dict(attack=0.02, tau=0.40)),
    ]),
    "session-complete": dict(length=1.55, peak=PEAK_DB, notes=[
        # coming down to rest: G5 E5 C5, then the home chord, low and wide
        (0.00, 0.38, 79, 0.52, dict(tau=0.20)),
        (0.14, 0.38, 76, 0.52, dict(tau=0.20)),
        (0.28, 0.40, 72, 0.55, dict(tau=0.22)),
        (0.46, 1.09, 48, 0.30, dict(attack=0.04, tau=0.50, partials=(1, 0.3, 0.1, 0.03))),
        (0.46, 1.09, 55, 0.32, dict(attack=0.04, tau=0.55)),
        (0.46, 1.09, 64, 0.36, dict(attack=0.04, tau=0.55)),
        (0.46, 1.09, 72, 0.40, dict(attack=0.04, tau=0.55)),
    ]),
}

# where each sound goes in the app (src/ui/sound.ts names on the left)
APP_MAP = {"sound-logo": "splash (new)", "correct": "correct.wav", "match": "new: memory pairs",
           "miss": "wrong.wav", "achievement": "achievement.wav", "session-complete": "complete.wav"}


def render(name, spec):
    n = int(round(spec["length"] * RATE))
    x = sum(voice(n, s, d, m, a, **kw) for s, d, m, a, kw in spec["notes"])
    x = dc_block(room(x))
    fade = int(0.03 * RATE)
    x[-fade:] *= np.linspace(1, 0, fade) ** 2                         # tail ends at silence
    x[:int(0.001 * RATE)] *= np.linspace(0, 1, int(0.001 * RATE))      # first millisecond from zero
    x *= 10 ** (spec["peak"] / 20) / np.max(np.abs(x))
    pcm = np.round(x * 32767).astype("<i2")
    with wave.open(os.path.join(OUT, f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm.tobytes())
    return x


def check(name):
    """Read the file back and measure it."""
    with wave.open(os.path.join(OUT, f"{name}.wav"), "rb") as w:
        assert (w.getframerate(), w.getsampwidth(), w.getnchannels()) == (RATE, 2, 1)
        a = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(float) / 32767
    return dict(duration=len(a) / RATE, peak_db=20 * math.log10(np.max(np.abs(a))),
                nan=bool(np.isnan(a).any()), dc=float(np.mean(a)), clipped=int(np.sum(np.abs(a) >= 0.9999)),
                start=float(abs(a[0])), end=float(abs(a[-1])))


def envelope(x, bins, win_s=0.008):
    """Peak envelope over windows long enough to hold a full cycle of the lowest note, resampled to bins."""
    w = int(win_s * RATE)
    n = len(x) // w
    peaks = np.abs(x[:n * w]).reshape(n, w).max(axis=1)
    return np.interp(np.linspace(0, n - 1, bins), np.arange(n), peaks)


def preview(waves):
    """Waveform (top lane) and notes (bottom lane, pitch upward) of each sound, for the guide."""
    rows, H_ROW, W, X0, PX = "", 170, 1600, 300, 680       # PX pixels per second
    for i, (name, spec) in enumerate(SOUNDS.items()):
        y0 = 120 + i * H_ROW
        env = envelope(waves[name], int(spec["length"] * PX))
        env = env / (env.max() or 1)
        mid = y0 + 34
        top = " ".join(f"{X0 + j},{mid - 28 * e:.1f}" for j, e in enumerate(env))
        bot = " ".join(f"{X0 + j},{mid + 28 * e:.1f}" for j, e in reversed(list(enumerate(env))))
        midis = [m for _, _, m, _, _ in spec["notes"]]
        lo, hi = min(midis), max(midis)
        lane_bottom = y0 + 148
        def ny(m):
            return lane_bottom - (0 if hi == lo else (m - lo) / (hi - lo)) * 66
        notes, groups = "", {}
        for s, d, m, a, kw in spec["notes"]:
            notes += (f'<rect x="{X0 + s * PX:.1f}" y="{ny(m) - 3:.1f}" width="{d * PX:.1f}" height="6" rx="3" '
                      f'fill="#37D8C9" opacity="{0.35 + 0.6 * a:.2f}"/>')
            groups.setdefault(round(s, 2), []).append(m)
        placed = []
        for s, ms in groups.items():                               # one label per onset: a chord reads as one
            label = " ".join(note_name(m) for m in sorted(ms))
            x, y, w = X0 + s * PX + 4, ny(max(ms)) - 8, 7.2 * len(label)
            while any(x < px + pw + 6 and px < x + w + 6 and abs(y - py) < 13 for px, py, pw in placed):
                y -= 13                                            # lift a label that would collide
            placed.append((x, y, w))
            notes += f'<text x="{x:.1f}" y="{y:.1f}" class="n">{label}</text>'
        ar = {"sound-logo": "التوقيع الصوتي", "correct": "إجابة صحيحة", "match": "تطابق", "miss": "خطأ لطيف",
              "achievement": "إنجاز", "session-complete": "إكمال الجلسة"}[name]
        rows += (f'<g><text x="40" y="{y0 + 48}" class="t">{ar}</text><text x="40" y="{y0 + 76}" class="s">{name}.wav</text>'
                 f'<text x="40" y="{y0 + 100}" class="s">{spec["length"]:.2f} s · {spec["peak"]:.0f} dBFS</text>'
                 f'<polygon points="{top} {bot}" fill="#71BFFF" opacity="0.6"/>{notes}'
                 f'<line x1="40" x2="{W - 40}" y1="{y0 + H_ROW - 6}" y2="{y0 + H_ROW - 6}" stroke="#222B3D"/></g>')
    H = 130 + len(SOUNDS) * H_ROW
    ticks = "".join(f'<text x="{X0 + t * PX:.0f}" y="96" class="s">{t:.1f}s</text><line x1="{X0 + t * PX:.0f}" '
                    f'x2="{X0 + t * PX:.0f}" y1="106" y2="{H - 10}" stroke="#182030"/>' for t in [k * 0.2 for k in range(10)])
    html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Plex;src:url(file://{FONTS}/IBMPlexSansArabic-500.ttf)}}
@font-face{{font-family:PlexL;src:url(file://{FONTS}/IBMPlexSans-400.ttf)}}
body{{margin:0;background:#0E1624}} .t{{font:500 26px Plex;fill:#F5F2E9}} .s{{font:400 15px PlexL;fill:#BCB7A9}}
.n{{font:400 12px PlexL;fill:#BCB7A9}} .h{{font:500 30px Plex;fill:#F5F2E9}}</style></head><body>
<svg width="{W}" height="{H}"><text x="40" y="58" class="h">الهوية الصوتية · Sound identity</text>
<text x="{W - 40}" y="58" class="s" text-anchor="end">C major · 48 kHz · CC0 · tools-mindreset/sound.py</text>{ticks}{rows}</svg></body></html>'''
    src = os.path.join(HERE, "sketches", "sound-preview.html")
    os.makedirs(os.path.dirname(src), exist_ok=True)
    open(src, "w").write(html)
    subprocess.run(["node", os.path.join(HERE, "render.js"), src, os.path.join(OUT, "preview.png"), str(W), str(H)], check=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    waves = {name: render(name, spec) for name, spec in SOUNDS.items()}
    for name in SOUNDS:
        c = check(name)
        assert not c["nan"] and c["clipped"] == 0 and abs(c["dc"]) < 1e-3 and c["end"] < 1e-3, (name, c)
        print(f"{name:17s} {c['duration']:.3f} s  peak {c['peak_db']:+.2f} dBFS  dc {c['dc']:+.1e}  "
              f"clipped {c['clipped']}  first {c['start']:.4f}  last {c['end']:.4f}  -> {APP_MAP[name]}")
    preview(waves)
    print("ok")
