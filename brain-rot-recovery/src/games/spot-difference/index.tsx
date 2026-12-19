import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { SpotDifferenceGame } from './SpotDifferenceGame';
import { strings, type SpotDifferenceStrings } from './strings';

/** Two tiny panels: the star became a heart. */
function Example() {
  const { c, radius } = useTheme();
  const panel = (third: 'star' | 'heart', ring: boolean) => (
    <View style={{ flexDirection: 'row', gap: 4, padding: 6, borderWidth: 1, borderColor: c.border, borderRadius: radius.sm, backgroundColor: c.surface }}>
      <Shape kind="circle" color={c.game.blue} size={26} />
      <Shape kind="triangle" color={c.game.orange} size={26} />
      <View style={{ borderWidth: 2, borderRadius: 16, borderColor: ring ? c.success : 'transparent' }}>
        <Shape kind={third} color={c.game.purple} size={26} />
      </View>
    </View>
  );
  return (
    <View style={{ gap: 6 }}>
      {panel('star', false)}
      {panel('heart', true)}
    </View>
  );
}

export const spotDifference: GameModule<SpotDifferenceStrings> = {
  id: 'spot-difference',
  icon: 'eye',
  strings,
  Component: SpotDifferenceGame,
  Example,
};
