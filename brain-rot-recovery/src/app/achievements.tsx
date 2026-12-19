import { View } from 'react-native';

import type { AchievementId } from '@/core/achievements';
import { useDerived, useToday } from '@/features/hooks';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Card, Header, Icon, ProgressBar, Screen, Text, type IconName } from '@/ui';

const ICON: Record<AchievementId, IconName> = {
  'first-session': 'sparkle',
  'games-10': 'star',
  'games-50': 'award',
  'games-100': 'crown',
  'streak-3': 'flame',
  'streak-7': 'flame',
  'streak-30': 'calendar',
  'accuracy-90': 'target',
  'deep-focus': 'mountain',
  'daily-plan': 'checkCircle',
  'all-skills': 'brain',
  explorer: 'mapPin',
  'level-5': 'gauge',
  'improved-baseline': 'trendUp',
  'focus-hour': 'timer',
};

/** Badges earned from real results; locked ones show honest progress. */
export default function AchievementsScreen() {
  const { t, date } = useT();
  const { c, space, radius } = useTheme();
  const day = useToday();
  const d = useDerived(day);
  const unlocked = d.achievements.filter((a) => a.unlockedAt !== null).length;
  const sorted = [...d.achievements].sort((a, b) => Number(b.unlockedAt !== null) - Number(a.unlockedAt !== null));

  return (
    <Screen header={<Header title={t('achievements.title')} />} testID="screen-achievements">
      <Text muted center>
        {t('achievements.unlocked', { n: unlocked, total: d.achievements.length })}
      </Text>
      <View style={{ gap: space.sm }}>
        {sorted.map((a) => {
          const on = a.unlockedAt !== null;
          const title = t(`achievements.items.${a.id}.title`);
          const desc = t(`achievements.items.${a.id}.desc`);
          const status = on ? t('achievements.unlockedOn', { date: date(a.unlockedAt as number) }) : t('achievements.progress', { n: Math.min(a.current, a.target), total: a.target });
          return (
            <Card key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: on ? 1 : 0.85 }} accessibilityLabel={`${title}. ${desc}. ${status}`} testID={`badge-${a.id}`}>
              <View style={{ width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accentSoft : c.surfaceAlt }}>
                <Icon name={on ? ICON[a.id] : 'lock'} color={on ? c.accent : c.textMuted} size={26} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="label">{title}</Text>
                <Text variant="caption" muted>
                  {desc}
                </Text>
                {on ? (
                  <Text variant="caption" color={c.accent}>
                    {status}
                  </Text>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 4 }}>
                    <View style={{ flex: 1 }}>
                      <ProgressBar value={a.current / a.target} height={6} color={c.accent} />
                    </View>
                    <Text variant="caption" muted style={{ writingDirection: 'ltr' }}>
                      {`${Math.min(a.current, a.target)}/${a.target}`}
                    </Text>
                  </View>
                )}
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
