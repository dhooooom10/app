import { createRng } from '@/core/rng';

import { countSolutions, isValidSolution, makePuzzle, makeSolution, paramsFor, peersOf, scorePlay } from './engine';

describe('mental-patience engine', () => {
  it('uses 4×4 up to level 5 and 6×6 after, with fewer clues as levels rise', () => {
    expect(paramsFor(1, false, 1)).toMatchObject({ size: 4, givens: 10 });
    expect(paramsFor(5, false, 1)).toMatchObject({ size: 4, givens: 6 });
    expect(paramsFor(6, false, 1)).toMatchObject({ size: 6, boxRows: 2, boxCols: 3, givens: 22 });
    expect(paramsFor(10, false, 1)).toMatchObject({ size: 6, givens: 14 });
    expect(paramsFor(10, true, 1).givens).toBeGreaterThan(paramsFor(10, false, 1).givens);
  });

  it('builds valid full grids', () => {
    for (const p of [paramsFor(1, false, 1), paramsFor(8, false, 1)]) {
      for (let seed = 1; seed <= 20; seed++) expect(isValidSolution(makeSolution(p, createRng(seed)), p)).toBe(true);
    }
  });

  it('peers: a 6×6 cell has 5 row + 5 column + 2 extra box peers', () => {
    const p = paramsFor(6, false, 1);
    expect(peersOf(0, p).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 12, 18, 24, 30]);
  });

  it('every puzzle has exactly one solution, the stored one, and the requested number of clues', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false, 1);
      for (let seed = 1; seed <= 6; seed++) {
        const pz = makePuzzle(p, seed * 101 + level);
        expect(countSolutions(pz.cells, p, 5)).toBe(1);
        expect(pz.cells.every((v, i) => v === 0 || v === pz.solution[i])).toBe(true);
        expect(pz.cells.filter(Boolean).length).toBe(p.givens);
        expect(isValidSolution(pz.solution, p)).toBe(true);
      }
    }
  });

  it('detects ambiguous grids', () => {
    const p = paramsFor(1, false, 1);
    expect(countSolutions(Array(16).fill(0), p, 2)).toBe(2);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(7, false, 1);
    expect(makePuzzle(p, 9)).toEqual(makePuzzle(p, 9));
    expect(makePuzzle(p, 9).cells).not.toEqual(makePuzzle(p, 10).cells);
  });

  it('scores mistakes, not speed', () => {
    expect(scorePlay(10, 0, 0, false)).toEqual({ correct: 10, total: 10, accuracy: 1 });
    expect(scorePlay(10, 1, 1, false)).toEqual({ correct: 9, total: 10, accuracy: 0.85 });
    expect(scorePlay(10, 3, 8, false).accuracy).toBe(0);
    expect(scorePlay(10, 0, 0, true)).toEqual({ correct: 0, total: 10, accuracy: 0 });
  });
});
