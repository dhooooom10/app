import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import type { GameProps } from '../types';
import { NoRushGame } from './NoRushGame';
import { makeItems, paramsFor } from './engine';
import { noRush } from './index';

const base = (over: Partial<GameProps> = {}): GameProps => ({
  level: 7,
  seed: 2024,
  timeScale: 1,
  short: false,
  paused: false,
  reduceMotion: true,
  area: { width: 360, height: 620 },
  onFinish: jest.fn(),
  onProgress: jest.fn(),
  ...over,
});

describe('NoRushGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays every item at the player’s pace; only the first answer counts', async () => {
    const props = base();
    const items = makeItems(paramsFor(7, false, 1), 2024);
    await render(<NoRushGame {...props} />);
    expect(screen.getByText('No timer — take your time.')).toBeTruthy();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      expect(screen.getAllByTestId(/^nr-scale-/)).toHaveLength(it.equations.length);
      // Waiting changes nothing: there is no timer.
      await tick(30_000, 5_000);
      const wrong = it.options.find((o) => o !== it.answer)!;
      const first = i < 4 ? it.answer : wrong;
      await fireEvent.press(screen.getByTestId(`nr-opt-${first}`));
      // A second tap (even on the right answer) is ignored.
      await fireEvent.press(screen.getByTestId(`nr-opt-${it.answer}`));
      await fireEvent.press(screen.getByTestId('nr-next'));
    }
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    const outcome = (props.onFinish as jest.Mock).mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 4, total: 6 });
    expect(outcome.reactionTimesMs).toBeUndefined();
    expect(props.onProgress).toHaveBeenLastCalledWith(6, 6);
  });

  it('renders in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await render(<NoRushGame {...base({ level: 1 })} />);
    expect(screen.getByText('ما العدد الذي يوازن الميزان الأخير؟')).toBeTruthy();
  });

  it('module metadata and example render in both languages', async () => {
    expect(noRush.strings.en.rule.length).toBeGreaterThan(10);
    expect(noRush.strings.ar.rule.length).toBeGreaterThan(10);
    const Example = noRush.Example!;
    for (const lang of ['en', 'ar'] as const) {
      setupApp({ lang });
      const view = await render(<Example />);
      expect(view.toJSON()).toBeTruthy();
      await view.unmount();
    }
  });
});
