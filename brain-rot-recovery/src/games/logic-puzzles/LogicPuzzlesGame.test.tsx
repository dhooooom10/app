import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeItems, paramsFor } from './engine';
import { LogicPuzzlesGame, questionText } from './LogicPuzzlesGame';
import { strings } from './strings';

const base = { timeScale: 1, paused: false, reduceMotion: false, area: { width: 360, height: 620 } };

describe('LogicPuzzlesGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays every puzzle and reports correct / total once (no reaction times)', async () => {
    const onFinish = jest.fn();
    await renderUI(<LogicPuzzlesGame {...base} level={8} seed={99} short={false} onFinish={onFinish} />);
    const items = makeItems(paramsFor(8, false), 99);
    for (let i = 0; i < items.length; i++) {
      const pz = items[i];
      expect(screen.getByTestId('logic-question')).toHaveTextContent(questionText(strings.en, pz));
      const right = pz.options.indexOf(pz.answer);
      await fireEvent.press(screen.getByTestId(`option-${i === 0 ? (right + 1) % pz.options.length : right}`));
      await tick(1000);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: 5, total: 6 });
    expect(outcome.reactionTimesMs).toBeUndefined();
  });

  it('renders Arabic clues and options', async () => {
    setupApp({ lang: 'ar' });
    await renderUI(<LogicPuzzlesGame {...base} level={9} seed={4} short onFinish={jest.fn()} />);
    const pz = makeItems(paramsFor(9, true), 4)[0];
    expect(screen.getByText('المعطيات')).toBeTruthy();
    expect(screen.getByTestId('logic-question')).toHaveTextContent(questionText(strings.ar, pz));
    if (pz.question.kind === 'compare') expect(screen.getByText('لا يمكن الجزم')).toBeTruthy();
  });
});
