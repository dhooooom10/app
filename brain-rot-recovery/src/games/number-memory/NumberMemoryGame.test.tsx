import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { directionPlan, expectedAnswer, makeDigits, nextSpan, paramsFor, showDuration } from './engine';
import { NumberMemoryGame } from './NumberMemoryGame';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

async function typeDigits(s: string) {
  for (const ch of s) await fireEvent.press(screen.getByTestId(`numpad-${ch}`));
  await fireEvent.press(screen.getByTestId('numpad-ok'));
}

describe('NumberMemoryGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('shows digits one at a time, adapts the span and reports credit', async () => {
    const onFinish = jest.fn();
    const level = 7;
    const seed = 321;
    await renderUI(<NumberMemoryGame {...base} short level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, true, 1);
    const plan = directionPlan(p, seed);

    let span = p.startSpan;
    let maxSpan = 0;
    for (let i = 0; i < p.trials; i++) {
      const digits = makeDigits(seed, i, span);
      // the first digit becomes visible after the lead time
      await tick(p.leadMs + 100);
      expect(screen.getByTestId('nm-digit')).toHaveTextContent(String(digits[0]));
      await tick(showDuration(p, span) - p.leadMs);
      if (plan[i]) expect(screen.getByText(/BACKWARDS/)).toBeTruthy();
      const expected = expectedAnswer(digits, plan[i]).join('');
      const ok = i !== 2; // one mistake: the last digit is dropped
      await typeDigits(ok ? expected : expected.slice(0, -1));
      if (ok) maxSpan = Math.max(maxSpan, span);
      await tick(ok ? 700 : 1800);
      span = nextSpan(p, span, ok);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    expect(out).toMatchObject({ correct: 5, total: 6 });
    expect(out.details.maxSpan).toBe(maxSpan);
    expect(out.accuracy).toBeGreaterThan(5 / 6);
    expect(out.accuracy).toBeLessThan(1);
  });
});
