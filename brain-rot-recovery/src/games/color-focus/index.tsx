import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { ColorFocusGame } from './ColorFocusGame';
import { strings, type ColorFocusStrings } from './strings';

/** The word "Blue" printed in red ink → the answer is "Red". */
function Example() {
  const { c } = useTheme();
  const { pick } = useT();
  const s = pick(strings);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ fontSize: 30, lineHeight: 42, fontFamily: 'Plex-Bold', color: c.game.red }}>{s.colors.blue}</Text>
      <Icon name="arrowRight" color={c.textMuted} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.game.red }} />
        <Text variant="bodyStrong">{s.colors.red}</Text>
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
