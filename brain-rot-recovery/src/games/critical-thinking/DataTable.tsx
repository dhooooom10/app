import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

interface Props {
  title?: string;
  rowNames: string[];
  colNames: string[];
  table: number[][];
}

/** Small read-only table. Rows follow the reading direction, so the names sit at the start in Arabic too. */
export function DataTable({ title, rowNames, colNames, table }: Props) {
  const { c, radius, space } = useTheme();
  const cell = (text: string, key: string | number, opts: { head?: boolean; first?: boolean } = {}) => (
    <View key={key} style={[styles.cell, opts.first ? styles.first : null, { paddingHorizontal: space.xs }]}>
      <Text
        variant={opts.head ? 'caption' : opts.first ? 'label' : 'bodyStrong'}
        muted={opts.head}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        center={!opts.first}
        style={!opts.first && !opts.head ? styles.ltr : undefined}
      >
        {text}
      </Text>
    </View>
  );
  return (
    <View style={{ gap: space.xs }}>
      {title ? (
        <Text variant="label" muted center>
          {title}
        </Text>
      ) : null}
      <View style={{ borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow: 'hidden', backgroundColor: c.surface }}>
        <View style={[styles.row, { backgroundColor: c.surfaceAlt }]}>
          {cell('', 'corner', { head: true, first: true })}
          {colNames.map((h, i) => cell(h, i, { head: true }))}
        </View>
        {table.map((row, r) => (
          <View
            key={r}
            accessible
            accessibilityLabel={`${rowNames[r]}: ${row.map((v, i) => `${colNames[i]} ${v}`).join(', ')}`}
            style={[styles.row, { borderTopWidth: 1, borderTopColor: c.border }]}
            testID={`table-row-${r}`}
          >
            {cell(rowNames[r], 'name', { first: true })}
            {row.map((v, i) => cell(String(v), i))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 40, alignItems: 'center' },
  cell: { flex: 1, paddingVertical: 8, justifyContent: 'center' },
  first: { flex: 1.35 },
  ltr: { writingDirection: 'ltr' },
});
