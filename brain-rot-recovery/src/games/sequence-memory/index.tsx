import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { SequenceMemoryGame } from './SequenceMemoryGame';
import { strings, type SequenceMemoryStrings } from './strings';

/** Pads lit in order 1 → 2 → 3. */
function Example() {
  const { c, radius } = useTheme();
  const steps = [
    { kind: 'circle', color: c.game.red },
    { kind: 'triangle', color: c.game.green },
    { kind: 'square', color: c.game.blue },
  ] as const;
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {steps.map((st, i) => (
        <View key={i} style={{ alignItems: 'center', gap: 4 }}>
          <View
            style={{ width: 52, height: 52, borderRadius: radius.md, borderWidth: 3, borderColor: st.color, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}
          >
            <Shape kind={st.kind} color={st.color} size={30} />
          </View>
          <Text variant="caption" muted>
            {String(i + 1)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const sequenceMemory: GameModule<SequenceMemoryStrings> = {
  id: 'sequence-memory',
  icon: 'layers',
  strings,
  Component: SequenceMemoryGame,
  Example,
};
