import { Text as RNText, StyleSheet, useWindowDimensions, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { MAX_FONT_SCALE, useTheme, type TextVariant } from '@/theme';
import { CONTENT_MAX_WIDTH, fontFamily, space, typeScale } from '@/theme/tokens';

import { joinLastWordsIfFits, sizeForColumn, type FontWeight } from './fit';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  muted?: boolean;
  align?: TextStyle['textAlign'];
  center?: boolean;
  /**
   * The width in px the text has. Headlines (display, title) are always fitted, to the screen's content column unless
   * this is given; any other variant is fitted when this is given (header titles, segmented options).
   */
  column?: number;
}

/** The weight a font family draws in, for a style that overrides the variant's family (a selected option). */
const WEIGHT_OF: Record<string, FontWeight> = Object.fromEntries(Object.entries(fontFamily).map(([w, f]) => [f, w as FontWeight]));

/** Variants used for headlines: fitted to their column, so a word is never split across lines. */
const HEADLINES = new Set<TextVariant>(['display', 'title']);

/** The screen's content column (Screen pads it by space.lg on each side): the default width of a headline. */
export function contentWidth(windowWidth: number): number {
  return Math.min(windowWidth, CONTENT_MAX_WIDTH) - 2 * space.lg;
}

/** All text goes through here: font, scaled size, theme colour and a safe font-scale cap. */
export function Text({ variant = 'body', color, muted, align, center, column, style, children, ...rest }: AppTextProps) {
  const theme = useTheme();
  const own: StyleProp<TextStyle> = [
    theme.type(variant),
    { color: color ?? (muted ? theme.c.textMuted : theme.c.text), textAlign: center ? 'center' : (align ?? 'auto') },
    style,
  ];
  if ((HEADLINES.has(variant) || column !== undefined) && typeof children === 'string') {
    return <Headline {...rest} variant={variant} text={children} column={column} textStyle={own} />;
  }
  return (
    <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...rest} style={own}>
      {children}
    </RNText>
  );
}

/**
 * A headline at the size it is drawn on screen (its size times the system text size): when its longest word is wider
 * than the column it shrinks until the word fits, and its last two words are joined only when the pair fits too, so a
 * title never ends on one word alone and never breaks inside one ("Classificatio / n", "Your minute / s.").
 */
function Headline({
  variant,
  text,
  column,
  textStyle,
  ...rest
}: TextProps & { variant: TextVariant; text: string; column?: number; textStyle: StyleProp<TextStyle> }) {
  const { width, fontScale } = useWindowDimensions();
  const flat = StyleSheet.flatten(textStyle) ?? {};
  const sys = rest.allowFontScaling === false ? 1 : Math.min(fontScale || 1, MAX_FONT_SCALE);
  const size = Number(flat.fontSize) * sys;
  const col = column ?? contentWidth(width);
  const weight = WEIGHT_OF[String(flat.fontFamily)] ?? typeScale[variant].family;
  const fitted = sizeForColumn(text, size, col, weight);
  const shrink =
    fitted < size ? { fontSize: fitted / sys, lineHeight: flat.lineHeight ? Math.round((Number(flat.lineHeight) * fitted) / size) : undefined } : null;
  return (
    <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} lineBreakStrategyIOS="push-out" textBreakStrategy="balanced" {...rest} style={[textStyle, shrink]}>
      {joinLastWordsIfFits(text, fitted, col, weight)}
    </RNText>
  );
}
