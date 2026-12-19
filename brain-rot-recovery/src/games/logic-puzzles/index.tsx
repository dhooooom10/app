import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { LogicPuzzlesGame } from './LogicPuzzlesGame';
import { strings, type LogicPuzzleStrings } from './strings';

/** Two clues → the conclusion. */
function Example() {
  const { c } = useTheme();
  const { pick } = useT();
  const s = pick(strings);
  return (
    <View style={{ gap: 4 }}>
      {s.exampleClues.map((line) => (
        <Text key={line} variant="label">
          {line}
        </Text>
      ))}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="lightbulb" size={18} color={c.skill.logic} />
        <Text variant="bodyStrong" color={c.skill.logic}>
          {s.exampleAnswer}
        </Text>
      </View>
    </View>
  );
}

export const logicPuzzles: GameModule<LogicPuzzleStrings> = {
  id: 'logic-puzzles',
  icon: 'lightbulb',
  strings,
  Component: LogicPuzzlesGame,
  Example,
};
