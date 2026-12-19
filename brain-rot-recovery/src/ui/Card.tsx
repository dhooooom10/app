import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { haptic } from './haptics';

interface Props {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'alt' | 'primary' | 'accent';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  padded?: boolean;
}

export function Card({ children, onPress, style, tone = 'surface', accessibilityLabel, accessibilityHint, testID, padded = true }: Props) {
  const { c, radius, space, scheme } = useTheme();
  const bg = { surface: c.surface, alt: c.surfaceAlt, primary: c.primarySoft, accent: c.accentSoft }[tone];
  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: radius.lg,
    padding: padded ? space.lg : 0,
    borderWidth: tone === 'surface' && scheme === 'light' ? 1 : 0,
    borderColor: c.border,
  };
  if (!onPress) {
    return (
      <View style={[base, style]} testID={testID}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [base, { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }, style]}
    >
      {children}
    </Pressable>
  );
}
