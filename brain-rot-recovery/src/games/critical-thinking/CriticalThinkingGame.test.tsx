import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { CriticalThinkingGame } from './CriticalThinkingGame';
import { makeItems, paramsFor } from './engine';
import { criticalThinking } from './index';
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

/** Round 14 (P3): at 2x the example cut "Shop A" to "Sho…" in its fixed 240 px table. */
describe('Critical Thinking example at large text', () => {
  const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
  it('widens with the text, up to 1.3x', async () => {
    const Example = criticalThinking.Example as () => React.JSX.Element;
    for (const [fontScale, width] of [
      [1, 240],
      [1.2, 288],
      [2, 312],
    ] as const) {
      const before = Dimensions.get('window');
      Dimensions.set({ window: { ...before, fontScale }, screen: { ...before, fontScale } });
      setupApp({ lang: 'en' });
      const view = await render(<Example />);
      expect(StyleSheet.flatten(screen.getByTestId('ct-example').props.style).width).toBe(width);
      await view.unmount();
      Dimensions.set({ window: before, screen: before });
    }
  });
});

/** Round 15 (P3-2): at 2x "Shop / A" wrapped in the answer and «فصل ب» was cut; table names and columns stay whole. */
describe('Critical Thinking labels', () => {
  it('joins the words of every row name and column label with a no-break space', () => {
    for (const lang of ['en', 'ar'] as const)
      for (const ctx of Object.values(strings[lang].contexts)) for (const label of [...ctx.names, ...ctx.cols]) expect(label).not.toContain(' ');
  });
});
