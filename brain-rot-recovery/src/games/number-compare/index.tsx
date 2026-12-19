import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { GameModule } from '../types';
import { NumberCompareGame } from './NumberCompareGame';
import { strings, type NumberCompareStrings } from './strings';

/** 0.45 vs 0.5 — the larger one is 0.5. */
function Example() {
  const { c, radius } = useTheme();
  const card = (text: string, right: boolean) => (
    <View
      style={{
        borderWidth: 2,
        borderRadius: radius.md,
        borderColor: right ? c.success : c.border,
        backgroundColor: right ? c.successSoft : c.surface,
        paddingVertical: 8,
        paddingHorizontal: 18,
      }}
    >
      <Text variant="title" style={{ writingDirection: 'ltr' }}>
        {text}
      </Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {card('0.45', false)}
      {card('0.5', true)}
    </View>
  );
}

export const numberCompare: GameModule<NumberCompareStrings> = {
  id: 'number-compare',
  icon: 'hash',
  strings,
  Component: NumberCompareGame,
  countdown: true,
  Example,
};
