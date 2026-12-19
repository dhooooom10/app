import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { HIT, useTheme } from '@/theme';
import { Icon } from '@/ui/Icon';
import { Text } from '@/ui/Text';
import { haptic } from '@/ui/haptics';

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  maxLength?: number;
  disabled?: boolean;
  submitLabel?: string;
  allowNegative?: boolean;
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['del', '0', 'ok'],
] as const;

/**
 * Phone-style keypad. Its layout is physical (same in Arabic and English) and
 * digits are always written left-to-right.
 */
export function Numpad({ value, onChange, onSubmit, maxLength = 12, disabled, submitLabel }: Props) {
  const { c, radius, space } = useTheme();
  const { t, rtl } = useT();
  const press = (k: string) => {
    if (disabled) return;
    haptic.tap();
    if (k === 'del') onChange(value.slice(0, -1));
    else if (k === 'ok') {
      if (value.length) onSubmit();
    } else if (value.length < maxLength) onChange(value + k);
  };
  return (
    <View style={{ gap: space.sm }}>
      <View
        style={[styles.display, { backgroundColor: c.surfaceAlt, borderRadius: radius.md }]}
        accessibilityLiveRegion="polite"
        accessible
        accessibilityLabel={value || '—'}
      >
        <Text variant="number" style={{ writingDirection: 'ltr', letterSpacing: 4 }} center>
          {value || ' '}
        </Text>
      </View>
      {ROWS.map((row, i) => (
        <View key={i} style={[styles.row, { gap: space.sm, flexDirection: rtl ? 'row-reverse' : 'row' }]}>
          {row.map((k) => {
            const isOk = k === 'ok';
            const label = k === 'del' ? t('game.delete') : isOk ? (submitLabel ?? t('game.submit')) : k;
            return (
              <Pressable
                key={k}
                testID={`numpad-${k}`}
                accessibilityRole="button"
                accessibilityLabel={label}
                disabled={disabled || (isOk && !value.length)}
                onPress={() => press(k)}
                style={({ pressed }) => [
                  styles.key,
                  {
                    borderRadius: radius.md,
                    backgroundColor: isOk ? c.primary : c.surface,
                    borderColor: isOk ? c.primary : c.border,
                    opacity: disabled || (isOk && !value.length) ? 0.5 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                {k === 'del' ? (
                  <Icon name="delete" color={c.text} physical />
                ) : isOk ? (
                  <Icon name="check" color={c.onPrimary} />
                ) : (
                  <Text variant="title">{k}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  display: { minHeight: 60, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  row: {},
  key: { flex: 1, minHeight: Math.max(HIT, 54), alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
