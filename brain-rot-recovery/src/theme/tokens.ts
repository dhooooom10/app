import type { Skill } from '@/core/types';

export type ColorScheme = 'light' | 'dark';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  overlay: string;
  skill: Record<Skill, string>;
  skillSoft: Record<Skill, string>;
  /** Neutral shape/game colours that read well on `surface`. */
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
}

export const palettes: Record<ColorScheme, Palette> = {
  light: {
    bg: '#F6F5F1',
    surface: '#FFFFFF',
    surfaceAlt: '#EEEDE7',
    border: '#E0DED6',
    text: '#15181C',
    textMuted: '#59606A',
    textInverse: '#FFFFFF',
    primary: '#0E7C6B',
    primarySoft: '#DCEFEA',
    onPrimary: '#FFFFFF',
    accent: '#A86508',
    accentSoft: '#F8EBD5',
    success: '#16794A',
    successSoft: '#DDF1E6',
    danger: '#C3362E',
    dangerSoft: '#F9E1DF',
    warning: '#A86508',
    overlay: 'rgba(10,12,14,0.55)',
    skill: { focus: '#2F6FDB', memory: '#7B4FD6', logic: '#A35E00', speed: '#C9433B', deep: '#0E7C6B' },
    skillSoft: { focus: '#E2ECFB', memory: '#EDE6FA', logic: '#F7EBD9', speed: '#F9E3E1', deep: '#DCEFEA' },
    game: {
      red: '#D63A31',
      blue: '#2F6FDB',
      green: '#1E8E50',
      orange: '#E07800',
      purple: '#8A4FD6',
      teal: '#0E9C8A',
      pink: '#D63F8C',
      gray: '#6B717A',
    },
  },
  dark: {
    bg: '#0F1214',
    surface: '#181C1F',
    surfaceAlt: '#22272B',
    border: '#2E3438',
    text: '#ECEEEF',
    textMuted: '#A3AAB2',
    textInverse: '#0F1214',
    primary: '#3CC7AE',
    primarySoft: '#173A34',
    onPrimary: '#06201B',
    accent: '#F2B54B',
    accentSoft: '#3A2C12',
    success: '#4CCB8A',
    successSoft: '#163527',
    danger: '#F07D72',
    dangerSoft: '#3D1D1A',
    warning: '#F2B54B',
    overlay: 'rgba(0,0,0,0.65)',
    skill: { focus: '#6FA0F2', memory: '#A88AF0', logic: '#F0A93B', speed: '#F07D72', deep: '#3CC7AE' },
    skillSoft: { focus: '#1B2A44', memory: '#2A2144', logic: '#3A2C12', speed: '#3D1D1A', deep: '#173A34' },
    game: {
      red: '#F0625A',
      blue: '#5B8FF0',
      green: '#3DBB72',
      orange: '#F39A2B',
      purple: '#A67BF0',
      teal: '#2EC4AE',
      pink: '#F06AAE',
      gray: '#9AA1A9',
    },
  },
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

export const fontFamily = {
  regular: 'Plex-Regular',
  medium: 'Plex-Medium',
  semibold: 'Plex-SemiBold',
  bold: 'Plex-Bold',
} as const;

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'number';

export const typeScale: Record<TextVariant, { size: number; line: number; family: keyof typeof fontFamily }> = {
  display: { size: 32, line: 44, family: 'bold' },
  title: { size: 24, line: 34, family: 'bold' },
  heading: { size: 19, line: 28, family: 'semibold' },
  body: { size: 16, line: 25, family: 'regular' },
  bodyStrong: { size: 16, line: 25, family: 'semibold' },
  label: { size: 15, line: 22, family: 'medium' },
  caption: { size: 13, line: 19, family: 'regular' },
  number: { size: 28, line: 36, family: 'bold' },
};

export const motion = { fast: 150, base: 220, slow: 320 } as const;

/** Minimum touch target (dp). */
export const HIT = 48;
