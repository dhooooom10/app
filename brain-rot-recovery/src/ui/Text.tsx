import { Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { MAX_FONT_SCALE, useTextZoom, useTheme, type TextVariant } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  muted?: boolean;
  align?: TextStyle['textAlign'];
  center?: boolean;
}

/** Variants used for headlines: their last two words stay together, so a title never ends on a lone word. */
const HEADLINES = new Set<TextVariant>(['display', 'title']);

/** Longest pair of last words that is kept together: longer pairs could not fit on one line at large text sizes. */
const MAX_JOINED = 16;

/**
 * Above this text zoom (in-app size times system size) the last words are no longer joined: a joined pair wider than
 * the column would have to break inside a word ("wherev / er").
 */
export const JOIN_MAX_ZOOM = 1.2;

/**
 * Joins the last two words with a no-break space (U+00A0), so a headline never ends on one word alone. Only for three
 * words or more, so the line can still break somewhere, and only when the pair is short enough to fit on a line.
 */
export function keepLastWordsTogether(text: string): string {
  const words = text.trim().split(' ');
  if (words.length < 3) return text;
  const i = text.trimEnd().lastIndexOf(' ');
  const pair = text.slice(text.lastIndexOf(' ', i - 1) + 1).trim();
  return pair.length <= MAX_JOINED ? `${text.slice(0, i)}\u00A0${text.slice(i + 1)}` : text;
}

/** All text goes through here: font, scaled size, theme colour and a safe font-scale cap. */
export function Text({ variant = 'body', color, muted, align, center, style, children, ...rest }: AppTextProps) {
  const theme = useTheme();
  const headline = HEADLINES.has(variant);
  return (
    <RNText
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      lineBreakStrategyIOS={headline ? 'push-out' : undefined}
      textBreakStrategy={headline ? 'balanced' : undefined}
      {...rest}
      style={[
        theme.type(variant),
        { color: color ?? (muted ? theme.c.textMuted : theme.c.text), textAlign: center ? 'center' : (align ?? 'auto') },
        style,
      ]}
    >
      {headline && typeof children === 'string' ? <Headline text={children} /> : children}
    </RNText>
  );
}

/** The headline string, with its last two words joined only at normal text sizes. */
function Headline({ text }: { text: string }) {
  return <>{useTextZoom() <= JOIN_MAX_ZOOM ? keepLastWordsTogether(text) : text}</>;
}
