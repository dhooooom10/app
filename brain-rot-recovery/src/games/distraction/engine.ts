import { createRng } from '@/core/rng';

export type Dir = 'left' | 'right';
export type BlinkColor = 'red' | 'pink' | 'orange' | 'purple' | 'teal';

export const NOTICE_COUNT = 6;

export interface Distractor {
  kind: 'notice' | 'blink';
  /** Delay from the start of the trial (ms). */
  atMs: number;
  /** notice: 0 = top, 1 = bottom. blink: corner 0..3. */
  slot: number;
  /** notice: which text. */
  text: number;
  color: BlinkColor;
}

export interface Trial {
  center: Dir;
  congruent: boolean;
  distractors: Distractor[];
}

export interface Params {
  trials: number;
  incongruent: number;
  limitMs: number;
  gapMs: number;
  noticeRate: number;
  blinkRate: number;
  noticeMs: number;
  blinkMs: number;
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  return {
    trials: short ? 12 : 20,
    incongruent: Math.min(0.85, 0.3 + L * 0.05),
    limitMs: Math.round((3000 - L * 150) * timeScale),
    gapMs: 400,
    noticeRate: Math.min(0.85, 0.2 + L * 0.06),
    blinkRate: L >= 5 ? Math.min(0.6, (L - 4) * 0.1) : 0,
    noticeMs: 1800,
    blinkMs: 1500,
  };
}

const BLINK_COLORS: BlinkColor[] = ['red', 'pink', 'orange', 'purple', 'teal'];

export function makeTrials(p: Params, seed: number): Trial[] {
  const rng = createRng(seed);
  return Array.from({ length: p.trials }, () => {
    const center: Dir = rng.chance(0.5) ? 'left' : 'right';
    const congruent = !rng.chance(p.incongruent);
    const distractors: Distractor[] = [];
    if (rng.chance(p.noticeRate)) {
      distractors.push({ kind: 'notice', atMs: rng.int(100, Math.round(p.limitMs * 0.6)), slot: rng.int(0, 1), text: rng.int(0, NOTICE_COUNT - 1), color: 'red' });
    }
    if (rng.chance(p.blinkRate)) {
      distractors.push({ kind: 'blink', atMs: rng.int(0, Math.round(p.limitMs * 0.5)), slot: rng.int(0, 3), text: 0, color: rng.pick(BLINK_COLORS) });
    }
    return { center, congruent, distractors };
  });
}

export const flankerDir = (t: Trial): Dir => (t.congruent ? t.center : t.center === 'left' ? 'right' : 'left');
/** Shape rotation for an arrow pointing physically left or right. */
export const rotationOf = (d: Dir) => (d === 'left' ? 270 : 90);
