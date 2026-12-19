import { fireEvent, screen } from '@testing-library/react-native';

import { renderUI, setupApp, tick } from '@/test-utils/render';

import { makeRounds, paramsFor, studyDuration } from './engine';
import { strings } from './strings';
import { WordRecallGame } from './WordRecallGame';

const base = { timeScale: 1, paused: false, reduceMotion: true, area: { width: 360, height: 620 } };

describe('WordRecallGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());

  it('shows each word, then scores the recognition grid', async () => {
    setupApp({ lang: 'en' });
    const onFinish = jest.fn();
    const level = 4;
    const seed = 8;
    await renderUI(<WordRecallGame {...base} short={false} level={level} seed={seed} onFinish={onFinish} />);
    const p = paramsFor(level, false, 1);
    const rounds = makeRounds(p, seed);

    for (let r = 0; r < rounds.length; r++) {
      const first = rounds[r].studied[0];
      await tick(100);
      expect(screen.getByTestId('wr-study')).toHaveTextContent(strings.en.words[first.cat][first.idx]);
      await tick(studyDuration(p));
      const seen = rounds[r].grid.map((c, i) => (c.seen ? i : -1)).filter((i) => i >= 0);
      const unseen = rounds[r].grid.map((c, i) => (!c.seen ? i : -1)).filter((i) => i >= 0);
      // round 0: all hits; round 1: miss one and pick one lure
      const picks = r === 0 ? seen : [...seen.slice(1), unseen[0]];
      for (const i of picks) await fireEvent.press(screen.getByTestId(`wr-word-${i}`));
      await fireEvent.press(screen.getByTestId('wr-done'));
      await tick(2000);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const out = onFinish.mock.calls[0][0];
    const w = p.words;
    expect(out).toMatchObject({ correct: w + w - 1, total: 2 * w, details: { falseAlarms: 1 } });
    expect(out.accuracy).toBeCloseTo((1 + (w - 2) / w) / 2);
  });

  it('shows Arabic words in Arabic', async () => {
    setupApp({ lang: 'ar' });
    const p = paramsFor(1, true, 1);
    const [round] = makeRounds(p, 3);
    await renderUI(<WordRecallGame {...base} short level={1} seed={3} onFinish={jest.fn()} />);
    await tick(100);
    const first = round.studied[0];
    expect(screen.getByTestId('wr-study')).toHaveTextContent(strings.ar.words[first.cat][first.idx]);
  });
});
