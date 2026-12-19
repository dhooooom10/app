import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import type { GameModule } from '../types';
import type { Figure } from './engine';
import { FigurePanel } from './FigurePanel';
import { PatternRecognitionGame } from './PatternRecognitionGame';
import { strings, type PatternStrings } from './strings';

const arrow = (rotation: number): Figure => ({ kind: 'arrow', color: 'blue', rotation, count: 1, size: 2 });

/** An arrow turning a quarter each step → what comes next? */
function Example() {
  const { c, radius } = useTheme();
  const box = { width: 40, height: 40, borderRadius: radius.sm, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[0, 90, 180, 270].map((r) => (
        <View key={r} style={[box, { borderColor: c.border, backgroundColor: c.surface }]}>
          <FigurePanel figure={arrow(r)} size={34} />
        </View>
      ))}
      <View style={[box, { borderColor: c.accent, backgroundColor: c.accentSoft, borderStyle: 'dashed' }]}>
        <Text variant="bodyStrong" color={c.accent}>
          ?
        </Text>
      </View>
    </View>
  );
}

export const patternRecognition: GameModule<PatternStrings> = {
  id: 'pattern-recognition',
  icon: 'shapes',
  strings,
  Component: PatternRecognitionGame,
  Example,
};
