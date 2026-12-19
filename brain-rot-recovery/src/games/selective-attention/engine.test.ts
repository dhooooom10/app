import { accuracyOf, makeRounds, matches, paramsFor, targetIndexes } from './engine';
import { strings } from './strings';

describe('selective-attention engine', () => {
  it('scales grid, targets and rule complexity with level', () => {
    const easy = paramsFor(1, false, 1);
    const hard = paramsFor(10, false, 1);
    expect(easy.rows * easy.cols).toBe(12);
    expect(hard.rows * hard.cols).toBe(36);
    expect(easy.conjunction).toBe(false);
    expect(hard.conjunction).toBe(true);
    expect(hard.targets).toBeGreaterThan(easy.targets);
    expect(paramsFor(5, false, 2).limitMs).toBe(50000);
  });

  it.each([1, 3, 4, 7, 10])('level %i: exact number of targets, reproducible', (level) => {
    const p = paramsFor(level, false, 1);
    const rounds = makeRounds(p, 5 + level);
    expect(makeRounds(p, 5 + level)).toEqual(rounds);
    expect(rounds).toHaveLength(4);
    for (const r of rounds) {
      expect(r.items).toHaveLength(p.rows * p.cols);
      expect(targetIndexes(r)).toHaveLength(p.targets);
      if (p.conjunction) {
        expect(r.rule.color && r.rule.shape).toBeTruthy();
      } else {
        expect(Number(!!r.rule.color) + Number(!!r.rule.shape)).toBe(1);
      }
    }
  });

  it('uses lures that share one feature at high levels', () => {
    const p = paramsFor(9, false, 1);
    const [r] = makeRounds(p, 3);
    const lures = r.items.filter((it) => !matches(r.rule, it) && (it.color === r.rule.color || it.shape === r.rule.shape));
    expect(lures.length).toBeGreaterThan(r.items.length / 2);
  });

  it('penalises false alarms', () => {
    expect(accuracyOf(4, 0, 4)).toBe(1);
    expect(accuracyOf(4, 2, 4)).toBe(0.75);
    expect(accuracyOf(0, 5, 4)).toBe(0);
  });

  it('describes rules in both languages with Arabic gender agreement', () => {
    expect(strings.en.ask({ color: 'blue', shape: 'square' })).toBe('Tap every blue square');
    expect(strings.ar.ask({ color: 'blue', shape: 'star' })).toBe('اضغط على كل نجمة زرقاء');
    expect(strings.ar.ask({ color: 'green' })).toBe('اضغط على كل شكل أخضر');
  });

  it('short variant has 3 rounds', () => {
    expect(makeRounds(paramsFor(2, true, 1), 1)).toHaveLength(3);
  });
});
