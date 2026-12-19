import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

interface Timer {
  fn: () => void;
  remaining: number;
  startedAt: number;
  handle: ReturnType<typeof setTimeout> | null;
}

export interface GameClock {
  /** Like setTimeout, but frozen while paused. Returns a cancel function. */
  after: (ms: number, fn: () => void) => () => void;
  /** Cancels every pending timer. */
  clear: () => void;
  /** Active (unpaused) milliseconds since the game mounted. */
  elapsed: () => number;
}

/**
 * Pausable timers for games. Every timeout created through `after()` stops when
 * `paused` becomes true and resumes with its remaining time, so pausing never
 * costs the player a trial and paused time is never counted. All timers are
 * cleared on unmount (no work left running in the background).
 */
export function useGameClock(paused: boolean): GameClock {
  const state = useRef({
    timers: new Map<number, Timer>(),
    nextId: 1,
    activeMs: 0,
    since: paused ? null : (now() as number | null),
    paused,
  });

  const arm = (id: number, t: Timer) => {
    t.startedAt = now();
    t.handle = setTimeout(() => {
      state.current.timers.delete(id);
      t.fn();
    }, Math.max(0, t.remaining));
  };

  useEffect(() => {
    const s = state.current;
    if (paused === s.paused) return;
    s.paused = paused;
    const tNow = now();
    if (paused) {
      if (s.since !== null) s.activeMs += tNow - s.since;
      s.since = null;
      for (const t of s.timers.values()) {
        if (t.handle) clearTimeout(t.handle);
        t.handle = null;
        t.remaining -= tNow - t.startedAt;
      }
    } else {
      s.since = tNow;
      for (const [id, t] of s.timers) arm(id, t);
    }
  }, [paused]);

  useEffect(() => {
    const s = state.current;
    return () => {
      for (const t of s.timers.values()) if (t.handle) clearTimeout(t.handle);
      s.timers.clear();
    };
  }, []);

  const after = useCallback((ms: number, fn: () => void) => {
    const s = state.current;
    const id = s.nextId++;
    const t: Timer = { fn, remaining: ms, startedAt: now(), handle: null };
    s.timers.set(id, t);
    if (!s.paused) arm(id, t);
    return () => {
      const cur = s.timers.get(id);
      if (cur?.handle) clearTimeout(cur.handle);
      s.timers.delete(id);
    };
  }, []);

  const clear = useCallback(() => {
    const s = state.current;
    for (const t of s.timers.values()) if (t.handle) clearTimeout(t.handle);
    s.timers.clear();
  }, []);

  const elapsed = useCallback(() => {
    const s = state.current;
    return s.activeMs + (s.since !== null ? now() - s.since : 0);
  }, []);

  // Stable identity, so it is safe to list in effect dependencies.
  return useMemo(() => ({ after, clear, elapsed }), [after, clear, elapsed]);
}

/** Calls `onFinish` once, even if a game accidentally reports twice. */
export function useOnce<T extends unknown[]>(fn: (...args: T) => void) {
  const done = useRef(false);
  const ref = useRef(fn);
  // Keep the latest callback without re-creating the stable wrapper. Layout effects
  // run before any timer or press can fire, so the wrapper never calls a stale fn.
  useLayoutEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: T) => {
    if (done.current) return;
    done.current = true;
    ref.current(...args);
  }, []);
}
