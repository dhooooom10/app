#!/usr/bin/env node
/**
 * Generates the app's sound cues from code (no third-party audio, so no licence
 * questions: the output is original and dedicated to the public domain, CC0).
 *
 *   node scripts/gen-sounds.mjs
 *
 * Design rules: short (≤ 0.9 s), soft sine-based timbres, peaks ≤ −10 dBFS,
 * slow attacks on "wrong" so it never stings, no noise bursts, no buzzers.
 * 22.05 kHz, 16-bit mono WAV, a few KB each.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');
const note = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI note → Hz

/** One voice: sine + a little 2nd/3rd harmonic, attack/decay envelope, optional glide. */
function voice(buf, { start, dur, freq, to = freq, amp, attack = 0.008, harm = [0.18, 0.06], vibrato = 0 }) {
  const s0 = Math.round(start * RATE);
  const n = Math.round(dur * RATE);
  let phase = 0;
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / RATE;
    const k = i / n;
    const f = freq + (to - freq) * k + (vibrato ? Math.sin(2 * Math.PI * 5 * t) * vibrato : 0);
    phase += (2 * Math.PI * f) / RATE;
    const env = Math.min(1, t / attack) * Math.exp(-4.2 * k) * (1 - k ** 8);
    const v = Math.sin(phase) + harm[0] * Math.sin(2 * phase) + harm[1] * Math.sin(3 * phase);
    buf[s0 + i] += (amp * env * v) / (1 + harm[0] + harm[1]);
  }
}

function render(name, length, voices) {
  const buf = new Float32Array(Math.round(length * RATE));
  for (const v of voices) voice(buf, v);
  // Normalise to −10 dBFS peak so every cue sits at the same comfortable level.
  const peak = buf.reduce((m, x) => Math.max(m, Math.abs(x)), 0) || 1;
  const gain = 10 ** (-10 / 20) / peak;
  const pcm = Buffer.alloc(44 + buf.length * 2);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + buf.length * 2, 4); pcm.write('WAVE', 8);
  pcm.write('fmt ', 12); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36); pcm.writeUInt32LE(buf.length * 2, 40);
  for (let i = 0; i < buf.length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i] * gain)) * 32767), 44 + i * 2);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, `${name}.wav`), pcm);
  console.log(`${name}.wav  ${(pcm.length / 1024).toFixed(1)} KB`);
}

// ── Event cues ──────────────────────────────────────────────────────────────
render('tap', 0.06, [{ start: 0, dur: 0.06, freq: note(84), amp: 0.5, attack: 0.002, harm: [0.05, 0] }]);
render('correct', 0.32, [
  { start: 0, dur: 0.18, freq: note(76), amp: 0.8 },
  { start: 0.08, dur: 0.24, freq: note(83), amp: 0.8 },
]);
// Wrong: one low, rounded note that slides down a little. Slow attack, no edge.
render('wrong', 0.3, [{ start: 0, dur: 0.3, freq: note(57), to: note(55), amp: 0.7, attack: 0.04, harm: [0.08, 0.02] }]);
render('complete', 0.75, [
  { start: 0, dur: 0.35, freq: note(72), amp: 0.7 },
  { start: 0.11, dur: 0.38, freq: note(76), amp: 0.7 },
  { start: 0.22, dur: 0.5, freq: note(79), amp: 0.75 },
]);
render('achievement', 0.95, [
  { start: 0, dur: 0.3, freq: note(72), amp: 0.6 },
  { start: 0.1, dur: 0.32, freq: note(76), amp: 0.6 },
  { start: 0.2, dur: 0.34, freq: note(79), amp: 0.65 },
  { start: 0.32, dur: 0.6, freq: note(84), amp: 0.75, vibrato: 3 },
  { start: 0.32, dur: 0.6, freq: note(91), amp: 0.18, harm: [0, 0] },
]);

// ── Category signatures (played once when a game of that category starts) ──
// Focus: one clear tone that holds steady, like a point of attention.
render('cat-focus', 0.45, [{ start: 0, dur: 0.45, freq: note(81), amp: 0.7, attack: 0.02, harm: [0.05, 0] }]);
// Memory: an interval played, then echoed.
render('cat-memory', 0.5, [
  { start: 0, dur: 0.18, freq: note(79), amp: 0.7 },
  { start: 0.1, dur: 0.2, freq: note(86), amp: 0.6 },
  { start: 0.28, dur: 0.2, freq: note(86), amp: 0.3 },
]);
// Logic: three even steps up a fourth apart, like a rule unfolding.
render('cat-logic', 0.5, [
  { start: 0, dur: 0.16, freq: note(67), amp: 0.7 },
  { start: 0.13, dur: 0.16, freq: note(72), amp: 0.7 },
  { start: 0.26, dur: 0.22, freq: note(77), amp: 0.7 },
]);
// Speed: two quick light blips.
render('cat-speed', 0.22, [
  { start: 0, dur: 0.07, freq: note(88), amp: 0.6, attack: 0.003 },
  { start: 0.09, dur: 0.1, freq: note(91), amp: 0.6, attack: 0.003 },
]);
// Deep: a low, warm fifth with a slow attack.
render('cat-deep', 0.9, [
  { start: 0, dur: 0.9, freq: note(60), amp: 0.6, attack: 0.25, harm: [0.1, 0.03] },
  { start: 0, dur: 0.9, freq: note(67), amp: 0.4, attack: 0.3, harm: [0.05, 0] },
]);
