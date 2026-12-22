import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { Skill } from '@/core/types';
import { HIT, palettes, useTheme } from '@/theme';

import { haptic } from './haptics';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** `onBlock`: ink pill for use on top of a saturated category block. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'onBlock';
  size?: 'md' | 'lg';
  /** A primary button inside a game or category screen takes that category's colour (one accent per screen). */
  skill?: Skill;
  /** Digital Wellness: the calm wellness colour instead of the brand primary. */
  wellness?: boolean;
  icon?: IconName;
  iconAfter?: IconName;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  skill,
  wellness,
  icon,
  iconAfter,
  disabled,
  loading,
  full,
  style,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { c, radius, scheme } = useTheme();
  const palette = {
    primary: skill
      ? { bg: c.skillAction[skill], fg: c.onSkillAction, border: c.skillAction[skill] }
      : wellness
        ? { bg: c.wellness, fg: c.onWellness, border: c.wellness }
        : { bg: c.primary, fg: c.onPrimary, border: c.primary },
    secondary: wellness
      ? { bg: c.wellnessSoft, fg: c.text, border: c.wellnessSoft }
      : { bg: c.surfaceAlt, fg: c.text, border: scheme === 'light' ? c.border : c.surfaceAlt },
    ghost: { bg: 'transparent', fg: wellness ? c.wellness : c.primary, border: 'transparent' },
    danger: { bg: c.dangerSoft, fg: c.danger, border: c.dangerSoft },
    onBlock: { bg: c.onSkillBlock, fg: palettes.dark.text, border: c.onSkillBlock },
  }[variant];
  const inactive = disabled || loading;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[
        styles.base,
        {
          minHeight: size === 'lg' ? 54 : HIT,
          paddingHorizontal: size === 'lg' ? 24 : 18,
          borderRadius: radius.pill,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: inactive ? 0.45 : 1,
          alignSelf: full ? 'stretch' : 'auto',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={20} color={palette.fg} /> : null}
          <Text variant="bodyStrong" color={palette.fg} center>
            {label}
          </Text>
          {iconAfter ? <Icon name={iconAfter} size={20} color={palette.fg} /> : null}
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
