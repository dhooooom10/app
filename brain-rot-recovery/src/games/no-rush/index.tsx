import { View } from 'react-native';

import { useT } from '@/i18n';
import { interpolate } from '@/i18n/core';
import { useTheme } from '@/theme';

import type { GameModule } from '../types';
import { NoRushGame } from './NoRushGame';
import { Scale } from './Scale';
import { SYMBOLS } from './engine';
import { strings, type NoRushStrings } from './strings';

/** One square balances three circles, so two squares balance ? circles. */
function Example() {
  const { space } = useTheme();
  const s = useT().pick(strings);
  const symbols = [SYMBOLS[0], SYMBOLS[1]];
  const sq = s.shapes.square;
  const ci = s.shapes.circle;
  return (
    <View style={{ gap: space.sm, width: 260 }}>
      <Scale left={[{ sym: 1, n: 1 }]} right={[{ sym: 0, n: 3 }]} symbols={symbols} size={20} accessibilityLabel={interpolate(s.balances, { left: `1 × ${sq}`, right: `3 × ${ci}` })} />
      <Scale left={[{ sym: 1, n: 2 }]} symbols={symbols} size={20} unknownUnit={0} highlight accessibilityLabel={interpolate(s.balances, { left: `2 × ${sq}`, right: `${s.unknown} × ${ci}` })} />
    </View>
  );
}

export const noRush: GameModule<NoRushStrings> = {
  id: 'no-rush',
  icon: 'scale',
  strings,
  Component: NoRushGame,
  Example,
};
