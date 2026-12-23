import { createContext, useContext, useMemo } from 'react';
import { useColorScheme, useWindowDimensions, type TextStyle } from 'react-native';
import { create } from 'zustand';

import type { Skill } from '@/core/types';
import { useApp } from '@/state/store';

import { arabicType, fontFamily, motion, palettes, radius, space, typeScale, type ColorScheme, type Palette, type TextVariant } from './tokens';

export * from './tokens';
export * from './motion';
export * from './flashSafety';

/** OS-level accessibility preferences (kept up to date by the root layout). */
export const useSystemPrefs = create<{ reduceMotion: boolean }>(() => ({ reduceMotion: false }));

export interface Theme {
  scheme: ColorScheme;
  c: Palette;
  space: typeof space;
  radius: typeof radius;
  motion: typeof motion;
  textScale: number;
  reduceMotion: boolean;
  /** Text style for a variant, scaled by the user's text-size setting. */
  type: (variant: TextVariant) => TextStyle;
  /** Duration helper that returns 0 when motion is reduced. */
  dur: (ms: number) => number;
}

/**
 * The category of the game on screen. Inside a game the one accent is the category colour, so `primary` (and its
 * soft tint and ink) take the category's button pair there: no game draws in the colour of the app's main button.
 */
/** The system text size is honoured up to 2×, on top of the in-app size (WCAG 1.4.4: text resizes to 200%). */
export const MAX_FONT_SCALE = 2;

/**
 * In-app size × system size never passes this. Beyond 2× (in-app Extra large on top of system 2×, 2.6×) words broke
 * and titles were cut (round 15, P3-3); WCAG asks for 200%. At system 2× the in-app sizes therefore add nothing.
 */
export const MAX_TEXT_ZOOM = 2;

/** The in-app size applied: the chosen one, lowered so that with the system size it stays within MAX_TEXT_ZOOM. */
export function appliedTextScale(textScale: number, fontScale: number): number {
  return Math.min(textScale, MAX_TEXT_ZOOM / Math.min(fontScale || 1, MAX_FONT_SCALE));
}

/** How much larger text is drawn than the design size: in-app size × system size, at most MAX_TEXT_ZOOM. */
export function useTextZoom(): number {
  const textScale = useApp((s) => s.settings.textScale);
  const { fontScale } = useWindowDimensions();
  return appliedTextScale(textScale, fontScale) * Math.min(fontScale || 1, MAX_FONT_SCALE);
}

/**
 * From this text zoom, labels and titles that are cut to one line at normal sizes may take a second line. It covers
 * the app's own Large (1.15) and Extra large (1.3) settings with the phone at its default size.
 */
export const SECOND_LINE_AT = 1.15;

/** One line at normal text sizes, two from SECOND_LINE_AT. */
export function useLabelLines(): number {
  return useTextZoom() >= SECOND_LINE_AT - 1e-6 ? 2 : 1;
}

export const AccentSkillContext = createContext<Skill | null>(null);

const accented = new Map<string, Palette>();
function paletteFor(scheme: ColorScheme, skill: Skill | null): Palette {
  const base = palettes[scheme];
  if (!skill) return base;
  const key = `${scheme}:${skill}`;
  let p = accented.get(key);
  if (!p) {
    p = { ...base, primary: base.skillAction[skill], primarySoft: base.skillSoft[skill], onPrimary: base.onSkillAction };
    accented.set(key, p);
  }
  return p;
}

export function useTheme(): Theme {
  const skill = useContext(AccentSkillContext);
  const pref = useApp((s) => s.settings.theme);
  const { fontScale } = useWindowDimensions();
  const textScale = appliedTextScale(
    useApp((s) => s.settings.textScale),
    fontScale,
  );
  const arabic = useApp((s) => s.settings.language === 'ar');
  const appReduce = useApp((s) => s.settings.reduceMotion);
  const sysReduce = useSystemPrefs((s) => s.reduceMotion);
  const system = useColorScheme();
  const scheme: ColorScheme = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  const reduceMotion = appReduce || sysReduce;

  return useMemo(() => {
    const cache = new Map<TextVariant, TextStyle>();
    return {
      scheme,
      c: paletteFor(scheme, skill),
      space,
      radius,
      motion,
      textScale,
      reduceMotion,
      type: (variant) => {
        const hit = cache.get(variant);
        if (hit) return hit;
        const t = { ...typeScale[variant], ...(arabic ? arabicType[variant] : null) };
        const style: TextStyle = {
          fontFamily: fontFamily[t.family],
          fontSize: Math.round(t.size * textScale),
          lineHeight: Math.round(t.line * textScale),
          ...(t.tabular ? { fontVariant: ['tabular-nums'] as TextStyle['fontVariant'] } : null),
        };
        cache.set(variant, style);
        return style;
      },
      dur: (ms) => (reduceMotion ? 0 : ms),
    };
  }, [scheme, textScale, reduceMotion, arabic, skill]);
}
