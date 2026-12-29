import { View } from 'react-native';

import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { ColorFocusGame } from './ColorFocusGame';
import { strings, type ColorFocusStrings } from './strings';

/** The word "Red" printed in blue ink → the answer is "Blue". Calm blue ink keeps the library preview quiet. */
function Example() {
  const { c } = useTheme();
  const { pick } = useT();
  const s = pick(strings);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ fontSize: 30, lineHeight: 42, fontFamily: fontFamily.bold, color: c.game.blue }}>{s.colors.red}</Text>
      <Icon name="arrowRight" color={c.textMuted} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.game.blue }} />
        <Text variant="bodyStrong">{s.colors.blue}</Text>
      </View>
    </View>
  );
}

export const colorFocus: GameModule<ColorFocusStrings> = {
  id: 'color-focus',
  icon: 'palette',
  strings,
  Component: ColorFocusGame,
  countdown: true,
  Example,
};
