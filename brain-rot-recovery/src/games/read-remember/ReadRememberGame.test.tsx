import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import type { GameProps } from '../types';
import { ReadRememberGame } from './ReadRememberGame';
import { makeStory, paramsFor } from './engine';
import { readRemember } from './index';

const base = (over: Partial<GameProps> = {}): GameProps => ({
  level: 9,
  seed: 4242,
  timeScale: 1,
  short: false,
  paused: false,
  reduceMotion: true,
  area: { width: 360, height: 620 },
  onFinish: jest.fn(),
  onProgress: jest.fn(),
  ...over,
});

describe('ReadRememberGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('shows the story with no timer, hides it for the quiz and scores the answers', async () => {
    const props = base();
    const story = makeStory(paramsFor(9, false, 1), 4242, 'en');
    await render(<ReadRememberGame {...props} />);
    expect(screen.getByTestId('rr-story')).toHaveTextContent(story.sentences.join(' '));
    // Reading time is unlimited.
    await tick(120_000, 10_000);
    expect(screen.getByTestId('rr-story')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('rr-ready'));
    expect(screen.queryByTestId('rr-story')).toBeNull();

    for (let i = 0; i < story.questions.length; i++) {
      const q = story.questions[i];
      expect(screen.getByTestId('rr-question')).toHaveTextContent(q.prompt);
      const pick = i === 0 ? (q.answer + 1) % 4 : q.answer; // first one wrong
      await fireEvent.press(screen.getByTestId(`rr-opt-${pick}`));
      await fireEvent.press(screen.getByTestId(`rr-opt-${q.answer}`)); // ignored: only the first answer counts
      await fireEvent.press(screen.getByTestId('rr-next'));
    }
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    const outcome = (props.onFinish as jest.Mock).mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: story.questions.length - 1, total: story.questions.length });
    expect(outcome.details.sentences).toBe(9);
    expect(outcome.details.readingMs).toBeGreaterThanOrEqual(120_000);
    expect(props.onProgress).toHaveBeenLastCalledWith(story.questions.length, story.questions.length);
  });

  it('tells the story in Arabic', async () => {
    setupApp({ lang: 'ar' });
    const story = makeStory(paramsFor(3, false, 1), 99, 'ar');
    await render(<ReadRememberGame {...base({ level: 3, seed: 99 })} />);
    expect(screen.getByText('انتهيت من القراءة')).toBeTruthy();
    expect(screen.getByTestId('rr-story')).toHaveTextContent(story.sentences.join(' '));
    await fireEvent.press(screen.getByTestId('rr-ready'));
    expect(screen.getByTestId('rr-question')).toHaveTextContent(story.questions[0].prompt);
  });

  it('module metadata and example render in both languages', async () => {
    expect(readRemember.strings.en.rule.length).toBeGreaterThan(10);
    expect(readRemember.strings.ar.rule.length).toBeGreaterThan(10);
    const Example = readRemember.Example!;
    for (const lang of ['en', 'ar'] as const) {
      setupApp({ lang });
      const view = await render(<Example />);
      expect(view.toJSON()).toBeTruthy();
      await view.unmount();
    }
  });
});
