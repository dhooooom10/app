import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import type { GameProps } from '../types';
import { MentalPatienceGame } from './MentalPatienceGame';
import { makePuzzle, paramsFor } from './engine';
import { mentalPatience } from './index';

const base = (over: Partial<GameProps> = {}): GameProps => ({
  level: 2,
  seed: 31,
  timeScale: 1,
  short: false,
  paused: false,
  reduceMotion: true,
  area: { width: 360, height: 620 },
  onFinish: jest.fn(),
  onProgress: jest.fn(),
  ...over,
});

async function fill(cell: number, value: number, n: number) {
  await fireEvent.press(screen.getByTestId(`mp-cell-${Math.floor(cell / n)}-${cell % n}`));
  await fireEvent.press(screen.getByTestId(`mp-num-${value}`));
}

describe('MentalPatienceGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('solving the grid without mistakes scores 100%', async () => {
    const props = base({ level: 7 });
    const pz = makePuzzle(paramsFor(7, false, 1), 31);
    await render(<MentalPatienceGame {...props} />);
    const empties = pz.cells.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
    for (const i of empties) await fill(i, pz.solution[i], 6);
    expect(screen.getByText('Solved — well done.')).toBeTruthy();
    expect(props.onFinish).not.toHaveBeenCalled();
    await tick(1000);
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    const outcome = (props.onFinish as jest.Mock).mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: empties.length, total: empties.length, accuracy: 1 });
    expect(outcome.details).toMatchObject({ mistakes: 0, size: 6 });
    expect(props.onProgress).toHaveBeenLastCalledWith(empties.length, empties.length);
  });

  it('a wrong number found by Check costs 15% and that cell no longer counts as correct', async () => {
    const props = base();
    const pz = makePuzzle(paramsFor(2, false, 1), 31);
    await render(<MentalPatienceGame {...props} />);
    const empties = pz.cells.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
    const [first, ...rest] = empties;
    const wrong = (pz.solution[first] % 4) + 1;
    await fill(first, wrong, 4);
    await fireEvent.press(screen.getByTestId('mp-check'));
    expect(screen.getByText('Some cells need another look.')).toBeTruthy();
    // Checking again without changing anything does not count twice.
    await fireEvent.press(screen.getByTestId('mp-check'));
    await fill(first, pz.solution[first], 4);
    for (const i of rest) await fill(i, pz.solution[i], 4);
    await tick(1000);
    const outcome = (props.onFinish as jest.Mock).mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: empties.length - 1, total: empties.length, accuracy: 0.85 });
    expect(outcome.details).toMatchObject({ mistakes: 1, checks: 2 });
  });

  it('given cells cannot be changed', async () => {
    const pz = makePuzzle(paramsFor(1, false, 1), 31);
    await render(<MentalPatienceGame {...base({ level: 1 })} />);
    const g = pz.cells.findIndex((v) => v !== 0);
    const cell = screen.getByTestId(`mp-cell-${Math.floor(g / 4)}-${g % 4}`);
    expect(cell).toBeDisabled();
  });

  it('showing the solution asks first and ends with 0%', async () => {
    const props = base();
    await render(<MentalPatienceGame {...props} />);
    await fireEvent.press(screen.getByTestId('mp-reveal'));
    expect(screen.getByText('Show the solution?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    await tick(2000);
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    expect((props.onFinish as jest.Mock).mock.calls[0][0]).toMatchObject({ correct: 0, accuracy: 0 });
  });

  it('renders in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await render(<MentalPatienceGame {...base()} />);
    expect(screen.getByText('اختر خانة فارغة، ثم رقما.')).toBeTruthy();
    expect(screen.getByLabelText('مسح')).toBeTruthy();
  });

  it('module metadata and example render in both languages', async () => {
    expect(mentalPatience.strings.en.rule.length).toBeGreaterThan(10);
    expect(mentalPatience.strings.ar.rule.length).toBeGreaterThan(10);
    const Example = mentalPatience.Example!;
    for (const lang of ['en', 'ar'] as const) {
      setupApp({ lang });
      const view = await render(<Example />);
      expect(view.toJSON()).toBeTruthy();
      await view.unmount();
    }
  });
});
