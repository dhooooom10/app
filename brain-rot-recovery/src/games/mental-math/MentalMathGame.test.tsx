import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeProblems, paramsFor } from './engine';
import { MentalMathGame, problemText } from './MentalMathGame';
import { strings } from './strings';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

async function typeAnswer(n: number) {
  for (const ch of String(n)) await fireEvent.press(screen.getByTestId(`numpad-${ch}`));
  await fireEvent.press(screen.getByTestId('numpad-ok'));
}

describe('MentalMathGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('takes typed answers, reveals the right one after a mistake and reports times', async () => {
    setupApp({ lang: 'en' });
    const onFinish = jest.fn();
    const level = 6;
    const seed = 17;
    await renderUI(<MentalMathGame {...base} short={false} level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, false, 1);
    const problems = makeProblems(p, seed);

    for (let i = 0; i < problems.length; i++) {
      expect(screen.getByTestId('mm-problem')).toHaveTextContent(problemText(problems[i], strings.en));
      await tick(1000);
      const ok = i !== 3;
      await typeAnswer(ok ? problems[i].answer : problems[i].answer + 1);
      if (!ok) expect(screen.getByText(`The answer is ${problems[i].answer}`)).toBeTruthy();
      await tick(ok ? 500 : p.revealMs);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    expect(out).toMatchObject({ correct: 9, total: 10 });
    expect(out.reactionTimesMs).toHaveLength(9);
    expect(Math.min(...out.reactionTimesMs)).toBeGreaterThanOrEqual(1000);
  });

  it('words percentages in Arabic', async () => {
    setupApp({ lang: 'ar' });
    const problems = makeProblems(paramsFor(9, true, 1), 2);
    await renderUI(<MentalMathGame {...base} short level={9} seed={2} onFinish={jest.fn()} />);
    expect(screen.getByTestId('mm-problem')).toHaveTextContent(problemText(problems[0], strings.ar));
    expect(problemText(problems[0], strings.ar)).toMatch(/% من /);
  });
});
