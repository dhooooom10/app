import type { Skill } from '@/core/types';

import { darkScheme, lightScheme, ramps } from './palette.generated';

/**
 * MIND RESET design tokens, Direction B "Geometric Calm".
 *
 * Matte deep-navy surfaces, flat saturated category blocks with ink on top, no glow.
 * Colours are designed in OKLCH in scripts/palette.mjs and generated as HEX into
 * palette.generated.ts (with the contrast table in docs/design/CONTRAST.md).
 * Dark is the primary scheme; light is a full, equal-quality version.
 */
export { ramps };

export type ColorScheme = 'light' | 'dark';

export type BadgeTier = 'bronze' | 'silver' | 'gold';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  /** Non-text marks at 3:1 or more: pending plan segments, unselected radio outlines. */
  track: string;
  trackStrong: string;
  text: string;
  textMuted: string;
  textInverse: string;
  /** Main action colour (Neural Teal). No category uses it, so a category tile never looks like a button. */
  primary: string;
  primarySoft: string;
  onPrimary: string;
  /** Energy Amber: reserved for rewards (XP, streak, badges, personal bests). */
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  /** Destructive actions only (delete data). Never used for a game mistake. */
  danger: string;
  dangerSoft: string;
  /** A mistake in a game: calm dusty rose, always paired with an icon or text. */
  miss: string;
  missSoft: string;
  warning: string;
  overlay: string;
  /** Digital Wellness has its own cooler, slower identity. */
  wellness: string;
  wellnessSoft: string;
  wellnessBg: string;
  /** Text and icons on a filled wellness button. */
  onWellness: string;
  /** Category foreground on surfaces (labels, icons, progress). */
  skill: Record<Skill, string>;
  /** Category tint behind small badges and chips. */
  skillSoft: Record<Skill, string>;
  /** Flat saturated category fill (tiles, daily challenge, game header). */
  skillBlock: Record<Skill, string>;
  /** Ink that sits on any skillBlock. */
  onSkillBlock: string;
  /** A filled button in a category screen. Dark: the bright block with ink; light: the deep tone with light text, like every light button. */
  skillAction: Record<Skill, string>;
  onSkillAction: string;
  /** Achievement tiers (badges only); gold is the reward amber. */
  tier: Record<BadgeTier, string>;
  tierSoft: Record<BadgeTier, string>;
  /** Game stimulus colours: real, nameable hues (Stroop needs "red" to look red). */
  game: {
    red: string;
    blue: string;
    green: string;
    orange: string;
    purple: string;
    teal: string;
    pink: string;
    gray: string;
  };
  /** Pattern Recognition figures: five colours that stay apart under the common colour-vision deficiencies (tested). */
  figure: Record<'blue' | 'orange' | 'purple' | 'teal' | 'red', string>;
}

export const palettes: Record<ColorScheme, Palette> = {
  dark: { ...darkScheme, overlay: 'rgba(8, 12, 20, 0.72)' },
  light: { ...lightScheme, overlay: 'rgba(14, 22, 36, 0.45)' },
};

/** The strokes of the MIND RESET mark: four that stay, and Logic, which only appears in the opening logo animation. */
export type MarkStroke = 'focus' | 'memory' | 'speed' | 'deep' | 'logic';

/**
 * Colours of the mark, from the palette: the Focus stroke is the brand's Neural Teal (primary), the others take their
 * skill colour. The app icon, splash and every drawing of the logo use these, so the mark follows the palette.
 */
export function markColors(c: Palette): Record<MarkStroke, string> {
  return { focus: c.primary, memory: c.skill.memory, speed: c.skill.speed, deep: c.skill.deep, logic: c.skill.logic };
}

/** Colours that are the same in both schemes: white marks on game stimulus colours, and the ink of drop shadows. */
export const fixedColors = { white: '#FFFFFF', shadow: '#000000' } as const;

/** 4-pt spacing scale. Vary it for rhythm; not everything gets `lg`. */
export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

/** Radii: soft geometry. Blocks are generous, controls a step smaller. */
export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 } as const;

/**
 * Widest a page or game column grows. Phones never reach it; on tablets and foldables (where
 * Android 16 ignores the portrait lock) content stays a readable column instead of stretching.
 */
export const CONTENT_MAX_WIDTH = 720;


/**
 * Elevation. Direction B is flat: surfaces separate by tone and hairlines, not shadows.
 * `raised` is only for floating things (sheets, the flipped card in light mode).
 */
export const elevation = {
  none: {},
  raised: { shadowColor: '#0E1624', shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
} as const;

/** IBM Plex Sans Arabic: one family for Arabic and Latin; digits are tabular by default. */
export const fontFamily = {
  regular: 'Plex-Regular',
  medium: 'Plex-Medium',
  semibold: 'Plex-SemiBold',
  bold: 'Plex-Bold',
} as const;

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'axis' | 'number' | 'numberXL';

/**
 * Fixed type scale (≈1.25 steps). Arabic needs tall lines: 1.5–1.6× for text,
 * tighter for numbers. Never letter-spacing or uppercase on Arabic.
 */
export const typeScale: Record<TextVariant, { size: number; line: number; family: keyof typeof fontFamily; tabular?: boolean }> = {
  display: { size: 34, line: 48, family: 'bold' },
  title: { size: 26, line: 38, family: 'bold' },
  heading: { size: 20, line: 30, family: 'semibold' },
  body: { size: 16, line: 26, family: 'regular' },
  bodyStrong: { size: 16, line: 26, family: 'semibold' },
  label: { size: 15, line: 22, family: 'medium' },
  caption: { size: 13, line: 20, family: 'regular' },
  /** Chart axis labels: mostly digits, so they keep the Latin caption size in both languages. */
  axis: { size: 13, line: 20, family: 'regular', tabular: true },
  number: { size: 28, line: 36, family: 'bold', tabular: true },
  numberXL: { size: 48, line: 58, family: 'bold', tabular: true },
};

/** Arabic script reads small at the Latin caption size: captions and chart labels (weekday names) are one step larger. */
export const arabicType: Partial<Record<TextVariant, { size: number; line: number }>> = {
  caption: { size: 14, line: 22 },
  axis: { size: 14, line: 22 },
};

/** @deprecated Use `duration` from theme/motion. Kept for existing call sites. */
export const motion = { fast: 150, base: 250, slow: 320 } as const;

/** Minimum touch target (dp). */
export const HIT = 48;
