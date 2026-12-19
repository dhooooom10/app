import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeRounds, paramsFor } from './engine';
import { VisualMemoryGame } from './VisualMemoryGame';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('VisualMemoryGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('studies, recalls and reports hits minus false alarms', async () => {
    const onFinish = jest.fn();
    const level = 5;
    const seed = 2024;
    await renderUI(<VisualMemoryGame {...base} short={false} level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, false, 1);
    const rounds = makeRounds(p, seed);

    const credits: number[] = [];
    let hits = 0;
    for (let r = 0; r < rounds.length; r++) {
      expect(screen.getByTestId('vm-study')).toBeTruthy();
      await tick(p.studyMs);
      const seen = rounds[r].grid.map((c, i) => (c.seen ? i : -1)).filter((i) => i >= 0);
      const unseen = rounds[r].grid.map((c, i) => (!c.seen ? i : -1)).filter((i) => i >= 0);
      // round 0: one false alarm; others perfect. Toggle one off again to check deselection.
      await fireEvent.press(screen.getByTestId(`vm-item-${unseen[1]}`));
      await fireEvent.press(screen.getByTestId(`vm-item-${unseen[1]}`));
      for (const i of seen) await fireEvent.press(screen.getByTestId(`vm-item-${i}`));
      if (r === 0) await fireEvent.press(screen.getByTestId(`vm-item-${unseen[0]}`));
      await fireEvent.press(screen.getByTestId('vm-done'));
      hits += seen.length;
      credits.push(r === 0 ? (p.items - 1) / p.items : 1);
      await tick(1600);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    expect(out).toMatchObject({ correct: hits, total: p.items * 4, details: { falseAlarms: 1 } });
    expect(out.accuracy).toBeCloseTo(credits.reduce((a, b) => a + b, 0) / 4);
  });
});
