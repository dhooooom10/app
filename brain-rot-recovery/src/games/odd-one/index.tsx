import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { OddOneGame } from './OddOneGame';
import { strings, type OddOneStrings } from './strings';

/** Three rings with the gap at the top and one with the gap on the side. */
function Example() {
  const { c, radius } = useTheme();
  const rotations = [0, 0, 90, 0];
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {rotations.map((r, i) => (
        <View
          key={i}
          style={{
            borderWidth: 2,
            borderRadius: radius.sm,
            borderColor: i === 2 ? c.success : c.border,
            backgroundColor: i === 2 ? c.successSoft : c.surface,
            padding: 4,
          }}
        >
          <Shape kind="ring" color={c.game.blue} size={40} rotation={r} scale={0.7} />
        </View>
      ))}
    </View>
  );
}

export const oddOne: GameModule<OddOneStrings> = {
  id: 'odd-one',
  icon: 'scanSearch',
  strings,
  Component: OddOneGame,
  countdown: true,
  Example,
};
