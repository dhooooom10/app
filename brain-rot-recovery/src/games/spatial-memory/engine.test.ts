import { makeRounds, paramsFor, scoreRound } from './engine';

describe('spatial-memory engine', () => {
  it('grows the board and the number of lit cells with level', () => {
    const grids = Array.from({ length: 10 }, (_, i) => paramsFor(i + 1, false, 1).grid);
    expect(grids).toEqual([3, 3, 4, 4, 4, 5, 5, 5, 6, 6]);
    const cells = Array.from({ length: 10 }, (_, i) => paramsFor(i + 1, false, 1).cells);
    expect(cells[0]).toBe(3);
    expect(cells[9]).toBe(9);
    for (let i = 1; i < 10; i++) expect(cells[i]).toBeGreaterThanOrEqual(cells[i - 1]);
    for (let l = 1; l <= 10; l++) {
      const p = paramsFor(l, false, 1);
      expect(p.cells).toBeLessThanOrEqual((p.grid * p.grid) / 2);
    }
    expect(paramsFor(4, true, 1).rounds).toBe(4);
    expect(paramsFor(4, false, 1.6).flashMs).toBe(2400);
  });

  it('lights distinct cells inside the board, reproducibly', () => {
    const p = paramsFor(9, false, 1);
    const rounds = makeRounds(p, 42);
    expect(makeRounds(p, 42)).toEqual(rounds);
    expect(rounds).toHaveLength(6);
    for (const r of rounds) {
      expect(new Set(r).size).toBe(p.cells);
      for (const i of r) expect(i).toBeLessThan(p.grid * p.grid);
    }
  });

  it('scores hits; each wrong pick is also a miss', () => {
    expect(scoreRound([1, 4, 7], [7, 1, 4])).toEqual({ hits: 3, falseAlarms: 0, credit: 1 });
    expect(scoreRound([1, 4, 7], [1, 4, 8])).toEqual({ hits: 2, falseAlarms: 1, credit: 2 / 3 });
  });
});
