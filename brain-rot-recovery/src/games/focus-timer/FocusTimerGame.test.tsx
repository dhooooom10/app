import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { describeItem } from '../kit/items';
import { FocusTimerGame } from './FocusTimerGame';
import { makeStream, paramsFor } from './engine';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('FocusTimerGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('streams shapes for the session, then scores the typed count', async () => {
    const onFinish = jest.fn();
    const seed = 12;
    await renderUI(<FocusTimerGame {...base} short level={2} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(2, true, 1);
    const stream = makeStream(p, seed);

    expect(screen.getByTestId('ft-left')).toHaveTextContent('0:45');
    const first = stream.items[0];
    await tick(first.at + 100);
    expect(screen.getByTestId('ft-stage').props.accessibilityLabel).toBe(describeItem('en', first.item));
    await tick(p.durationMs - first.at - 100, 250);
    expect(screen.getByText('How many times did it appear?')).toBeTruthy();

    const answer = stream.actual - 1;
    for (const ch of String(answer)) await fireEvent.press(screen.getByTestId(`numpad-${ch}`));
    await fireEvent.press(screen.getByTestId('numpad-ok'));
    expect(screen.getByText(`It appeared ${stream.actual} times. You counted ${answer}.`)).toBeTruthy();
    await tick(2600);
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    expect(out).toMatchObject({ correct: 0, total: 1, details: { actual: stream.actual, answer } });
    expect(out.accuracy).toBeCloseTo(1 - 1 / stream.actual);
  });

  it('freezes while paused', async () => {
    const onFinish = jest.fn();
    const view = await renderUI(<FocusTimerGame {...base} short level={1} seed={3} onFinish={onFinish} />);
    await tick(2000);
    expect(screen.getByTestId('ft-left')).toHaveTextContent('0:43');
    await view.rerender(<FocusTimerGame {...base} paused short level={1} seed={3} onFinish={onFinish} />);
    await tick(10000, 500);
    expect(screen.getByTestId('ft-left')).toHaveTextContent('0:43');
    await view.rerender(<FocusTimerGame {...base} short level={1} seed={3} onFinish={onFinish} />);
    await tick(1000);
    expect(screen.getByTestId('ft-left')).toHaveTextContent('0:42');
  });
});
