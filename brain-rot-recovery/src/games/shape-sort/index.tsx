import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { Shape } from '../kit';
import type { GameModule } from '../types';
import { ShapeSortGame } from './ShapeSortGame';
import { strings, type ShapeSortStrings } from './strings';

/** Rule "colour": an orange star goes to the Orange bin. */
function Example() {
  const { c, radius } = useTheme();
  const { pick, rtl } = useT();
  const s = pick(strings);
  const bin = (label: string, on: boolean) => (
    <View
      style={{
        borderWidth: 2,
        borderRadius: radius.sm,
        borderColor: on ? c.success : c.border,
        backgroundColor: on ? c.successSoft : c.surface,
        paddingHorizontal: 12,
        paddingVertical: 6,
      }}
    >
      <Text variant="label">{label}</Text>
    </View>
  );
  return (
    <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
      {bin(s.categories.blue, false)}
      <Shape kind="star" color={c.game.orange} size={36} />
      <Icon name="arrowRight" color={c.textMuted} physical />
      {bin(s.categories.orange, true)}
    </View>
  );
}

export const shapeSort: GameModule<ShapeSortStrings> = {
  id: 'shape-sort',
  icon: 'shapes',
  strings,
  Component: ShapeSortGame,
  countdown: true,
  Example,
};
