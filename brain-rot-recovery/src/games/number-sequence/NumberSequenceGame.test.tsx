import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeItems, paramsFor } from './engine';
import { NumberSequenceGame } from './NumberSequenceGame';

const base = { timeScale: 1, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('NumberSequenceGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays every item and reports an honest outcome once', async () => {
    const onFinish = jest.fn();
    const onProgress = jest.fn();
    await renderUI(<NumberSequenceGame {...base} level={4} seed={77} short={false} onFinish={onFinish} onProgress={onProgress} />);
    const items = makeItems(paramsFor(4, false), 77);
    expect(screen.getByTestId('sequence-gap')).toHaveTextContent('?');
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const right = it.options.indexOf(it.answer);
      const choice = i < 6 ? right : (right + 1) % 4; // 6 right, 2 wrong
      await fireEvent.press(screen.getByTestId(`option-${choice}`));
      // the gap reveals the right answer
      expect(screen.getByTestId('sequence-gap')).toHaveTextContent(String(it.answer));
      // a second tap during the reveal is ignored
      await fireEvent.press(screen.getByTestId(`option-${right}`));
      await tick(1000);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 6, total: 8 });
    expect(outcome.reactionTimesMs).toHaveLength(6);
    expect(onProgress).toHaveBeenCalledWith(0, 8);
    expect(onProgress).toHaveBeenLastCalledWith(8, 8);
  });

  it('short variant has 6 items', async () => {
    const onFinish = jest.fn();
    await renderUI(<NumberSequenceGame {...base} level={3} seed={5} short onFinish={onFinish} />);
    const items = makeItems(paramsFor(3, true), 5);
    for (const it of items) {
      await fireEvent.press(screen.getByTestId(`option-${it.options.indexOf(it.answer)}`));
      await tick(800);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: 6, total: 6 });
  });

  it('does not advance while paused', async () => {
    const onFinish = jest.fn();
    const view = await renderUI(<NumberSequenceGame {...base} level={1} seed={9} short onFinish={onFinish} />);
    const items = makeItems(paramsFor(1, true), 9);
    await fireEvent.press(screen.getByTestId(`option-${items[0].options.indexOf(items[0].answer)}`));
    await view.rerender(<NumberSequenceGame {...base} paused level={1} seed={9} short onFinish={onFinish} />);
    await tick(3000);
    expect(screen.getByTestId('sequence-gap')).toHaveTextContent(String(items[0].answer));
    await view.rerender(<NumberSequenceGame {...base} level={1} seed={9} short onFinish={onFinish} />);
    await tick(1000);
    expect(screen.getByTestId('sequence-gap')).toHaveTextContent('?');
  });

  it('renders in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await renderUI(<NumberSequenceGame {...base} level={2} seed={3} short={false} onFinish={jest.fn()} />);
    expect(screen.getByText('ما الرقم الذي مكان علامة «؟»')).toBeTruthy();
  });
});
