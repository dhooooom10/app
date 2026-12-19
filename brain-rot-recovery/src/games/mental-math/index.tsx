import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { MentalMathGame } from './MentalMathGame';
import { strings, type MentalMathStrings } from './strings';

/** 6 × 7 → 42 */
function Example() {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, direction: 'ltr' }}>
      <Text variant="title" style={{ writingDirection: 'ltr' }}>
        6 × 7
      </Text>
      <Icon name="arrowRight" color={c.textMuted} physical />
      <Text variant="title" color={c.primary} style={{ writingDirection: 'ltr' }}>
        42
      </Text>
    </View>
  );
}

export const mentalMath: GameModule<MentalMathStrings> = {
  id: 'mental-math',
  icon: 'calculator',
  strings,
  Component: MentalMathGame,
  Example,
};
