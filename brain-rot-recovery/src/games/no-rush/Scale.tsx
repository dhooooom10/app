import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

import { Shape } from '../kit';
import type { Group, SymbolDef } from './engine';

/** One group of identical symbols: drawn one by one when few, otherwise "n×" + symbol. */
export function SymbolGroup({ group, symbols, size }: { group: Group; symbols: SymbolDef[]; size: number }) {
  const { c } = useTheme();
  const { rtl } = useT();
  const sym = symbols[group.sym];
  const color = c.game[sym.color];
  if (group.n <= 4) {
    return (
      <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        {Array.from({ length: group.n }, (_, i) => (
          <Shape key={i} kind={sym.kind} color={color} size={size} />
        ))}
      </View>
    );
  }
  return (
    <View style={[styles.row, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      <Text variant="bodyStrong" style={{ writingDirection: 'ltr' }}>{`${group.n}×`}</Text>
      <Shape kind={sym.kind} color={color} size={size} />
    </View>
  );
}

function Pan({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return <View style={[styles.pan, { borderBottomColor: c.textMuted }]}>{children}</View>;
}

function Side({ groups, symbols, size }: { groups: Group[]; symbols: SymbolDef[]; size: number }) {
  const { rtl } = useT();
  return (
    <View style={[styles.side, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {groups.map((g, i) => (
        <Fragment key={i}>
          {i > 0 ? (
            <Text variant="bodyStrong" muted>
              +
            </Text>
          ) : null}
          <SymbolGroup group={g} symbols={symbols} size={size} />
        </Fragment>
      ))}
    </View>
  );
}

/** A balanced scale: two pans on a fulcrum. The right pan may hold the unknown. */
export function Scale({
  left,
  right,
  symbols,
  size,
  unknownUnit,
  accessibilityLabel,
  highlight,
  testID,
}: {
  left: Group[];
  right?: Group[];
  symbols: SymbolDef[];
  size: number;
  /** When set, the right pan shows "?" of this symbol. */
  unknownUnit?: number;
  accessibilityLabel: string;
  highlight?: boolean;
  testID?: string;
}) {
  const { c, radius, space } = useTheme();
  const { rtl } = useT();
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.scale,
        {
          flexDirection: rtl ? 'row-reverse' : 'row',
          borderRadius: radius.md,
          backgroundColor: highlight ? c.primarySoft : c.surface,
          borderColor: highlight ? c.primary : c.border,
          paddingHorizontal: space.sm,
          paddingVertical: space.xs,
          gap: space.xs,
        },
      ]}
    >
      <Pan>
        <Side groups={left} symbols={symbols} size={size} />
      </Pan>
      <View style={styles.fulcrum}>
        <Shape kind="triangle" color={c.textMuted} size={Math.round(size * 0.8)} />
      </View>
      <Pan>
        {unknownUnit !== undefined ? (
          <View style={[styles.side, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Text variant="title" color={c.primary}>
              ?
            </Text>
            <Shape kind={symbols[unknownUnit].kind} color={c.game[symbols[unknownUnit].color]} size={size} />
          </View>
        ) : (
          <Side groups={right ?? []} symbols={symbols} size={size} />
        )}
      </Pan>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', gap: 2 },
  side: { alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 4 },
  pan: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'flex-end', borderBottomWidth: 3, paddingBottom: 4 },
  fulcrum: { alignSelf: 'flex-end' },
  scale: { alignItems: 'stretch', borderWidth: 1 },
});
