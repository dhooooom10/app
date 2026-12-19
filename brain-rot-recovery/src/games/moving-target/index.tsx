import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Icon } from '@/ui';

import type { GameModule } from '../types';
import { MovingTargetGame } from './MovingTargetGame';
import { strings, type MovingTargetStrings } from './strings';

/** One highlighted ball among plain ones, with motion arrows. */
function Example() {
  const { c } = useTheme();
  const ball = (target: boolean) => (
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 3,
        borderColor: target ? c.text : 'transparent',
        backgroundColor: target ? c.game.orange : c.game.blue,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {target ? <Icon name="target" size={16} color={c.onPrimary} /> : null}
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {ball(false)}
      {ball(true)}
      {ball(false)}
      <Icon name="move" color={c.textMuted} />
    </View>
  );
}

export const movingTarget: GameModule<MovingTargetStrings> = {
  id: 'moving-target',
  icon: 'move',
  strings,
  Component: MovingTargetGame,
  Example,
};
