import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

export interface Stat {
  value: string;
  label: string;
  /** Optional leading visual (badge glyph, flame). */
  lead?: ReactNode;
  accessibilityLabel?: string;
}

/**
 * Compact row of numbers between two hairlines. No cards, no big-number template:
 * the numbers are equal in weight and sit on the page.
 */
export function StatStrip({ stats, testID }: { stats: Stat[]; testID?: string }) {
  const { c, space } = useTheme();
  return (
    <View testID={testID} style={[styles.row, { borderColor: c.border, paddingVertical: space.md, gap: space.sm }]}>
      {stats.map((s, i) => (
        <View
          key={i}
          style={[styles.item, { gap: space.sm }]}
          accessible
          accessibilityLabel={s.accessibilityLabel ?? `${s.value} ${s.label}`}
        >
          {s.lead}
          <View style={{ flexShrink: 1 }}>
            <Text variant="heading" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>
              {s.value}
            </Text>
            <Text variant="caption" muted numberOfLines={2}>
              {s.label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  item: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
});
