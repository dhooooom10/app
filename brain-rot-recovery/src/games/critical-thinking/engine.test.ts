import { argmaxUnique, makeItems, paramsFor, sameOption, solve, verdictOf, type Item } from './engine';
import { strings } from './strings';
import { itemText } from './text';

const all = (level: number, seeds = 40, short = false): Item[] =>
  Array.from({ length: seeds }, (_, s) => makeItems(paramsFor(level, short), s * 17 + level)).flat();

describe('critical-thinking engine', () => {
  it('scales with level', () => {
    expect(paramsFor(1, false)).toMatchObject({ cols: 3, items: 6, kinds: ['maxIn', 'minIn', 'bestCol'] });
    expect(paramsFor(3, false).kinds).toContain('increase');
    expect(paramsFor(5, false)).toMatchObject({ cols: 4, kinds: ['statement'] });
    expect(paramsFor(8, false).kinds).toContain('totalOf');
    expect(paramsFor(10, false).kinds).toContain('pct');
    expect(paramsFor(10, true).items).toBe(4);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(9, false);
    expect(makeItems(p, 8)).toEqual(makeItems(p, 8));
    expect(makeItems(p, 8)).not.toEqual(makeItems(p, 9));
  });

  it('every item has exactly one correct option, computed from the table alone', () => {
    for (let level = 1; level <= 10; level++) {
      for (const it of all(level)) {
        expect(it.table).toHaveLength(3);
        for (const row of it.table) for (const v of row) expect(v).toBeGreaterThan(0);
        const correct = solve(it.table, it.question);
        expect(correct).not.toBeNull();
        expect(sameOption(it.options[it.answer], correct!)).toBe(true);
        expect(it.options.filter((o) => sameOption(o, correct!))).toHaveLength(1);
        const keys = it.options.map((o) => `${o.t}:${o.v}`);
        expect(new Set(keys).size).toBe(keys.length);
        expect(it.options.length).toBeGreaterThanOrEqual(3);
        expect(it.options.length).toBeLessThanOrEqual(4);
      }
    }
  });

  it('"which is highest" questions never have ties', () => {
    for (const level of [1, 2, 3, 4, 7, 8]) {
      for (const it of all(level)) {
        const { kind, col, col2, e } = it.question;
        const t = it.table;
        if (kind === 'maxIn') expect(argmaxUnique(t.map((r) => r[col]))).not.toBeNull();
        if (kind === 'minIn') expect(argmaxUnique(t.map((r) => -r[col]))).not.toBeNull();
        if (kind === 'bestCol') expect(argmaxUnique(t[e])).not.toBeNull();
        if (kind === 'increase') expect(argmaxUnique(t.map((r) => r[col2] - r[col]))).not.toBeNull();
      }
    }
  });

  it('statements are true, false or untestable in fair proportions', () => {
    const counts = { true: 0, false: 0, cant: 0 };
    for (const level of [5, 6, 9, 10]) {
      for (const it of all(level)) {
        if (it.question.kind !== 'statement') continue;
        const v = verdictOf(it.table, it.question)!;
        counts[v]++;
        if (it.question.statement === 'unknown' || it.question.statement === 'future') expect(v).toBe('cant');
        else expect(v).not.toBe('cant');
      }
    }
    expect(counts.true).toBeGreaterThan(40);
    expect(counts.false).toBeGreaterThan(40);
    expect(counts.cant).toBeGreaterThan(40);
  });

  it('percent and ratio questions use whole numbers', () => {
    for (const it of all(10, 60)) {
      const o = it.options[it.answer];
      if (it.question.kind === 'pct') expect(o).toMatchObject({ t: 'num', unit: '%' });
      if (it.question.kind === 'ratio') expect(o).toMatchObject({ t: 'num', unit: '×' });
      for (const opt of it.options) if (opt.t === 'num') expect(Number.isInteger(opt.v) && opt.v > 0).toBe(true);
    }
  });

  it('fills every placeholder in both languages', () => {
    for (let level = 1; level <= 10; level++) {
      for (const it of all(level, 10)) {
        for (const lang of ['en', 'ar'] as const) {
          const text = itemText(strings[lang], it);
          expect(text).not.toMatch(/[{}]/);
          expect(text.length).toBeGreaterThan(8);
        }
      }
    }
  });
});
