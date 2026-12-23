import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTextZoom, useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { CriticalThinkingGame } from './CriticalThinkingGame';
import { DataTable } from './DataTable';
import { strings, type CriticalThinkingStrings } from './strings';

/** Widest the example table grows with larger text: it still fits the 328 px column of a 360 px phone. */
export const EXAMPLE_GROW_MAX = 1.3;

/** A tiny table and the kind of question asked about it. It widens with the text, so "Shop A" is not cut at 2x. */
function Example() {
  const { c } = useTheme();
  const { pick } = useT();
  const zoom = useTextZoom();
  const s = pick(strings);
  const cx = s.contexts.shops;
  return (
    <View style={{ gap: 8, width: Math.round(240 * Math.min(Math.max(zoom, 1), EXAMPLE_GROW_MAX)) }} testID="ct-example">
      <DataTable rowNames={cx.names.slice(0, 2)} colNames={cx.cols.slice(0, 2)} table={[[12, 30], [25, 18]]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
        <Text variant="label">{s.exampleQ}</Text>
        <Icon name="arrowRight" size={16} color={c.textMuted} />
        <Text variant="bodyStrong" color={c.skill.logic}>
          {cx.names[0]}
        </Text>
      </View>
    </View>
  );
}

export const criticalThinking: GameModule<CriticalThinkingStrings> = {
  id: 'critical-thinking',
  icon: 'list',
  strings,
  Component: CriticalThinkingGame,
  Example,
};
