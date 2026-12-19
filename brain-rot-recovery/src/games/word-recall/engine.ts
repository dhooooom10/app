import { createRng, type Rng } from '@/core/rng';

/** Shape of the word bank in strings.ts (checked by a test). */
export const CATEGORY_COUNT = 11;
export const WORDS_PER_CATEGORY = 12;

/** A word is identified by its category and position, so rounds are language-independent. */
export interface WordRef {
  cat: number;
  idx: number;
}

export interface Params {
  words: number;
  rounds: number;
  /** Each word is shown this long (ms) … */
  wordMs: number;
  /** … followed by a short blank (ms). */
  gapMs: number;
  /** From level 5 the new words come from the same categories as the studied ones. */
  similarLures: boolean;
}

export interface Cell {
  word: WordRef;
  seen: boolean;
}

export interface Round {
  studied: WordRef[];
  grid: Cell[];
}

const lv = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const l = lv(level);
  return {
    words: 4 + Math.round(((l - 1) * 8) / 9),
    rounds: short ? 1 : 2,
    wordMs: Math.round(1500 * timeScale),
    gapMs: Math.round(300 * timeScale),
    similarLures: l >= 5,
  };
}

const key = (w: WordRef) => w.cat * WORDS_PER_CATEGORY + w.idx;

/** Takes `n` unused words, round-robin over `cats`; falls back to any category if those run out. */
function take(rng: Rng, n: number, cats: number[], used: Set<number>): WordRef[] {
  const out: WordRef[] = [];
  const free = (cat: number) =>
    Array.from({ length: WORDS_PER_CATEGORY }, (_, idx) => ({ cat, idx })).filter((w) => !used.has(key(w)));
  let pool = cats.slice();
  let turn = 0;
  while (out.length < n) {
    if (!pool.length) pool = Array.from({ length: CATEGORY_COUNT }, (_, i) => i).filter((c) => free(c).length);
    if (!pool.length) break;
    const cat = pool[turn % pool.length];
    const options = free(cat);
    if (!options.length) {
      pool = pool.filter((c) => c !== cat);
      continue;
    }
    const w = rng.pick(options);
    used.add(key(w));
    out.push(w);
    turn++;
  }
  return out;
}

export function makeRounds(p: Params, seed: number): Round[] {
  const rng = createRng(seed);
  const used = new Set<number>();
  const all = Array.from({ length: CATEGORY_COUNT }, (_, i) => i);
  return Array.from({ length: p.rounds }, () => {
    const m = Math.max(2, Math.min(4, Math.ceil(p.words / 3)));
    const cats = rng.sample(all, m * 2);
    const studyCats = cats.slice(0, m);
    const lureCats = p.similarLures ? studyCats : cats.slice(m);
    const studied = rng.shuffle(take(rng, p.words, studyCats, used));
    const lures = take(rng, p.words, lureCats, used);
    const grid = rng.shuffle([...studied.map((word) => ({ word, seen: true })), ...lures.map((word) => ({ word, seen: false }))]);
    return { studied, grid };
  });
}

/** Hits minus false alarms, so picking everything is not a strategy. */
export function scoreRound(round: Round, selected: ReadonlySet<number>) {
  let hits = 0;
  let falseAlarms = 0;
  for (const i of selected) {
    if (round.grid[i]?.seen) hits++;
    else falseAlarms++;
  }
  return { hits, falseAlarms, credit: Math.max(0, Math.min(1, (hits - falseAlarms) / round.studied.length)) };
}

export const studyDuration = (p: Params) => p.words * (p.wordMs + p.gapMs);
