import { createRng, type Rng } from '@/core/rng';

export const ATTRS = ['height', 'age', 'speed', 'books'] as const;
export type Attr = (typeof ATTRS)[number];
/** Ten names per language share an index (see strings.ts). */
export const NAME_COUNT = 10;

/** `more` has more of the attribute than `less` (taller, older, faster, more books). */
export interface Clue {
  more: number;
  less: number;
  /** Phrase it the other way round ("B is shorter than A"). */
  inverse: boolean;
}

export type Question = { kind: 'most' } | { kind: 'least' } | { kind: 'second' } | { kind: 'compare'; a: number; b: number };
/** A person (name index) or a verdict for compare questions. */
export type Answer = number | 'yes' | 'no' | 'cant';

export interface Puzzle {
  attr: Attr;
  /** Name indices of the people in the puzzle. */
  people: number[];
  clues: Clue[];
  question: Question;
  options: Answer[];
  answer: Answer;
}

export interface Params {
  items: number;
  people: number;
  /** Share of clues phrased inversely (from level 4). */
  inverse: number;
  /** Add one clue that can be deduced from the others (from level 6). */
  redundant: boolean;
  questions: Question['kind'][];
}

export const toLevel = (level: number) => Math.min(10, Math.max(1, Math.round(level)));

export function paramsFor(level: number, short: boolean, _timeScale = 1): Params {
  const L = toLevel(level);
  return {
    items: short ? 4 : 6,
    people: L <= 2 ? 3 : L <= 5 ? 4 : 5,
    inverse: L >= 4 ? 0.45 : 0,
    redundant: L >= 6,
    questions:
      L <= 3
        ? ['most', 'least']
        : L <= 6
          ? ['second', 'second', 'second', 'most', 'least']
          : ['compare', 'compare', 'compare', 'compare', 'second', 'most', 'least', 'second'],
  };
}

// ---------------------------------------------------------------------------
// Brute-force solver: every ordering of the people that agrees with the clues.

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items.slice()];
  return items.flatMap((x, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p]));
}

/** Orders (most → least) consistent with all clues. */
export function consistentOrders(people: number[], clues: Clue[]): number[][] {
  return permutations(people).filter((order) => clues.every((c) => order.indexOf(c.more) < order.indexOf(c.less)));
}

/** The answer implied by the clues, or null when the clues do not settle it. */
export function solve(people: number[], clues: Clue[], q: Question): Answer | null {
  const orders = consistentOrders(people, clues);
  if (!orders.length) return null;
  if (q.kind === 'compare') {
    const above = orders.filter((o) => o.indexOf(q.a) < o.indexOf(q.b)).length;
    return above === orders.length ? 'yes' : above === 0 ? 'no' : 'cant';
  }
  const at = q.kind === 'most' ? 0 : q.kind === 'second' ? 1 : people.length - 1;
  const who = new Set(orders.map((o) => o[at]));
  return who.size === 1 ? orders[0][at] : null;
}

// ---------------------------------------------------------------------------

/** All pairs (higher, lower) implied by the clues. */
function implied(people: number[], clues: Clue[]): [number, number][] {
  const orders = consistentOrders(people, clues);
  const out: [number, number][] = [];
  for (const a of people) for (const b of people) if (a !== b && orders.every((o) => o.indexOf(a) < o.indexOf(b))) out.push([a, b]);
  return out;
}

const isClue = (clues: Clue[], a: number, b: number) => clues.some((c) => (c.more === a && c.less === b) || (c.more === b && c.less === a));

function makePuzzle(p: Params, rng: Rng): Puzzle | null {
  const attr = rng.pick(ATTRS);
  const people = rng.sample(Array.from({ length: NAME_COUNT }, (_, i) => i), p.people);
  /** Hidden truth: order[0] has the most. */
  const order = rng.shuffle(people);
  const rank = (x: number) => order.indexOf(x);
  const kind = rng.pick(p.questions);
  const clue = (a: number, b: number): Clue => {
    const [more, less] = rank(a) < rank(b) ? [a, b] : [b, a];
    return { more, less, inverse: rng.chance(p.inverse) };
  };

  // Clues: a random tree over the people (so everyone is connected). For "who" questions on
  // easier levels use the full chain so the whole order is known.
  let clues: Clue[];
  const useTree = kind === 'compare' || (p.people === 5 && rng.chance(0.5));
  if (useTree) {
    const shuffled = rng.shuffle(people);
    clues = shuffled.slice(1).map((x, i) => clue(x, shuffled[rng.int(0, i)]));
  } else {
    clues = order.slice(1).map((x, i) => clue(order[i], x));
  }
  if (p.redundant) {
    const extra = implied(people, clues).filter(([a, b]) => !isClue(clues, a, b));
    if (extra.length) clues.push(clue(...rng.pick(extra)));
  }

  let question: Question;
  if (kind === 'compare') {
    const pairs: { a: number; b: number; ans: Answer }[] = [];
    for (const a of people) {
      for (const b of people) {
        if (a >= b || isClue(clues, a, b)) continue; // never ask what a single clue states
        const [x, y] = rng.chance(0.5) ? [a, b] : [b, a];
        const ans = solve(people, clues, { kind: 'compare', a: x, b: y });
        if (ans) pairs.push({ a: x, b: y, ans });
      }
    }
    const target = rng.pick<Answer>(['yes', 'no', 'cant']);
    const fit = pairs.filter((q) => q.ans === target);
    if (!fit.length) return null;
    const chosen = rng.pick(fit);
    question = { kind: 'compare', a: chosen.a, b: chosen.b };
  } else {
    question = { kind } as Question;
  }

  const answer = solve(people, clues, question);
  if (answer === null) return null;
  const options: Answer[] =
    question.kind === 'compare'
      ? ['yes', 'no', 'cant']
      : rng.shuffle([answer, ...rng.sample(people.filter((x) => x !== answer), 3)]);
  return { attr, people, clues: rng.shuffle(clues), question, options, answer };
}

export function makeItems(p: Params, seed: number): Puzzle[] {
  const rng = createRng(seed);
  return Array.from({ length: p.items }, (_, i) => {
    for (let attempt = 0; attempt < 200; attempt++) {
      const puzzle = makePuzzle(p, rng.fork(i * 1000 + attempt));
      if (puzzle) return puzzle;
    }
    throw new Error('logic-puzzles: could not build a puzzle');
  });
}
