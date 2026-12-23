import { createRng } from '@/core/rng';

/**
 * Continuous performance task (CPT).
 * - `x`    (L1-3):  respond to every X.
 * - `ax`   (L4-6):  respond to X only when it comes right after A (AX-CPT, with A-Y and B-X lures).
 * - `sart` (L7-10): respond to every digit except 3 (Sustained Attention to Response Task).
 * Scoring uses hit rate and correct-rejection rate equally, so pressing on
 * everything (or nothing) scores 50%, never more.
 */
export type Mode = 'x' | 'ax' | 'sart';

export interface Params {
  mode: Mode;
  /** Total stream length (fixed; not scaled, so the assessment stays ~50 s). */
  durationMs: number;
  /** Time between two stimulus onsets. */
  soaMs: number;
  /** How long a stimulus stays on screen (the rest of the SOA is blank). */
  visibleMs: number;
  stimuli: number;
  /** Lead-in before the first stimulus so the player can read the rule. */
  leadMs: number;
}

export interface Stimulus {
  char: string;
  /** True when the correct response is to tap. */
  go: boolean;
}

export type Response = 'hit' | 'miss' | 'falseAlarm' | 'correctRejection';

const LETTERS = 'BCDEFGHJKLMNPRSTUVZ'.split('');

export function modeFor(level: number): Mode {
  return level <= 3 ? 'x' : level <= 6 ? 'ax' : 'sart';
}

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = Math.max(1, Math.min(10, Math.round(level)));
  const baseSoa = 900 - ((L - 1) * 200) / 9; // 900 ms → 700 ms
  const soaMs = Math.round(baseSoa * timeScale);
  const visibleMs = Math.round(Math.min(500, baseSoa - 150) * timeScale);
  const durationMs = short ? 50_000 : (60 + (L - 1) * 10) * 1000; // 60 s → 150 s
  return {
    mode: modeFor(L),
    durationMs,
    soaMs,
    visibleMs,
    stimuli: Math.floor(durationMs / soaMs),
    leadMs: Math.round(2500 * timeScale),
  };
}

/** Generates the stream. `go` is derived from the rule, never stored separately from the characters. */
export function makeStream(p: Params, seed: number): Stimulus[] {
  const rng = createRng(seed);
  const chars: string[] = [];
  if (p.mode === 'x') {
    for (let i = 0; i < p.stimuli; i++) chars.push(rng.chance(0.2) ? 'X' : rng.pick([...LETTERS, 'A']));
  } else if (p.mode === 'ax') {
    // Events never end with A and never start with X, so targets only come from AX events.
    while (chars.length < p.stimuli) {
      const r = rng.next();
      const filler = () => rng.pick(LETTERS);
      if (r < 0.25) chars.push('A', 'X');
      else if (r < 0.35) chars.push('A', filler()); // A-not-X lure
      else if (r < 0.45) chars.push(filler(), 'X'); // X-without-A lure
      else chars.push(filler());
    }
    chars.length = p.stimuli;
  } else {
    let prev = '';
    for (let i = 0; i < p.stimuli; i++) {
      let d = rng.chance(1 / 9) ? '3' : String(rng.pick([1, 2, 4, 5, 6, 7, 8, 9]));
      // Avoid immediate repeats of the same go digit (keeps the stream readable as separate events).
      if (d === prev && d !== '3') d = String(rng.pick([1, 2, 4, 5, 6, 7, 8, 9].filter((x) => String(x) !== prev)));
      chars.push(d);
      prev = d;
    }
  }
  return chars.map((char, i) => ({ char, go: isGo(p.mode, char, chars[i - 1]) }));
}

export function isGo(mode: Mode, char: string, previous: string | undefined): boolean {
  if (mode === 'x') return char === 'X';
  if (mode === 'ax') return char === 'X' && previous === 'A';
  return char !== '3';
}

export function classify(stimulus: Stimulus, tapped: boolean): Response {
  if (stimulus.go) return tapped ? 'hit' : 'miss';
  return tapped ? 'falseAlarm' : 'correctRejection';
}

export interface Score {
  correct: number;
  total: number;
  accuracy: number;
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
}

export function score(stream: Stimulus[], tapped: boolean[]): Score {
  const s = { hits: 0, misses: 0, falseAlarms: 0, correctRejections: 0 };
  stream.forEach((st, i) => {
    const r = classify(st, !!tapped[i]);
    s[r === 'hit' ? 'hits' : r === 'miss' ? 'misses' : r === 'falseAlarm' ? 'falseAlarms' : 'correctRejections']++;
  });
  const go = s.hits + s.misses;
  const noGo = s.falseAlarms + s.correctRejections;
  const hitRate = go ? s.hits / go : 1;
  const crRate = noGo ? s.correctRejections / noGo : 1;
  return {
    ...s,
    correct: s.hits + s.correctRejections,
    total: stream.length,
    accuracy: (hitRate + crRate) / 2,
  };
}

/**
 * In Arabic the stream shows Arabic letters: the cue A is «ع», the target X is «س», and every filler letter has its own
 * Arabic letter (never «ش» or «غ», which differ from the target or the cue only by dots). Only the display changes;
 * the stream, the rules and the scoring are the same in both languages. Digits (the SART mode) stay as they are.
 */
const AR_LETTERS: Record<string, string> = {
  A: 'ع',
  X: 'س',
  ...Object.fromEntries(LETTERS.map((ch, i) => [ch, 'ابجدرصطفقكلمنهويحتز'[i]])),
};

export const displayChar = (char: string, lang: 'ar' | 'en') => (lang === 'ar' ? (AR_LETTERS[char] ?? char) : char);

