import { flankerDir, makeTrials, NOTICE_COUNT, paramsFor, rotationOf } from './engine';
import { strings } from './strings';

describe('distraction engine', () => {
  it('scales conflict, time pressure and distractors with level', () => {
    const easy = paramsFor(1, false, 1);
    const hard = paramsFor(10, false, 1);
    expect(hard.incongruent).toBeGreaterThan(easy.incongruent);
    expect(hard.limitMs).toBeLessThan(easy.limitMs);
    expect(hard.noticeRate).toBeGreaterThan(easy.noticeRate);
    expect(easy.blinkRate).toBe(0);
    expect(paramsFor(5, false, 1).blinkRate).toBeGreaterThan(0);
    expect(paramsFor(4, false, 2).limitMs).toBe(4800);
    expect(paramsFor(4, true, 1).trials).toBe(12);
  });

  it('generates reproducible trials with the requested mix', () => {
    const p = { ...paramsFor(8, false, 1), trials: 400 };
    const trials = makeTrials(p, 3);
    expect(makeTrials(p, 3)).toEqual(trials);
    const inc = trials.filter((t) => !t.congruent).length / trials.length;
    expect(inc).toBeGreaterThan(p.incongruent - 0.08);
    expect(inc).toBeLessThan(p.incongruent + 0.08);
    const left = trials.filter((t) => t.center === 'left').length / trials.length;
    expect(left).toBeGreaterThan(0.4);
    expect(left).toBeLessThan(0.6);
    expect(trials.some((t) => t.distractors.some((d) => d.kind === 'blink'))).toBe(true);
    for (const t of trials)
      for (const d of t.distractors) {
        expect(d.atMs).toBeLessThan(p.limitMs);
        if (d.kind === 'notice') expect(d.text).toBeLessThan(NOTICE_COUNT);
      }
  });

  it('flankers point the same or the opposite way', () => {
    expect(flankerDir({ center: 'left', congruent: true, distractors: [] })).toBe('left');
    expect(flankerDir({ center: 'left', congruent: false, distractors: [] })).toBe('right');
    expect(rotationOf('left')).toBe(270);
    expect(rotationOf('right')).toBe(90);
  });

  it('has enough localized notifications', () => {
    expect(strings.en.notices).toHaveLength(NOTICE_COUNT);
    expect(strings.ar.notices).toHaveLength(NOTICE_COUNT);
  });
});
