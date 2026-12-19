import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeRounds, paramsFor } from './engine';
import { SpatialMemoryGame } from './SpatialMemoryGame';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('SpatialMemoryGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('flashes cells, accepts picks and reports hits', async () => {
    const onFinish = jest.fn();
    const level = 5;
    const seed = 31;
    await renderUI(<SpatialMemoryGame {...base} short level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, true, 1);
    const rounds = makeRounds(p, seed);

    for (let r = 0; r < rounds.length; r++) {
      const target = rounds[r];
      await tick(p.leadMs);
      expect(screen.getAllByLabelText(/, lit$/)).toHaveLength(p.cells);
      await tick(p.flashMs);
      expect(screen.queryAllByLabelText(/, lit$/)).toHaveLength(0);
      // round 1: one wrong pick (deselect + reselect checks toggling)
      const wrong = Array.from({ length: p.grid * p.grid }, (_, i) => i).find((i) => !target.includes(i))!;
      const picks = r === 1 ? [...target.slice(0, -1), wrong] : target;
      await fireEvent.press(screen.getByTestId(`cell-${picks[0]}`));
      await fireEvent.press(screen.getByTestId(`cell-${picks[0]}`));
      for (const i of picks) await fireEvent.press(screen.getByTestId(`cell-${i}`));
      await tick(1300);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: p.cells * 4 - 1, total: p.cells * 4, details: { falseAlarms: 1 } });
  });
});
