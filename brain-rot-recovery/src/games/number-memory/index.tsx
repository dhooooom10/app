import { View } from 'react-native';

import { fontFamily, useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { NumberMemoryGame } from './NumberMemoryGame';
import { strings, type NumberMemoryStrings } from './strings';

/** 4 · 7 · 2 → typed back as 472. */
function Example() {
  const { c } = useTheme();
  const digit = { fontSize: 28, lineHeight: 38, fontFamily: fontFamily.bold, color: c.text } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, direction: 'ltr' }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {['4', '7', '2'].map((d) => (
          <Text key={d} style={digit}>
            {d}
          </Text>
        ))}
      </View>
      <Icon name="arrowRight" color={c.textMuted} physical />
      <Text variant="number" style={{ writingDirection: 'ltr', letterSpacing: 4 }} color={c.primary}>
        472
      </Text>
    </View>
  );
}

export const numberMemory: GameModule<NumberMemoryStrings> = {
  id: 'number-memory',
  icon: 'hash',
  strings,
  Component: NumberMemoryGame,
  Example,
};
