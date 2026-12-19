import { Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { useTheme, type TextVariant } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  muted?: boolean;
  align?: TextStyle['textAlign'];
  center?: boolean;
}

/** All text goes through here: font, scaled size, theme colour and a safe font-scale cap. */
export function Text({ variant = 'body', color, muted, align, center, style, ...rest }: AppTextProps) {
  const theme = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        theme.type(variant),
        { color: color ?? (muted ? theme.c.textMuted : theme.c.text), textAlign: center ? 'center' : (align ?? 'auto') },
        style,
      ]}
    />
  );
}
