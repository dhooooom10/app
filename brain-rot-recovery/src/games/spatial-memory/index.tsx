import { View } from 'react-native';

import { useTheme } from '@/theme';

import type { GameModule } from '../types';
import { SpatialMemoryGame } from './SpatialMemoryGame';
import { strings, type SpatialMemoryStrings } from './strings';

/** A 3×3 board with three lit squares. */
function Example() {
  const { c, radius } = useTheme();
  const lit = new Set([1, 3, 8]);
  return (
    <View style={{ gap: 4 }}>
      {[0, 1, 2].map((r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 4 }}>
          {[0, 1, 2].map((col) => (
            <View
              key={col}
              style={{ width: 22, height: 22, borderRadius: radius.sm / 2, backgroundColor: lit.has(r * 3 + col) ? c.primary : c.surfaceAlt }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export const spatialMemory: GameModule<SpatialMemoryStrings> = {
  id: 'spatial-memory',
  icon: 'grid',
  strings,
  Component: SpatialMemoryGame,
  Example,
};
