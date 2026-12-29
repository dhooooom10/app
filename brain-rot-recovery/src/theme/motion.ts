import { Easing } from 'react-native-reanimated';

/**
 * Motion language for MIND RESET. One source for every duration, curve and spring.
 *
 * - Ease-out curves only for things entering or responding; no bounce, no elastic.
 * - Springs are near critically damped: they settle, they do not wobble.
 * - Everything here collapses to 0 / a cross-fade when motion is reduced
 *   (device setting or the in-app switch; see useTheme().reduceMotion).
 * - Nothing may flash more than once per second (see flashSafety.ts).
 */
export const duration = {
  /** Press feedback, toggles, small colour changes. */
  fast: 150,
  /** Most transitions: cards, sheets, tab content. */
  normal: 250,
  /** Things arriving on screen (results, rewards, first paint of a screen). */
  appear: 450,
  /** Larger reveals, staged results. */
  appearSlow: 600,
  /** Wellness: everything moves slower. */
  calm: 900,
  /** Breathing circle: 4 s in, 6 s out. */
  breatheIn: 4000,
  breatheOut: 6000,
} as const;

/** Delay between items in a staged reveal. */
export const stagger = 70;

/** Control points of the named curves (CSS cubic-bezier), for code that evaluates a curve itself (the logo animation). */
export const bezier = {
  out: [0.25, 1, 0.5, 1],
  outExpo: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
  exit: [0.5, 0, 0.75, 0],
} as const;

/** Named cubic-bezier curves (CSS-equivalent values in comments). */
export const curves = {
  /** ease-out-quart: default for anything that enters or responds. */
  out: Easing.bezier(...bezier.out),
  /** ease-out-expo: decisive arrivals (result numbers, badge unlock). */
  outExpo: Easing.bezier(...bezier.outExpo),
  /** ease-in-out for things that move from A to B while visible. */
  inOut: Easing.bezier(...bezier.inOut),
  /** ease-in-quart, only for things leaving. */
  exit: Easing.bezier(...bezier.exit),
  /** Slow sine for breathing and ambient pulses. */
  breathe: Easing.inOut(Easing.sin),
} as const;

/** Spring presets (Reanimated withSpring config). Damping ratios ≥ 0.9: no visible overshoot. */
export const springs = {
  /** Button press-in / release. */
  press: { damping: 26, stiffness: 420, mass: 0.6 },
  /** Cards and tiles settling into place, card flips. */
  settle: { damping: 24, stiffness: 200, mass: 0.9 },
  /** Larger, slower moves (sheets, hero). */
  gentle: { damping: 30, stiffness: 140, mass: 1 },
} as const;

/** How much a pressed control shrinks. Small: it should feel physical, not cartoonish. */
export const pressScale = 0.97;
