import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { CriticalThinkingGame } from './CriticalThinkingGame';
import { DataTable } from './DataTable';
import { strings, type CriticalThinkingStrings } from './strings';

/** A tiny table and the kind of question asked about it. */
function Example() {
  const { c } = useTheme();
  const { pick } = useT();
  const s = pick(strings);
  const cx = s.contexts.shops;
  return (
    <View style={{ gap: 8, width: 240 }}>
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
