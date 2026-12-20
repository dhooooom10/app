import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { duration, useTheme } from '@/theme';
import { Reveal } from '@/ui/Reveal';
import { Text } from '@/ui/Text';

import { useGameAccent } from './accent';

/**
 * Vertical layout for a game: prompt on top, play area in the middle, answers at the bottom (thumb zone).
 * With `roundKey`, each new round settles in with a short fade (no movement with reduce motion).
 */
export function Stage({
  prompt,
  children,
  answers,
  center = true,
  roundKey,
}: {
  prompt?: ReactNode;
  children?: ReactNode;
  answers?: ReactNode;
  center?: boolean;
  roundKey?: string | number;
}) {
  const { space } = useTheme();
  const body = (
    <>
      {prompt ? (
        <View>
          {typeof prompt === 'string' ? (
            <Text variant="bodyStrong" center>
              {prompt}
            </Text>
          ) : (
            prompt
          )}
        </View>
      ) : null}
      <View style={[styles.flex, center && styles.center]}>{children}</View>
    </>
  );
  return (
    <View style={[styles.flex, { gap: space.md }]}>
      {roundKey === undefined ? (
        body
      ) : (
        <Reveal trigger={roundKey} rise={6} duration={duration.normal} style={[styles.flex, { gap: space.md }]}>
          {body}
        </Reveal>
      )}
      {answers ? <View>{answers}</View> : null}
    </View>
  );
}

/** Small status line (e.g. "Watch carefully…"). */
export function Hint({ children, tone = 'muted' }: { children: string; tone?: 'muted' | 'success' | 'miss' | 'primary' }) {
  const { c } = useTheme();
  const accent = useGameAccent();
  const color = { muted: c.textMuted, success: c.success, miss: c.miss, primary: accent.color }[tone];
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
