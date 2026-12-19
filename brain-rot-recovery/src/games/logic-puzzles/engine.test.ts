import { consistentOrders, makeItems, paramsFor, solve, type Clue } from './engine';

describe('logic-puzzles engine', () => {
  it('scales with level', () => {
    expect(paramsFor(1, false)).toMatchObject({ people: 3, inverse: 0, redundant: false, items: 6 });
    expect(paramsFor(4, false)).toMatchObject({ people: 4, redundant: false });
    expect(paramsFor(4, false).inverse).toBeGreaterThan(0);
    expect(paramsFor(6, false)).toMatchObject({ people: 5, redundant: true });
    expect(paramsFor(8, false).questions).toContain('compare');
    expect(paramsFor(3, false).questions).not.toContain('compare');
    expect(paramsFor(5, true).items).toBe(4);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(8, false);
    expect(makeItems(p, 3)).toEqual(makeItems(p, 3));
    expect(makeItems(p, 3)).not.toEqual(makeItems(p, 4));
  });

  it('solves by brute force', () => {
    const clues: Clue[] = [
      { more: 0, less: 1, inverse: false },
      { more: 0, less: 2, inverse: false },
    ];
    expect(consistentOrders([0, 1, 2], clues)).toHaveLength(2);
    expect(solve([0, 1, 2], clues, { kind: 'most' })).toBe(0);
    expect(solve([0, 1, 2], clues, { kind: 'least' })).toBeNull();
    expect(solve([0, 1, 2], clues, { kind: 'compare', a: 1, b: 2 })).toBe('cant');
    expect(solve([0, 1, 2], clues, { kind: 'compare', a: 2, b: 0 })).toBe('no');
  });

  it('every puzzle has a uniquely determined answer among its options', () => {
    const verdicts = { yes: 0, no: 0, cant: 0 };
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false);
      for (let seed = 1; seed <= 40; seed++) {
        for (const pz of makeItems(p, seed * 13 + level)) {
          expect(pz.people).toHaveLength(p.people);
          expect(new Set(pz.people).size).toBe(p.people);
          // Clues are consistent and every person is mentioned.
          expect(consistentOrders(pz.people, pz.clues).length).toBeGreaterThan(0);
          const mentioned = new Set(pz.clues.flatMap((c) => [c.more, c.less]));
          expect(mentioned.size).toBe(p.people);
          expect(solve(pz.people, pz.clues, pz.question)).toBe(pz.answer);
          expect(pz.options.filter((o) => o === pz.answer)).toHaveLength(1);
          expect(new Set(pz.options).size).toBe(pz.options.length);
          if (pz.question.kind === 'compare') {
            expect(pz.options).toEqual(['yes', 'no', 'cant']);
            verdicts[pz.answer as 'yes' | 'no' | 'cant']++;
            // never answerable by reading a single clue
            const { a, b } = pz.question;
            expect(pz.clues.some((c) => (c.more === a && c.less === b) || (c.more === b && c.less === a))).toBe(false);
          } else {
            expect(pz.options.length).toBe(Math.min(4, p.people));
            for (const o of pz.options) expect(pz.people).toContain(o);
          }
          if (level < 4) expect(pz.clues.every((c) => !c.inverse)).toBe(true);
        }
      }
    }
    // "Can't tell" is sometimes the right answer.
    expect(verdicts.cant).toBeGreaterThan(10);
    expect(verdicts.yes).toBeGreaterThan(10);
    expect(verdicts.no).toBeGreaterThan(10);
  });

  it('adds a redundant clue from level 6', () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const pz of makeItems(paramsFor(6, false), seed)) expect(pz.clues.length).toBeGreaterThanOrEqual(pz.people.length);
      for (const pz of makeItems(paramsFor(3, false), seed)) expect(pz.clues.length).toBe(pz.people.length - 1);
    }
  });
});
