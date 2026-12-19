import { fitsAnyRule, makeItems, paramsFor } from './engine';

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

describe('number-sequence engine', () => {
  it('scales with level and supports the short (assessment) variant', () => {
    expect(paramsFor(1, false).families).toEqual(['add']);
    expect(paramsFor(10, false).families.length).toBeGreaterThan(3);
    expect(paramsFor(5, false).hiddenAnywhere).toBe(false);
    expect(paramsFor(6, false).hiddenAnywhere).toBe(true);
    expect(makeItems(paramsFor(3, false), 1)).toHaveLength(8);
    expect(makeItems(paramsFor(3, true), 1)).toHaveLength(6);
    expect(paramsFor(2.6, false).level).toBe(3);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(7, false);
    expect(makeItems(p, 42)).toEqual(makeItems(p, 42));
    expect(makeItems(p, 42)).not.toEqual(makeItems(p, 43));
  });

  it('keeps the gap at the end up to level 5', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const it of makeItems(paramsFor(5, false), seed)) expect(it.hidden).toBe(it.terms.length - 1);
    }
  });

  it('always has exactly one defensible option (brute force over seeds and levels)', () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const it of makeItems(paramsFor(level, false), seed * 7919 + level)) {
          expect(it.options).toHaveLength(4);
          expect(new Set(it.options).size).toBe(4);
          expect(it.options.filter((o) => o === it.answer)).toHaveLength(1);
          expect(it.terms[it.hidden]).toBe(it.answer);
          // The real sequence follows a known rule…
          expect(fitsAnyRule(it.terms)).toBe(true);
          for (const o of it.options) {
            expect(Number.isInteger(o) && o > 0).toBe(true);
            // …and no distractor turns it into another valid sequence.
            if (o !== it.answer) expect(fitsAnyRule(it.terms.map((t, i) => (i === it.hidden ? o : t)))).toBe(false);
          }
          expect(it.terms.every((t) => t > 0 && t < 1000)).toBe(true);
        }
      }
    }
  });

  it('uses the families of the level (with some review of the previous one)', () => {
    const fams = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) for (const it of makeItems(paramsFor(9, false), seed)) fams.add(it.family);
    expect(fams.has('altOps')).toBe(true);
    for (const f of fams) expect(['altOps', 'affine', 'interleave']).toContain(f);
  });
});
