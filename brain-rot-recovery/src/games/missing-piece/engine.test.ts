import { blockAt, makeItems, orbit, paramsFor, sameBlock, satisfiesAnyRule, withBlock, type Grid, type Item } from './engine';

/** Independent check: the grid with block `b` obeys the item's own rule. */
function obeysRule(it: Item, g: Grid, tile: number): boolean {
  const rules = it.rule === 'diag' ? ['diag', 'antiDiag'] : [it.rule];
  return rules.some((rule) =>
    g.every((row, r) => row.every((v, c) => orbit(rule as Item['rule'], g.length, r, c, tile).every(([i, j]) => g[i][j] === v))),
  );
}

describe('missing-piece engine', () => {
  it('scales with level', () => {
    expect(paramsFor(1, false)).toMatchObject({ rule: 'mirrorLR', size: 4, colors: 2, block: 2, items: 8 });
    expect(paramsFor(3, false).rule).toBe('mirrorBoth');
    expect(paramsFor(5, false)).toMatchObject({ rule: 'tile', colors: 3 });
    expect(paramsFor(7, false)).toMatchObject({ rule: 'rot90', size: 6 });
    expect(paramsFor(10, false)).toMatchObject({ rule: 'diag', colors: 4, block: 3 });
    expect(paramsFor(2, true).items).toBe(6);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(7, false);
    expect(makeItems(p, 5)).toEqual(makeItems(p, 5));
    expect(makeItems(p, 5)).not.toEqual(makeItems(p, 6));
  });

  it('has exactly one piece that completes the grid (brute force)', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false);
      for (let seed = 1; seed <= 25; seed++) {
        for (const it of makeItems(p, seed * 101 + level)) {
          expect(it.options).toHaveLength(4);
          expect(sameBlock(blockAt(it.grid, it.row, it.col, it.block), it.answer)).toBe(true);
          expect(obeysRule(it, it.grid, p.tile)).toBe(true);
          const keys = new Set(it.options.map((o) => JSON.stringify(o)));
          expect(keys.size).toBe(4);
          const completing = it.options.filter((o) => satisfiesAnyRule(withBlock(it.grid, it.row, it.col, o)));
          expect(completing).toHaveLength(1);
          expect(sameBlock(completing[0], it.answer)).toBe(true);
        }
      }
    }
  });

  it('only removes pieces that can be worked out from the visible cells', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const it of makeItems(paramsFor(9, false), seed)) {
        const inside = (r: number, c: number) => r >= it.row && r < it.row + it.block && c >= it.col && c < it.col + it.block;
        for (let r = it.row; r < it.row + it.block; r++) {
          for (let c = it.col; c < it.col + it.block; c++) {
            const rule = it.grid.every((row, i) => row.every((v, j) => v === it.grid[j][i])) ? 'diag' : 'antiDiag';
            expect(orbit(rule, it.grid.length, r, c).some(([i, j]) => !inside(i, j))).toBe(true);
          }
        }
      }
    }
  });
});
