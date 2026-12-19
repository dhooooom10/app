import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from '@/ui';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { FocusTimerGame } from './FocusTimerGame';
import { strings, type FocusTimerStrings } from './strings';

/** A stream of shapes; the blue circles are counted (2). */
function Example() {
  const { c } = useTheme();
  const stream = [
    { kind: 'circle', color: c.game.blue, target: true },
    { kind: 'square', color: c.game.blue, target: false },
    { kind: 'circle', color: c.game.red, target: false },
    { kind: 'circle', color: c.game.blue, target: true },
  ] as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
      {stream.map((it, i) => (
        <View key={i} style={{ alignItems: 'center', gap: 2 }}>
          <Shape kind={it.kind} color={it.color} size={30} />
          <Text variant="caption" color={it.target ? c.primary : c.textMuted}>
            {it.target ? (i === 0 ? '1' : '2') : '·'}
          </Text>
        </View>
      ))}
    </View>
  );
}

export const focusTimer: GameModule<FocusTimerStrings> = {
  id: 'focus-timer',
  icon: 'timer',
  strings,
  Component: FocusTimerGame,
  Example,
};
