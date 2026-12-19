import { createRng, type Rng } from '@/core/rng';

export type Ask = 'larger' | 'smaller';
export type Kind = 'digit' | 'twoDigit' | 'threeDigit' | 'decimal' | 'fraction';

/** An exact rational value: num / den, with how it is written. */
export interface NumVal {
  num: number;
  den: number;
  text: string;
}

export interface Trial {
  pair: [NumVal, NumVal];
  ask: Ask;
}

export interface Params {
  trials: number;
  kind: Kind;
  /** Values are close together (harder). */
  close: boolean;
  /** The cue (larger / smaller) can change from trial to trial. */
  switching: boolean;
  limitMs: number;
}

const lvl = (level: number) => Math.max(1, Math.min(10, Math.round(level)));

export function paramsFor(level: number, short: boolean, timeScale: number): Params {
  const L = lvl(level);
  const kind: Kind = L <= 2 ? 'digit' : L <= 4 ? 'twoDigit' : L <= 6 ? 'threeDigit' : L <= 8 ? 'decimal' : 'fraction';
  return {
    trials: short ? 12 : 20,
    kind,
    close: L % 2 === 0,
    switching: L >= 5,
    limitMs: Math.round((4000 - L * 200) * timeScale),
  };
}

const int = (n: number): NumVal => ({ num: n, den: 1, text: String(n) });

/** -1 if a < b, 1 if a > b, 0 if equal (exact, no floating point). */
export const compare = (a: NumVal, b: NumVal) => Math.sign(a.num * b.den - b.num * a.den);

function decimal(whole: number, hundredths: number): NumVal {
  const num = whole * 100 + hundredths;
  const frac = hundredths % 10 === 0 ? String(hundredths / 10) : String(hundredths).padStart(2, '0');
  return { num, den: 100, text: `${whole}.${frac}` };
}

function makePair(p: Params, rng: Rng): [NumVal, NumVal] {
  switch (p.kind) {
    case 'digit': {
      const a = rng.int(1, 9);
      const options = Array.from({ length: 9 }, (_, i) => i + 1).filter((b) => b !== a && (!p.close || Math.abs(b - a) <= 2));
      return [int(a), int(rng.pick(options))];
    }
    case 'twoDigit': {
      const a = rng.int(10, 99);
      let b = a;
      while (b === a) b = p.close ? Math.max(10, Math.min(99, a + rng.int(-9, 9))) : rng.int(10, 99);
      return [int(a), int(b)];
    }
    case 'threeDigit': {
      const a = rng.int(100, 999);
      const maxDiff = Math.max(1, Math.floor(a * (p.close ? 0.03 : 0.1)) - 1);
      let b = a;
      while (b === a || b < 100 || b > 999) b = a + (rng.chance(0.5) ? 1 : -1) * rng.int(1, maxDiff);
      return [int(a), int(b)];
    }
    case 'decimal': {
      // One value with tenths, the other with hundredths, e.g. 0.5 vs 0.45.
      const whole = p.close ? rng.int(0, 9) : 0;
      const tenths = rng.int(1, 9);
      let h = 0;
      while (h % 10 === 0) h = rng.int(Math.max(1, (tenths - 1) * 10 + 1), Math.min(99, (tenths + 1) * 10 - 1));
      return [decimal(whole, tenths * 10), decimal(whole, h)];
    }
    case 'fraction': {
      const maxDen = p.close ? 12 : 9;
      for (;;) {
        const d1 = rng.int(2, maxDen);
        const d2 = rng.int(2, maxDen);
        const a: NumVal = { num: rng.int(1, d1 - 1), den: d1, text: '' };
        const b: NumVal = { num: rng.int(1, d2 - 1), den: d2, text: '' };
        const diff = Math.abs(a.num / a.den - b.num / b.den);
        if (compare(a, b) === 0 || diff > (p.close ? 0.12 : 0.3)) continue;
        a.text = `${a.num}/${a.den}`;
        b.text = `${b.num}/${b.den}`;
        return [a, b];
      }
    }
  }
}

export function makeTrials(p: Params, seed: number): Trial[] {
  const rng = createRng(seed);
  return Array.from({ length: p.trials }, () => {
    const pair = rng.shuffle(makePair(p, rng)) as [NumVal, NumVal];
    const ask: Ask = p.switching && rng.chance(0.5) ? 'smaller' : 'larger';
    return { pair, ask };
  });
}

/** Index (0 or 1) of the card to tap. */
export function answerFor(t: Trial): 0 | 1 {
  const c = compare(t.pair[0], t.pair[1]);
  return (t.ask === 'larger') === c > 0 ? 0 : 1;
}
