import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui/Text';

/** Vertical layout for a game: prompt on top, play area in the middle, answers at the bottom (thumb zone). */
export function Stage({ prompt, children, answers, center = true }: { prompt?: ReactNode; children?: ReactNode; answers?: ReactNode; center?: boolean }) {
  const { space } = useTheme();
  return (
    <View style={[styles.flex, { gap: space.md }]}>
      {prompt ? <View>{typeof prompt === 'string' ? <Text variant="bodyStrong" center>{prompt}</Text> : prompt}</View> : null}
      <View style={[styles.flex, center && styles.center]}>{children}</View>
      {answers ? <View>{answers}</View> : null}
    </View>
  );
}

/** Small status line (e.g. "Watch carefully…"). */
export function Hint({ children, tone = 'muted' }: { children: string; tone?: 'muted' | 'success' | 'danger' | 'primary' }) {
  const { c } = useTheme();
  const color = { muted: c.textMuted, success: c.success, danger: c.danger, primary: c.primary }[tone];
  return (
    <Text variant="label" color={color} center accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
