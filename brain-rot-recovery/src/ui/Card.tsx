import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { haptic } from './haptics';
import { PressableScale } from './PressableScale';

interface Props {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  tone?: 'surface' | 'alt' | 'primary' | 'accent' | 'wellness';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  padded?: boolean;
}

export function Card({ children, onPress, style, tone = 'surface', accessibilityLabel, accessibilityHint, testID, padded = true }: Props) {
  const { c, radius, space, scheme } = useTheme();
  const bg = { surface: c.surface, alt: c.surfaceAlt, primary: c.primarySoft, accent: c.accentSoft, wellness: c.wellnessSoft }[tone];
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
    <PressableScale
      scaleTo={0.985}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[base, style]}
    >
      {children}
    </PressableScale>
  );
}
