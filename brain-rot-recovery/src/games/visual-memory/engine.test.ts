import { itemKey } from '../kit/items';
import { makeRounds, paramsFor, scoreRound } from './engine';

describe('visual-memory engine', () => {
  it('scales items, study time and lure similarity with level', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ items: 3, rounds: 4, studyMs: 2700, similarLures: false });
    expect(paramsFor(5, false, 1)).toMatchObject({ items: 5, similarLures: true });
    expect(paramsFor(10, false, 1)).toMatchObject({ items: 8, studyMs: 7200 });
    expect(paramsFor(10, false, 1.5).studyMs).toBe(10800);
    expect(paramsFor(3, true, 1).rounds).toBe(3);
  });

  it('builds reproducible rounds of studied items plus as many new ones', () => {
    for (const level of [2, 6, 10]) {
      const p = paramsFor(level, false, 1);
      const rounds = makeRounds(p, 11);
      expect(makeRounds(p, 11)).toEqual(rounds);
      for (const r of rounds) {
        expect(r.grid).toHaveLength(p.items * 2);
        const keys = r.grid.map((c) => itemKey(c.item));
        expect(new Set(keys).size).toBe(keys.length);
        const seen = r.grid.filter((c) => c.seen).map((c) => itemKey(c.item));
        expect(seen.sort()).toEqual(r.studied.map(itemKey).sort());
      }
    }
  });

  it('uses look-alike lures from level 5 (same shape or same colour)', () => {
    const p = paramsFor(7, false, 1);
    for (const r of makeRounds(p, 5)) {
      for (const lure of r.grid.filter((c) => !c.seen)) {
        expect(r.studied.some((s) => (s.shape === lure.item.shape) !== (s.color === lure.item.color))).toBe(true);
      }
    }
  });

  it('scores hits minus false alarms', () => {
    const p = paramsFor(1, false, 1);
    const [r] = makeRounds(p, 3);
    const seen = r.grid.map((c, i) => (c.seen ? i : -1)).filter((i) => i >= 0);
    const unseen = r.grid.map((c, i) => (!c.seen ? i : -1)).filter((i) => i >= 0);
    expect(scoreRound(r, new Set(seen)).credit).toBe(1);
    expect(scoreRound(r, new Set([seen[0], seen[1], unseen[0]]))).toEqual({ hits: 2, falseAlarms: 1, credit: 1 / 3 });
    expect(scoreRound(r, new Set([...seen, ...unseen])).credit).toBe(0);
  });
});
