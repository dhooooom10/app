import { fireEvent, render, screen } from '@testing-library/react-native';

import { setupApp, tick } from '@/test-utils/render';

import type { GameProps } from '../types';
import { SustainedAttentionGame } from './SustainedAttentionGame';
import { makeStream, paramsFor } from './engine';
import { sustainedAttention } from './index';

const base = (over: Partial<GameProps> = {}): GameProps => ({
  level: 1,
  seed: 77,
  timeScale: 1,
  short: true,
  paused: false,
  reduceMotion: true,
  area: { width: 360, height: 620 },
  onFinish: jest.fn(),
  ...over,
});

describe('SustainedAttentionGame (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('plays the whole stream; tapping exactly the targets scores 100%', async () => {
    const props = base();
    const p = paramsFor(1, true, 1);
    const stream = makeStream(p, 77);
    await render(<SustainedAttentionGame {...props} />);
    expect(screen.getByTestId('sa-rule')).toHaveTextContent('Tap when you see X');
    // The rule is shown once, as the prompt; the panel only says to get ready.
    expect(screen.getAllByText('Tap when you see X')).toHaveLength(1);
    expect(screen.getByTestId('sa-ready')).toHaveTextContent('Get ready…');
    await tick(p.leadMs);
    for (let i = 0; i < stream.length; i++) {
      expect(screen.getByTestId('sa-stimulus')).toHaveTextContent(stream[i].char);
      if (stream[i].go) await fireEvent(screen.getByTestId('sa-tap'), 'pressIn');
      await tick(p.soaMs, p.soaMs / 3);
    }
    expect(props.onFinish).toHaveBeenCalledTimes(1);
    const outcome = (props.onFinish as jest.Mock).mock.calls[0][0];
    expect(outcome).toMatchObject({ correct: stream.length, total: stream.length, accuracy: 1 });
    expect(outcome.details).toMatchObject({ falseAlarms: 0, misses: 0 });
    expect(outcome.reactionTimesMs).toBeUndefined();
  });

  it('counts false alarms and misses (one response per stimulus)', async () => {
    const props = base({ level: 8 }); // SART: tap all but 3
    const p = paramsFor(8, true, 1);
    const stream = makeStream(p, 77);
    await render(<SustainedAttentionGame {...props} />);
    expect(screen.getByTestId('sa-rule')).toHaveTextContent(/except 3/);
    await tick(p.leadMs);
    for (let i = 0; i < stream.length; i++) {
      // Tap on everything, twice: the second tap must not count again.
      await fireEvent(screen.getByTestId('sa-tap'), 'pressIn');
      await fireEvent(screen.getByTestId('sa-tap'), 'pressIn');
      await tick(p.soaMs, p.soaMs / 2);
    }
    const outcome = (props.onFinish as jest.Mock).mock.calls[0][0];
    const noGo = stream.filter((x) => !x.go).length;
    expect(outcome.details).toMatchObject({ falseAlarms: noGo, misses: 0, hits: stream.length - noGo });
    expect(outcome.accuracy).toBe(0.5);
  });

  it('freezes the stream while paused', async () => {
    const props = base();
    const p = paramsFor(1, true, 1);
    const stream = makeStream(p, 77);
    const view = await render(<SustainedAttentionGame {...props} />);
    await tick(p.leadMs + p.soaMs * 2);
    expect(screen.getByTestId('sa-stimulus')).toHaveTextContent(stream[2].char);
    await view.rerender(<SustainedAttentionGame {...props} paused />);
    await tick(p.soaMs * 5);
    expect(screen.getByTestId('sa-stimulus')).toHaveTextContent(stream[2].char);
    await view.rerender(<SustainedAttentionGame {...props} paused={false} />);
    await tick(p.soaMs);
    expect(screen.getByTestId('sa-stimulus')).toHaveTextContent(stream[3].char);
  });

  it('module metadata and example render in both languages', async () => {
    expect(sustainedAttention.strings.en.rule.length).toBeGreaterThan(10);
    expect(sustainedAttention.strings.ar.rule.length).toBeGreaterThan(10);
    const Example = sustainedAttention.Example!;
    for (const lang of ['en', 'ar'] as const) {
      setupApp({ lang });
      const view = await render(<Example />);
      expect(view.toJSON()).toBeTruthy();
      await view.unmount();
    }
  });
});
