import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import type { GameModule } from '../types';
import { ReactionGame } from './ReactionGame';
import { strings, type ReactionStrings } from './strings';

/** Grey "wait", then either green "tap" or the "don't tap" panel, as in the game. */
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
  const row = (end: ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {box(c.surfaceAlt, c.textMuted, s.wait)}
      <Icon name="arrowRight" color={c.textMuted} />
      {end}
    </View>
  );
  return (
    <View style={{ gap: 10 }} testID="reaction-example">
      {row(box(c.success, c.textInverse, s.tap))}
      {row(box(c.miss, c.textInverse, s.dontTap))}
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
