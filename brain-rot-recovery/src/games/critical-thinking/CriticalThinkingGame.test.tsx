import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { CriticalThinkingGame } from './CriticalThinkingGame';
import { makeItems, paramsFor } from './engine';
import { strings } from './strings';
import { itemText } from './text';

const base = { timeScale: 1, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('CriticalThinkingGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays every item and reports correct / total once', async () => {
    const onFinish = jest.fn();
    await renderUI(<CriticalThinkingGame {...base} level={10} seed={12} short={false} onFinish={onFinish} />);
    const items = makeItems(paramsFor(10, false), 12);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      expect(screen.getByTestId('ct-question')).toHaveTextContent(itemText(strings.en, it));
      expect(screen.getByTestId('table-row-0')).toBeTruthy();
      await fireEvent.press(screen.getByTestId(`option-${i % 2 === 0 ? it.answer : (it.answer + 1) % it.options.length}`));
      await tick(1000);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: 3, total: 6 });
  });

  it('renders the table and statements in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await renderUI(<CriticalThinkingGame {...base} level={5} seed={1} short onFinish={jest.fn()} />);
    const it = makeItems(paramsFor(5, true), 1)[0];
    expect(screen.getByText('هل العبارة صحيحة أم خاطئة، أم لا يمكن الجزم من الجدول؟')).toBeTruthy();
    expect(screen.getByTestId('ct-question')).toHaveTextContent(itemText(strings.ar, it));
    expect(screen.getByText('لا يمكن الجزم')).toBeTruthy();
    expect(screen.getByText(strings.ar.contexts[it.context].names[0])).toBeTruthy();
  });
});
