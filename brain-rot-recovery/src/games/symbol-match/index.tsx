import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Shape, useGameAccent } from '../kit';
import type { GameModule } from '../types';
import { SymbolMatchGame } from './SymbolMatchGame';
import { strings, type SymbolMatchStrings } from './strings';

/** Two rows that differ in one symbol (highlighted). */
function Example() {
  const { c, radius } = useTheme();
  const accent = useGameAccent();
  const row = (third: 'star' | 'heart') => (
    <View style={{ flexDirection: 'row', gap: 6, padding: 6, borderWidth: 1, borderColor: c.border, borderRadius: radius.sm, backgroundColor: c.surface }}>
      <Shape kind="triangle" color={c.game.blue} size={26} />
      <Shape kind="circle" color={c.game.orange} size={26} />
      <View style={{ borderWidth: 2, borderRadius: 6, borderColor: third === 'heart' ? accent.color : 'transparent' }}>
        <Shape kind={third} color={c.game.purple} size={22} />
      </View>
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      {row('star')}
      {row('heart')}
    </View>
  );
}

export const symbolMatch: GameModule<SymbolMatchStrings> = {
  id: 'symbol-match',
  icon: 'gitCompare',
  strings,
  Component: SymbolMatchGame,
  countdown: true,
  Example,
};
