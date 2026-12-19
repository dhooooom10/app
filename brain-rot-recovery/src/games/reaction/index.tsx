import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { ReactionGame } from './ReactionGame';
import { strings, type ReactionStrings } from './strings';

/** Grey "wait" → green "tap". */
function Example() {
  const { c, radius } = useTheme();
  const { pick } = useT();
  const s = pick(strings);
  const box = (bg: string, fg: string, label: string) => (
    <View style={{ backgroundColor: bg, borderRadius: radius.md, paddingVertical: 10, paddingHorizontal: 14, minWidth: 90, alignItems: 'center' }}>
      <Text variant="bodyStrong" color={fg}>
        {label}
      </Text>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {box(c.surfaceAlt, c.textMuted, s.wait)}
      <Icon name="arrowRight" color={c.textMuted} />
      {box(c.success, c.textInverse, s.tap)}
    </View>
  );
}

export const reaction: GameModule<ReactionStrings> = {
  id: 'reaction',
  icon: 'zap',
  strings,
  Component: ReactionGame,
  countdown: true,
  Example,
};
