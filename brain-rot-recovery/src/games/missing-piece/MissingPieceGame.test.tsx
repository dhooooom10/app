import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeItems, paramsFor, sameBlock } from './engine';
import { MissingPieceGame } from './MissingPieceGame';

const base = { timeScale: 1, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('MissingPieceGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays to the end and reports correct / total once', async () => {
    const onFinish = jest.fn();
    await renderUI(<MissingPieceGame {...base} level={7} seed={314} short={false} onFinish={onFinish} />);
    const items = makeItems(paramsFor(7, false), 314);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const right = it.options.findIndex((o) => sameBlock(o, it.answer));
      expect(screen.getByTestId('grid-open')).toBeTruthy();
      await fireEvent.press(screen.getByTestId(`option-${i < 5 ? right : (right + 2) % 4}`));
      expect(screen.getByTestId('grid-revealed')).toBeTruthy();
      await tick(1000);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ correct: 5, total: 8 });
    expect(onFinish.mock.calls[0][0].reactionTimesMs).toHaveLength(5);
  });

  it('renders in Arabic with spoken piece descriptions', async () => {
    setupApp({ lang: 'ar' });
    await renderUI(<MissingPieceGame {...base} level={1} seed={8} short onFinish={jest.fn()} />);
    expect(screen.getByText('أي قطعة تكمل الشبكة؟')).toBeTruthy();
    expect(screen.getByLabelText(/^القطعة 1: /)).toBeTruthy();
    expect(screen.getByLabelText('شبكة 4 في 4 تنقصها قطعة')).toBeTruthy();
  });
});
