import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';

import { Text } from './Text';

/**
 * Axis labels sit in narrow columns (6 to 8 to a phone width), so they grow with the text-size
 * setting only up to "Large" and then shrink to fit on device. The values themselves stay
 * readable in the bar labels and in the chart's spoken summary.
 */
function useAxisText() {
  const { type } = useTheme();
  const base = type('axis');
  const cap = Math.round(13 * 1.15);
  return { fontSize: Math.min(base.fontSize ?? cap, cap), lineHeight: Math.min(base.lineHeight ?? 20, 23) };
}

function AxisLabel({ children, style }: { children: string; style?: object }) {
  const axis = useAxisText();
  return (
    <Text variant="axis" muted center numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.2} style={[axis, style]}>
      {children}
    </Text>
  );
}

/** Rough width of one character as a share of the font size: used only until the labels are measured. */
const CHAR_EM = 0.7;

/**
 * Labels under the columns. When the widest label cannot fit one column at the current text
 * size, every other label is shown (always the latest) with two columns of room, so no label is
 * cut off. The labels are measured once in a hidden copy, because letter counts say little about
 * width in Arabic. Screen readers still hear every label in the chart summary.
 */
function AxisRow({ labels, gap, inset = 0 }: { labels: string[]; gap: number; inset?: number }) {
  const axis = useAxisText();
  const [width, setWidth] = useState(0);
  const [widest, setWidest] = useState(0);
  const n = labels.length;
  const col = width > 0 ? (width - gap * (n - 1)) / n : Infinity;
  const estimate = Math.max(0, ...labels.map((l) => l.length)) * axis.fontSize * CHAR_EM;
  const thin = (widest > 0 ? widest + 2 : estimate) > col;
  return (
    <View style={{ paddingHorizontal: inset }}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.measure}
        testID="axis-measure"
        onLayout={(e: LayoutChangeEvent) => setWidest(e.nativeEvent.layout.width)}
      >
        {labels.map((label, i) => (
          <Text key={i} variant="axis" maxFontSizeMultiplier={1.2} style={axis}>
            {label}
          </Text>
        ))}
      </View>
      <View style={[styles.row, { gap }]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)} testID="axis-row">
        {labels.map((label, i) => (
          <View key={i} style={[styles.col, { alignItems: 'center' }]} testID={thin ? 'axis-thin' : undefined}>
            {!thin ? (
              <AxisLabel style={{ alignSelf: 'stretch' }}>{label}</AxisLabel>
            ) : (n - 1 - i) % 2 === 0 ? (
              <AxisLabel style={{ width: col * 2 + gap, maxWidth: col * 2 + gap }}>{label}</AxisLabel>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export interface ChartPoint {
  label: string;
  value: number | null;
  /** Spoken value for screen readers (defaults to the number). */
  spoken?: string;
}

/**
 * Vertical bar chart built from Views, so the time axis follows the layout
 * direction automatically (oldest on the reading-start side: right in Arabic).
 * Bars stand on one baseline with their value on top; a day with no data (or
 * zero) is only the baseline, never a full-height track that reads as "maximum".
 */
export function BarChart({
  data,
  height = 120,
  color,
  title,
  max,
  format = (v) => String(Math.round(v)),
  testID,
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  title: string;
  max?: number;
  /** Text on top of a bar. */
  format?: (value: number) => string;
  testID?: string;
}) {
  const { c, space, radius } = useTheme();
  const { t } = useT();
  const top = max ?? Math.max(1, ...data.map((d) => d.value ?? 0));
  const room = height - LABEL;
  const summary = `${title}: ${data.map((d) => `${d.label} ${d.spoken ?? (d.value === null ? '—' : Math.round(d.value))}`).join(t('common.listSep'))}`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary} testID={testID}>
      <View style={[styles.row, { height, gap: space.xs, borderBottomWidth: 1, borderColor: c.border }]}>
        {data.map((d, i) => {
          const v = d.value ?? 0;
          const h = v > 0 ? Math.max(4, (v / top) * room) : 0;
          return (
            <View key={i} style={[styles.col, styles.bar, { height }]}>
              {v > 0 ? (
                <AxisLabel style={{ marginBottom: 2 }}>{format(v)}</AxisLabel>
              ) : null}
              <View
                style={{
                  alignSelf: 'stretch',
                  height: h,
                  backgroundColor: i === data.length - 1 ? (color ?? c.primary) : `${color ?? c.primary}99`,
                  borderTopLeftRadius: radius.sm,
                  borderTopRightRadius: radius.sm,
                }}
              />
            </View>
          );
        })}
      </View>
      <View style={{ marginTop: space.xs }}>
        <AxisRow labels={data.map((d) => d.label)} gap={space.xs} />
      </View>
    </View>
  );
}

const LABEL = 20;

/**
 * Line chart (0..maxValue) in SVG. SVG coordinates are physical, so the
 * x-axis is mirrored by hand in RTL to match the bar chart.
 */
export function LineChart({
  data,
  height = 120,
  color,
  title,
  maxValue = 1000,
  testID,
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  title: string;
  maxValue?: number;
  testID?: string;
}) {
  const { c, space } = useTheme();
  const { rtl, t } = useT();
  const [width, setWidth] = useState(0);
  const stroke = color ?? c.primary;
  const pad = 8;
  const n = data.length;
  const xAt = (i: number) => {
    const slot = (width - pad * 2) / Math.max(1, n);
    const x = pad + slot * (i + 0.5);
    return rtl ? width - x : x;
  };
  const yAt = (v: number) => pad + (1 - Math.max(0, Math.min(1, v / maxValue))) * (height - pad * 2);

  // Draw segments only between consecutive points that have data.
  let d = '';
  let prevHad = false;
  data.forEach((p, i) => {
    if (p.value === null) {
      prevHad = false;
      return;
    }
    d += `${prevHad ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(p.value).toFixed(1)} `;
    prevHad = true;
  });
  const summary = `${title}: ${data.map((p) => `${p.label} ${p.spoken ?? (p.value === null ? '—' : Math.round(p.value))}`).join(t('common.listSep'))}`;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary} testID={testID}>
      <View style={{ height }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {[0.25, 0.5, 0.75].map((f) => (
              <Line
                key={f}
                x1={0}
                x2={width}
                y1={yAt(maxValue * f)}
                y2={yAt(maxValue * f)}
                stroke={c.border}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            ))}
            {d ? <Path d={d} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
            {data.map((p, i) =>
              p.value === null ? null : (
                <Circle key={i} cx={xAt(i)} cy={yAt(p.value)} r={i === n - 1 ? 5 : 3.5} fill={i === n - 1 ? stroke : c.surface} stroke={stroke} strokeWidth={2} />
              ),
            )}
          </Svg>
        ) : null}
      </View>
      <View style={{ marginTop: space.xs }}>
        <AxisRow labels={data.map((p) => p.label)} gap={space.xs} inset={pad} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  measure: { position: 'absolute', top: 0, start: 0, opacity: 0, alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  col: { flex: 1 },
  bar: { justifyContent: 'flex-end', alignItems: 'center' },
});
