import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTextZoom, useTheme } from '@/theme';

import { Text } from './Text';

export interface Stat {
  value: string;
  label: string;
  /** Optional leading visual (badge glyph, flame). */
  lead?: ReactNode;
  accessibilityLabel?: string;
  /** A word value (a badge name) rather than a figure: it gets its own full-width row under the figures. */
  wide?: boolean;
}

/**
 * Figures in equal columns between two hairlines, with a hairline between columns. No cards, no
 * big-number template: the numbers are equal in weight and sit on the page. Word values sit on their own row,
 * so a long badge name never squeezes the figures at 360 px.
 */
/** `inset`: inside a card, only the top hairline is drawn and the card's own edge closes the strip. */
export function StatStrip({ stats, testID, inset = false }: { stats: Stat[]; testID?: string; inset?: boolean }) {
  const { c, space } = useTheme();
  // With large text (in-app × system 1.6 or more) the figures stack, one per row, instead of being cut off in columns.
  const stacked = useTextZoom() >= STACK_AT;
  const figures = stats.filter((s) => !s.wide);
  const words = stats.filter((s) => s.wide);
  return (
    <View testID={testID} style={[styles.strip, inset && styles.inset, { borderColor: c.border }]}>
      <View
        testID={testID ? `${testID}-figures` : undefined}
        style={[stacked ? styles.column : styles.row, { paddingTop: stacked ? 0 : space.md, paddingBottom: inset ? 0 : space.md }]}
      >
        {figures.map((s, i) => (
          <View
            key={i}
            style={[
              stacked ? styles.stackedCell : styles.cell,
              stacked
                ? { gap: space.sm, paddingVertical: space.sm, ...(i === 0 ? null : { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }) }
                : { gap: space.sm, paddingHorizontal: space.md },
              stacked ? null : i === 0 ? { paddingStart: 0 } : { borderStartWidth: StyleSheet.hairlineWidth, borderColor: c.border },
            ]}
            accessible
            accessibilityLabel={s.accessibilityLabel ?? `${s.value} ${s.label}`}
          >
            {s.lead}
            <View style={styles.shrink}>
              <Text variant="heading" numberOfLines={stacked ? undefined : 1} style={styles.nums}>
                {s.value}
              </Text>
              <Text variant="caption" muted numberOfLines={2}>
                {s.label}
              </Text>
            </View>
          </View>
        ))}
      </View>
      {words.map((s, i) => (
        <View
          key={i}
          style={[styles.wide, { gap: space.md, paddingVertical: space.md, borderColor: c.border }]}
          accessible
          accessibilityLabel={s.accessibilityLabel ?? `${s.label}: ${s.value}`}
        >
          {s.lead}
          <View style={styles.shrink}>
            <Text variant="caption" muted>
              {s.label}
            </Text>
            <Text variant="bodyStrong">{s.value}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Text zoom at which the figures stack. */
export const STACK_AT = 1.6;

const styles = StyleSheet.create({
  strip: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  inset: { borderBottomWidth: 0, alignSelf: 'stretch' },
  row: { flexDirection: 'row' },
  column: { flexDirection: 'column' },
  stackedCell: { flexDirection: 'row', alignItems: 'center' },
  cell: { flex: 1, flexBasis: 0, flexDirection: 'row', alignItems: 'center' },
  wide: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth },
  shrink: { flexShrink: 1 },
  nums: { fontVariant: ['tabular-nums'] },
});
