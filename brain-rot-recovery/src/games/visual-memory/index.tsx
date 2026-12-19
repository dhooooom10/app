import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Icon } from '@/ui';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { VisualMemoryGame } from './VisualMemoryGame';
import { strings, type VisualMemoryStrings } from './strings';

/** Study two shapes, then pick them out among look-alikes. */
function Example() {
  const { c, radius } = useTheme();
  const tile = { width: 44, height: 44, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Shape kind="heart" color={c.game.pink} size={34} />
        <Shape kind="hexagon" color={c.game.teal} size={34} />
      </View>
      <Icon name="arrowRight" color={c.textMuted} />
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={[tile, { borderColor: c.success, backgroundColor: c.successSoft }]}>
          <Shape kind="heart" color={c.game.pink} size={28} />
        </View>
        <View style={[tile, { borderColor: c.border, backgroundColor: c.surface }]}>
          <Shape kind="heart" color={c.game.purple} size={28} />
        </View>
        <View style={[tile, { borderColor: c.success, backgroundColor: c.successSoft }]}>
          <Shape kind="hexagon" color={c.game.teal} size={28} />
        </View>
      </View>
    </View>
  );
}

export const visualMemory: GameModule<VisualMemoryStrings> = {
  id: 'visual-memory',
  icon: 'eye',
  strings,
  Component: VisualMemoryGame,
  Example,
};
