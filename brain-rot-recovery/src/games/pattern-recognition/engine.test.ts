import { differingAttrs, figKey, makeItems, paramsFor, type Figure } from './engine';

describe('pattern-recognition engine', () => {
  it('scales with level', () => {
    expect(paramsFor(1, false)).toMatchObject({ attrs: 1, rotStep: 90, cycle3: false, items: 8 });
    expect(paramsFor(5, false).attrs).toBe(2);
    expect(paramsFor(9, false)).toMatchObject({ attrs: 3, rotStep: 45, cycle3: true });
    expect(paramsFor(4, true).items).toBe(6);
  });

  it('is deterministic per seed', () => {
    const p = paramsFor(6, false);
    expect(makeItems(p, 11)).toEqual(makeItems(p, 11));
    expect(makeItems(p, 11)).not.toEqual(makeItems(p, 12));
  });

  it('builds valid items: one answer, distinct options, each distractor one attribute off', () => {
    for (let level = 1; level <= 10; level++) {
      const p = paramsFor(level, false);
      for (let seed = 1; seed <= 50; seed++) {
        for (const it of makeItems(p, seed * 31 + level)) {
          expect(it.figures).toHaveLength(4);
          expect(it.options).toHaveLength(4);
          expect(it.changing).toHaveLength(p.attrs);
          const keys = it.options.map(figKey);
          expect(new Set(keys).size).toBe(4);
          expect(keys.filter((k) => k === figKey(it.answer))).toHaveLength(1);
          for (const o of it.options) {
            if (figKey(o) === figKey(it.answer)) continue;
            expect(differingAttrs(o, it.answer)).toHaveLength(1);
          }
          // Attributes that do not change stay constant through the series and the answer.
          const series: Figure[] = [...it.figures, it.answer];
          for (const attr of ['kind', 'color', 'rotation', 'count', 'size'] as const) {
            const vals = new Set(series.map((f) => f[attr]));
            if (!it.changing.includes(attr)) expect(vals.size).toBe(1);
            else expect(vals.size).toBeGreaterThan(1);
          }
          for (const f of series) {
            expect(f.count).toBeGreaterThanOrEqual(1);
            expect(f.count).toBeLessThanOrEqual(5);
          }
        }
      }
    }
  });

  it('follows a rule the player can see: cycles repeat, steps are constant', () => {
    for (let seed = 1; seed <= 100; seed++) {
      for (const it of makeItems(paramsFor(8, false), seed)) {
        const series = [...it.figures, it.answer];
        if (it.changing.includes('rotation')) {
          const steps = series.slice(1).map((f, i) => (f.rotation - series[i].rotation + 360) % 360);
          expect(new Set(steps).size).toBe(1);
          expect([45, 315]).toContain(steps[0]);
        }
        if (it.changing.includes('color')) {
          // the answer repeats the colour one cycle earlier
          const period = series[2].color === series[0].color ? 2 : 3;
          expect(it.answer.color).toBe(series[4 - period].color);
        }
      }
    }
  });

  it('draws figures in the Logic blue when colour is not part of the rule', () => {
    let constant = 0;
    for (let level = 1; level <= 10; level++) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const it of makeItems(paramsFor(level, false), seed)) {
          if (it.changing.includes('color')) continue;
          constant++;
          expect(new Set(it.figures.map((f) => f.color))).toEqual(new Set(['blue']));
          expect(it.answer.color).toBe('blue');
        }
      }
    }
    expect(constant).toBeGreaterThan(100);
  });
});
