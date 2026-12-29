import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { duration } from '@/theme';

import { BrandSplash, chooseSplash, SPLASH_LENGTH } from '../BrandSplash';
import { playSound } from '../sound';

jest.mock('../sound', () => ({ playSound: jest.fn() }));

/** Advance fake timers in small steps, so timers set by effects along the way also run. */
async function advance(ms: number, step = 10) {
  for (let t = 0; t < ms; t += step) {
    await act(async () => {
      jest.advanceTimersByTime(Math.min(step, ms - t));
    });
  }
}

describe('which logo animation plays', () => {
  const base = { status: 'ready' as const, onboarded: true, revealSeen: false, reduceSystem: false, reduceInApp: false };

  it('waits on the empty first frame while the stored settings load', () => {
    expect(chooseSplash({ ...base, status: 'loading' })).toBeNull();
  });

  it('plays the full reveal the first time, the short version after that', () => {
    expect(chooseSplash({ ...base, onboarded: false })).toBe('reveal');
    expect(chooseSplash(base)).toBe('short');
    expect(chooseSplash({ ...base, status: 'error', onboarded: false })).toBe('short');
  });

  it('plays the reveal once: after it is seen, a reload before onboarding ends gets the short version', () => {
    expect(chooseSplash({ ...base, onboarded: false, revealSeen: true })).toBe('short');
  });

  it('only fades the logo in with reduce motion, from the system or the in-app setting', () => {
    expect(chooseSplash({ ...base, onboarded: false, reduceSystem: true })).toBe('reduced');
    expect(chooseSplash({ ...base, reduceInApp: true })).toBe('reduced');
  });

  it('keeps the brand timings: the short version within half a second', () => {
    expect(SPLASH_LENGTH.short).toBeLessThanOrEqual(500);
    expect(SPLASH_LENGTH.reduced).toBe(SPLASH_LENGTH.short);
    expect(SPLASH_LENGTH.reveal).toBe(1450);
  });
});

describe('BrandSplash', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    (playSound as jest.Mock).mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it('leaves once the animation is over and the app is ready', async () => {
    const onDone = jest.fn();
    await render(<BrandSplash variant="short" appReady sound onDone={onDone} />);
    await advance(SPLASH_LENGTH.short - 10);
    expect(onDone).not.toHaveBeenCalled();
    await advance(10 + duration.fast);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('holds the finished logo until the app is ready underneath', async () => {
    const onDone = jest.fn();
    const view = await render(<BrandSplash variant="short" appReady={false} sound onDone={onDone} />);
    await advance(3000);
    expect(onDone).not.toHaveBeenCalled();
    await view.rerender(<BrandSplash variant="short" appReady sound onDone={onDone} />);
    await advance(duration.fast);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('does not start before the version is known', async () => {
    const onDone = jest.fn();
    await render(<BrandSplash variant={null} appReady sound onDone={onDone} />);
    await advance(3000);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('skips to the end on a tap', async () => {
    const onDone = jest.fn();
    await render(<BrandSplash variant="reveal" appReady sound onDone={onDone} />);
    await advance(200);
    await fireEvent.press(screen.getByLabelText('MIND RESET'));
    await advance(duration.normal);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('plays the sound logo with the reveal only, and only with sounds on', async () => {
    const view = await render(<BrandSplash variant="reveal" appReady sound onDone={() => {}} />);
    await advance(SPLASH_LENGTH.reveal);
    expect(playSound).toHaveBeenCalledWith('logo');
    expect(playSound).toHaveBeenCalledTimes(1);
    await view.unmount();

    (playSound as jest.Mock).mockClear();
    const muted = await render(<BrandSplash variant="reveal" appReady sound={false} onDone={() => {}} />);
    await advance(SPLASH_LENGTH.reveal);
    await muted.unmount();
    await render(<BrandSplash variant="short" appReady sound onDone={() => {}} />);
    await advance(SPLASH_LENGTH.short);
    expect(playSound).not.toHaveBeenCalled();
  });
});
