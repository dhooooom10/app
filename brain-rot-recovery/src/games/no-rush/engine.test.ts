import { createRng } from '@/core/rng';

import { makeItem, makeItems, paramsFor, solve } from './engine';

describe('no-rush engine', () => {
  it('scales the number of symbols and scales with level', () => {
    expect(paramsFor(1, false, 1).k).toBe(2);
    expect(paramsFor(5, false, 1).k).toBe(3);
    expect(paramsFor(10, false, 1).k).toBe(4);
    expect(paramsFor(1, false, 1).items).toBe(6);
    expect(paramsFor(1, true, 1).items).toBe(4);
    expect(paramsFor(10, false, 1).forms).toContain('sub');
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(7, false, 1);
    expect(makeItems(p, 5)).toEqual(makeItems(p, 5));
    expect(makeItems(p, 5)).not.toEqual(makeItems(p, 6));
  });

  it('every item is derivable scale by scale, with one unique integer answer', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false, 1);
      for (let seed = 1; seed <= 40; seed++) {
        const item = makeItem(p, createRng(seed * 31 + level));
        expect(item.equations).toHaveLength(p.k - 1);
        expect(item.symbols).toHaveLength(p.k);
        expect(new Set(item.symbols.map((s) => s.kind)).size).toBe(p.k);
        // Each scale balances with the hidden weights.
        for (const eq of item.equations) {
          const side = (gs: typeof eq.left) => gs.reduce((s, g) => s + g.n * item.weights[g.sym], 0);
          expect(side(eq.left)).toBe(side(eq.right));
        }
        // Solving step by step, using only what is shown, recovers the weights.
        const solved = solve(item.equations, p.k);
        expect(solved).toEqual(item.weights);
        const { target, qty, unit } = item.question;
        expect(target).toBe(p.k - 1);
        expect(item.answer).toBe((qty * solved![target]) / solved![unit]);
        expect(Number.isInteger(item.answer)).toBe(true);
        expect(item.answer).toBeGreaterThan(0);
        // Distinct weights: two different symbols never weigh the same.
        expect(new Set(item.weights).size).toBe(p.k);
        // Four distinct positive options, exactly one correct.
        expect(item.options).toHaveLength(4);
        expect(new Set(item.options).size).toBe(4);
        expect(item.options.filter((o) => o === item.answer)).toHaveLength(1);
        expect(item.options.every((o) => Number.isInteger(o) && o > 0)).toBe(true);
      }
    }
  });

  it('higher levels use multi-step forms', () => {
    const p = paramsFor(10, false, 1);
    const items = Array.from({ length: 30 }, (_, s) => makeItem(p, createRng(s + 1)));
    const twoGroups = items.filter((it) => it.equations.some((e) => e.left.length + e.right.length > 2));
    const withCoef = items.filter((it) => it.equations.some((e) => [...e.left, ...e.right].every((g) => g.n > 1)));
    expect(twoGroups.length).toBeGreaterThan(5);
    expect(withCoef.length).toBeGreaterThan(3);
  });

  it('solve rejects scales with more than one unknown', () => {
    expect(
      solve(
        [{ left: [{ sym: 1, n: 1 }], right: [{ sym: 2, n: 1 }] }],
        3,
      ),
    ).toBeNull();
  });
});
