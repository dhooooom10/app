import { focusElapsed, focusRemaining, formatClock, isFocusComplete, pauseFocus, resumeFocus, startFocus } from '../focusTimer';

describe('focus timer', () => {
  const MIN = 60_000;

  it('counts wall-clock time and completes', () => {
    const s = startFocus(25 * MIN, 1_000);
    expect(focusRemaining(s, 1_000)).toBe(25 * MIN);
    expect(focusElapsed(s, 1_000 + 10 * MIN)).toBe(10 * MIN);
    expect(isFocusComplete(s, 1_000 + 25 * MIN)).toBe(true);
    // Never reports more than planned, even if the app was closed for hours.
    expect(focusElapsed(s, 1_000 + 300 * MIN)).toBe(25 * MIN);
  });

  it('excludes paused time', () => {
    let s = startFocus(10 * MIN, 0);
    s = pauseFocus(s, 2 * MIN);
    expect(focusElapsed(s, 50 * MIN)).toBe(2 * MIN); // frozen while paused
    s = resumeFocus(s, 7 * MIN);
    expect(s.pausedMs).toBe(5 * MIN);
    expect(focusElapsed(s, 8 * MIN)).toBe(3 * MIN);
    expect(isFocusComplete(s, 15 * MIN)).toBe(true);
    expect(isFocusComplete(s, 14 * MIN)).toBe(false);
  });

  it('pause/resume are idempotent', () => {
    const s = startFocus(MIN, 0);
    expect(resumeFocus(s, 10)).toBe(s);
    const p = pauseFocus(s, 10);
    expect(pauseFocus(p, 20)).toBe(p);
  });

  it('formats mm:ss', () => {
    expect(formatClock(25 * MIN)).toBe('25:00');
    expect(formatClock(61_000)).toBe('01:01');
    expect(formatClock(500)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
  });
});
