import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { figKey, makeItems, paramsFor } from './engine';
import { PatternRecognitionGame } from './PatternRecognitionGame';

const base = { timeScale: 1, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('PatternRecognitionGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays to the end and reports correct / total once', async () => {
    const onFinish = jest.fn();
    await renderUI(<PatternRecognitionGame {...base} level={5} seed={2024} short={false} onFinish={onFinish} />);
    const items = makeItems(paramsFor(5, false), 2024);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const right = it.options.findIndex((o) => figKey(o) === figKey(it.answer));
      expect(screen.getByTestId('pattern-gap')).toBeTruthy();
      await fireEvent.press(screen.getByTestId(`option-${i % 3 === 2 ? (right + 1) % 4 : right}`));
      expect(screen.queryByTestId('pattern-gap')).toBeNull(); // the answer is revealed in the gap
      await tick(1000);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 6, total: 8 });
    expect(outcome.reactionTimesMs).toHaveLength(6);
  });

  it('describes figures for screen readers in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await renderUI(<PatternRecognitionGame {...base} level={1} seed={1} short onFinish={jest.fn()} />);
    expect(screen.getByText('أي شكل يأتي بعد ذلك؟')).toBeTruthy();
    expect(screen.getByLabelText(/^الخيار 1: /)).toBeTruthy();
  });
});
