import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { HIT, useTheme } from '@/theme';
import { Icon } from '@/ui/Icon';
import { Text } from '@/ui/Text';
import { haptic } from '@/ui/haptics';

import { useGameAccent } from './accent';

export type ChoiceState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim';

interface Props {
  onPress: () => void;
  label?: string;
  children?: ReactNode;
  state?: ChoiceState;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  minHeight?: number;
  testID?: string;
}

/** Large answer button used by most games. Correct/wrong are shown with colour AND an icon. */
export function ChoiceButton({ onPress, label, children, state = 'idle', disabled, accessibilityLabel, style, minHeight = 64, testID }: Props) {
  const { c, radius } = useTheme();
  const accent = useGameAccent();
  const look = {
    idle: { bg: c.surface, border: c.border },
    selected: { bg: accent.soft, border: accent.color },
    correct: { bg: c.successSoft, border: c.success },
    wrong: { bg: c.missSoft, border: c.miss },
    dim: { bg: c.surface, border: c.border },
  }[state];
  const mark =
    state === 'correct' || state === 'wrong' ? (
      <Icon name={state === 'correct' ? 'checkCircle' : 'xCircle'} size={18} color={state === 'correct' ? c.success : c.miss} />
    ) : null;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, selected: state === 'selected' }}
      disabled={disabled}
      onPressIn={() => haptic.tap()}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: Math.max(HIT, minHeight),
          borderRadius: radius.md,
          backgroundColor: look.bg,
          borderColor: look.border,
          opacity: state === 'dim' ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {children ??
        (mark ? (
          // A text answer carries its mark inline, so the icon never touches the label in a narrow button.
          <View style={styles.row}>
            {mark}
            <Text variant="heading" center style={styles.shrink}>
              {label}
            </Text>
          </View>
        ) : (
          <Text variant="heading" center>
            {label}
          </Text>
        ))}
      {children && mark ? <View style={styles.badge}>{mark}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', padding: 8 },
  badge: { position: 'absolute', top: 6, end: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
});
