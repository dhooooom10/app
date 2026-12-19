import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Icon } from '@/ui';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { MemoryCardsGame } from './MemoryCardsGame';
import { strings, type MemoryCardsStrings } from './strings';

/** Two open cards that match, and one still face down. */
function Example() {
  const { c, radius } = useTheme();
  const card = { width: 52, height: 52, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={[card, { borderColor: c.success, backgroundColor: c.successSoft }]}>
        <Shape kind="star" color={c.game.orange} size={32} />
      </View>
      <View style={[card, { borderColor: c.success, backgroundColor: c.successSoft }]}>
        <Shape kind="star" color={c.game.orange} size={32} />
      </View>
      <View style={[card, { borderColor: c.primary, backgroundColor: c.primarySoft }]}>
        <Icon name="sparkle" size={18} color={c.primary} />
      </View>
    </View>
  );
}

export const memoryCards: GameModule<MemoryCardsStrings> = {
  id: 'memory-cards',
  icon: 'copy',
  strings,
  Component: MemoryCardsGame,
  Example,
};
