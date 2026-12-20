import { useMemo } from 'react';
import { useColorScheme, type TextStyle } from 'react-native';
import { create } from 'zustand';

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

export function useTheme(): Theme {
  const pref = useApp((s) => s.settings.theme);
  const textScale = useApp((s) => s.settings.textScale);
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
      c: palettes[scheme],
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
  }, [scheme, textScale, reduceMotion, arabic]);
}
