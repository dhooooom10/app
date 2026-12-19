import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Icon } from '@/ui';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { SelectiveAttentionGame } from './SelectiveAttentionGame';
import { strings, type SelectiveAttentionStrings } from './strings';

/** Rule "blue squares": the blue squares are ticked, the lures are not. */
function Example() {
  const { c } = useTheme();
  const items: { kind: 'square' | 'circle'; color: 'blue' | 'orange'; hit: boolean }[] = [
    { kind: 'square', color: 'blue', hit: true },
    { kind: 'circle', color: 'blue', hit: false },
    { kind: 'square', color: 'orange', hit: false },
    { kind: 'square', color: 'blue', hit: true },
  ];
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map((it, i) => (
        <View key={i} style={{ alignItems: 'center', gap: 2 }}>
          <Shape kind={it.kind} color={c.game[it.color]} size={36} />
          {it.hit ? <Icon name="checkCircle" size={16} color={c.success} /> : <View style={{ height: 16 }} />}
        </View>
      ))}
    </View>
  );
}

export const selectiveAttention: GameModule<SelectiveAttentionStrings> = {
  id: 'selective-attention',
  icon: 'target',
  strings,
  Component: SelectiveAttentionGame,
  Example,
};
