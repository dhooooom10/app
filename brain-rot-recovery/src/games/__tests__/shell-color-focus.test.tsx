import { act, fireEvent, screen } from '@testing-library/react-native';
import { AppState, StyleSheet } from 'react-native';

import { GameShell } from '@/games/GameShell';
import { answerFor, makeTrials, paramsFor } from '@/games/color-focus/engine';
import { getRepo, useApp } from '@/state/store';
import { layoutPlayArea, renderUI, setupApp, tick } from '@/test-utils/render';
import { lightScheme } from '@/theme/palette.generated';

jest.mock('@/core/rng', () => ({ ...jest.requireActual('@/core/rng'), randomSeed: () => 1234 }));

describe('GameShell + Color Focus (UI)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setupApp({ lang: 'en' });
  });
  afterEach(() => jest.useRealTimers());

  it('shows a one-sentence rule, plays every trial and stores a scored result', async () => {
    const onComplete = jest.fn();
    await renderUI(<GameShell gameId="color-focus" level={3} context="free" onComplete={onComplete} onExit={jest.fn()} />);
    expect(screen.getByText('How to play')).toBeTruthy();
    expect(screen.getByText(/Tap the colour the word is printed in/)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('game-start'));
    // countdown 3-2-1
    await tick(3000);
    await layoutPlayArea();

    const trials = makeTrials(paramsFor(3, false, 1), 1234);
    for (let i = 0; i < trials.length; i++) {
      // answer the first 15 correctly, the rest wrongly
      const t = trials[i];
      const pick = i < 15 ? answerFor(t) : t.options.find((o) => o !== answerFor(t))!;
      await fireEvent.press(screen.getByTestId(`color-${pick}`));
      await tick(600);
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    const [summary] = onComplete.mock.calls[0];
    expect(summary.record).toMatchObject({ gameId: 'color-focus', correct: 15, total: 20, accuracy: 0.75 });
    expect(getRepo().listResults()).toHaveLength(1);
    expect(useApp.getState().results).toHaveLength(1);
  });

  it('draws rounds still to play on the progress-track colour, so the dashes stay visible', async () => {
    await renderUI(<GameShell gameId="color-focus" level={3} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('game-start'));
    await tick(3000);
    await layoutPlayArea();
    expect(StyleSheet.flatten(screen.getByTestId('round-seg-5', { includeHiddenElements: true }).props.style).backgroundColor).toBe(lightScheme.track);
  });

  it('pauses when the app goes to the background and stays paused until Resume', async () => {
    const listeners: ((s: string) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, fn) => {
      listeners.push(fn as (s: string) => void);
      return { remove: () => {} } as never;
    });
    await renderUI(<GameShell gameId="color-focus" level={1} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    await fireEvent.press(screen.getByTestId('game-start'));
    await tick(3000);
    await layoutPlayArea();
    await act(async () => listeners.forEach((l) => l('background')));
    expect(screen.getByTestId('pause-overlay')).toBeTruthy();
    // Coming back does not restart the clock by itself.
    await act(async () => listeners.forEach((l) => l('active')));
    expect(screen.getByTestId('pause-overlay')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('game-resume'));
    expect(screen.queryByTestId('pause-overlay')).toBeNull();
  });

  it('asks before leaving mid-game and does not save anything', async () => {
    const onExit = jest.fn();
    await renderUI(<GameShell gameId="color-focus" level={1} context="free" onComplete={jest.fn()} onExit={onExit} />);
    await fireEvent.press(screen.getByTestId('game-start'));
    await tick(3000);
    await layoutPlayArea();
    await fireEvent.press(screen.getByTestId('game-quit'));
    expect(screen.getByText('Leave this game?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('dialog-confirm'));
    expect(onExit).toHaveBeenCalled();
    expect(getRepo().listResults()).toHaveLength(0);
  });

  it('renders in Arabic', async () => {
    setupApp({ lang: 'ar' });
    await renderUI(<GameShell gameId="color-focus" level={1} context="free" onComplete={jest.fn()} onExit={jest.fn()} />);
    expect(screen.getAllByText('تركيز الألوان').length).toBeGreaterThan(0);
    expect(screen.getByText('طريقة اللعب')).toBeTruthy();
  });

  it('shows the full how-to the first time, then keeps it one tap away', async () => {
    jest.useRealTimers();
    const onComplete = jest.fn();
    const first = await renderUI(<GameShell gameId="color-focus" level={1} context="free" onComplete={onComplete} onExit={jest.fn()} />);
    expect(screen.getByText(/Tap the colour the word is printed in/)).toBeTruthy();
    expect(screen.queryByTestId('game-howto')).toBeNull();
    first.unmount();

    // A returning player sees the game's identity and Start; the rule is behind one tap.
    useApp.setState((st) => ({ results: [...st.results, { gameId: 'color-focus' } as (typeof st.results)[number]] }));
    await renderUI(<GameShell gameId="color-focus" level={1} context="free" onComplete={onComplete} onExit={jest.fn()} />);
    expect(screen.queryByText(/Tap the colour the word is printed in/)).toBeNull();
    await fireEvent.press(screen.getByTestId('game-howto'));
    expect(await screen.findByText(/Tap the colour the word is printed in/)).toBeTruthy();
    expect(screen.getByTestId('game-howto-hide')).toBeTruthy();
  });
});
