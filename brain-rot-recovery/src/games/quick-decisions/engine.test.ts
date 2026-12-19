import { FACT_CATEGORIES, FACT_ITEMS, isTrue, KINDS, makeTrials, paramsFor } from './engine';
import { strings } from './strings';
import { statementText } from './QuickDecisionsGame';

describe('quick-decisions engine', () => {
  it('scales the time limit and mixes in more statement types with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ trials: 20, limitMs: 4700, tier: 1 });
    expect(paramsFor(1, false, 1).kinds).toEqual(['arith', 'compare', 'category']);
    expect(paramsFor(5, false, 1).kinds).toEqual([...KINDS]);
    expect(paramsFor(10, false, 1)).toMatchObject({ limitMs: 2000, tier: 5 });
    expect(paramsFor(10, false, 1.5).limitMs).toBe(3000);
    expect(paramsFor(4, true, 1).trials).toBe(12);
  });

  it('generates reproducible, honest statements with exactly half true', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false, 1);
      const trials = makeTrials(p, 1000 + level);
      expect(makeTrials(p, 1000 + level)).toEqual(trials);
      expect(trials.filter((t) => t.truth)).toHaveLength(10);
      for (const t of trials) {
        expect(isTrue(t)).toBe(t.truth);
        expect(p.kinds).toContain(t.kind);
        if (t.kind === 'arith') {
          expect(t.shown).toBeGreaterThanOrEqual(0);
          expect(t.a - (t.op === '−' ? t.b : 0)).toBeGreaterThanOrEqual(0);
        }
        if (t.kind === 'compare') expect(t.a).not.toBe(t.b);
      }
    }
  });

  it('uses harder numbers at higher levels', () => {
    const big = (level: number) =>
      Math.max(
        ...makeTrials(paramsFor(level, false, 1), 5)
          .filter((t) => t.kind === 'arith')
          .map((t) => (t.kind === 'arith' ? t.shown : 0)),
      );
    expect(big(1)).toBeLessThanOrEqual(20);
    expect(big(10)).toBeGreaterThan(100);
  });

  it('has a complete fact table in both languages and readable sentences', () => {
    for (const lang of ['en', 'ar'] as const) {
      expect(strings[lang].items).toHaveLength(FACT_CATEGORIES);
      expect(strings[lang].categories).toHaveLength(FACT_CATEGORIES);
      for (const row of strings[lang].items) expect(row).toHaveLength(FACT_ITEMS);
    }
    const st = { kind: 'category', cat: 0, item: 0, claimed: 0, truth: true } as const;
    expect(statementText(st, strings.en).text).toBe('A lemon is a fruit');
    expect(statementText(st, strings.ar).text).toBe('الليمون من الفواكه');
    expect(statementText({ kind: 'arith', a: 7, op: '+', b: 5, shown: 12, truth: true }, strings.ar)).toEqual({ text: '7 + 5 = 12', math: true });
    expect(statementText({ kind: 'parity', n: 14, claim: 'even', truth: true }, strings.en).text).toBe('14 is an even number');
  });
});
