/**
 * Photosensitivity guard (WCAG 2.3.1, and the product rule for MIND RESET):
 * nothing on screen may flash more than 3 times per second. We keep a wide
 * margin: any repeating light/dark change must take at least one second per cycle,
 * and must never swing between near-black and near-white.
 */
export const MAX_FLASHES_PER_SECOND = 3;
/** Our own, stricter budget. */
export const SAFE_FLASHES_PER_SECOND = 1;
/** A repeating fade may dim an element to this opacity at the lowest. */
export const MIN_PULSE_OPACITY = 0.4;

/** One cycle = one dim + one brighten. */
export function flashesPerSecond(cycleMs: number): number {
  return 1000 / cycleMs;
}

export function isFlashSafe(cycleMs: number, minOpacity: number): boolean {
  return flashesPerSecond(cycleMs) <= SAFE_FLASHES_PER_SECOND && minOpacity >= MIN_PULSE_OPACITY;
}
