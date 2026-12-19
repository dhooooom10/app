/**
 * Focus-session timer model. Pure and based on wall-clock time, so a session
 * keeps counting while the phone is face down or the app is in the background,
 * and survives the app being closed (the active session is persisted).
 */
export interface ActiveFocus {
  startedAt: number;
  plannedMs: number;
  /** Total time spent paused. */
  pausedMs: number;
  /** When the current pause began, or null while running. */
  pausedAt: number | null;
}

export const FOCUS_DURATIONS_MIN = [10, 15, 25, 45] as const;

export function startFocus(plannedMs: number, now: number): ActiveFocus {
  return { startedAt: now, plannedMs, pausedMs: 0, pausedAt: null };
}

export function focusElapsed(s: ActiveFocus, now: number): number {
  const end = s.pausedAt ?? now;
  return Math.max(0, Math.min(s.plannedMs, end - s.startedAt - s.pausedMs));
}

export function focusRemaining(s: ActiveFocus, now: number): number {
  return Math.max(0, s.plannedMs - focusElapsed(s, now));
}

export function isFocusComplete(s: ActiveFocus, now: number): boolean {
  return focusRemaining(s, now) <= 0;
}

export function pauseFocus(s: ActiveFocus, now: number): ActiveFocus {
  return s.pausedAt !== null ? s : { ...s, pausedAt: now };
}

export function resumeFocus(s: ActiveFocus, now: number): ActiveFocus {
  if (s.pausedAt === null) return s;
  return { ...s, pausedMs: s.pausedMs + Math.max(0, now - s.pausedAt), pausedAt: null };
}

/** mm:ss with Western digits. */
export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
