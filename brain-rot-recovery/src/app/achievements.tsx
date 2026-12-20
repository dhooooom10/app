import { StyleSheet, View } from 'react-native';

import type { AchievementState } from '@/core/achievements';
import { BADGE_ICON, BADGE_TIER, TIERS } from '@/features/badges';
import { useDerived, useToday } from '@/features/hooks';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Header, Medal, ProgressBar, Reveal, Screen, SectionTitle, Text } from '@/ui';

/** Badges earned from real results, grouped by tier; locked ones say how to earn them and show honest progress. */
export default function AchievementsScreen() {
  const { t } = useT();
  const { space } = useTheme();
  const day = useToday();
  const d = useDerived(day);
  const unlocked = d.achievements.filter((a) => a.unlockedAt !== null).length;
  const groups = TIERS.map((tier) => {
    const items = d.achievements.filter((a) => BADGE_TIER[a.id] === tier);
    const earned = items.filter((a) => a.unlockedAt !== null).length;
    return { tier, items: [...items].sort((a, b) => Number(b.unlockedAt !== null) - Number(a.unlockedAt !== null)), earned };
  });
  // The locked badge with the most real progress, if any.
  const next = d.achievements
    .filter((a) => a.unlockedAt === null && a.current > 0)
    .sort((a, b) => b.current / b.target - a.current / a.target)[0];

  return (
    <Screen header={<Header title={t('achievements.title')} />} testID="screen-achievements">
      <Text muted center>
        {t('achievements.unlocked', { n: unlocked, total: d.achievements.length })}
      </Text>

      <View style={[styles.row, { gap: space.md }]}>
        {groups.map(({ tier, items, earned }) => (
          <View
            key={tier}
            style={[styles.tierSummary, { gap: space.xs }]}
            accessible
            accessibilityLabel={`${t(`achievements.tiers.${tier}`)}: ${t('achievements.tierCount', { n: earned, total: items.length })}`}
            testID={`tier-${tier}`}
          >
            <Medal tier={tier} icon="award" earned={earned > 0} size={48} />
            <Text variant="label">{t(`achievements.tiers.${tier}`)}</Text>
            <Text variant="caption" muted style={styles.nums}>
              {t('achievements.tierCount', { n: earned, total: items.length })}
            </Text>
          </View>
        ))}
      </View>

      {next ? (
        <View style={{ gap: space.sm }}>
          <SectionTitle>{t('achievements.nextUp')}</SectionTitle>
          <BadgeRow a={next} index={0} />
        </View>
      ) : null}

      {/* The badge shown under "next up" is not repeated in its tier list. */}
      {groups.map(({ tier, items }) => {
        const rest = items.filter((a) => a.id !== next?.id);
        return rest.length ? (
          <View key={tier} style={{ gap: space.xs }}>
            <SectionTitle>{t(`achievements.tiers.${tier}`)}</SectionTitle>
            {rest.map((a, i) => (
              <BadgeRow key={a.id} a={a} index={i} />
            ))}
          </View>
        ) : null;
      })}
    </Screen>
  );
}

function BadgeRow({ a, index }: { a: AchievementState; index: number }) {
  const { t, date } = useT();
  const { c, space } = useTheme();
  const tier = BADGE_TIER[a.id];
  const on = a.unlockedAt !== null;
  const title = t(`achievements.items.${a.id}.title`);
  const desc = t(`achievements.items.${a.id}.desc`);
  const status = on
    ? t('achievements.unlockedOn', { date: date(a.unlockedAt as number) })
    : t('achievements.progress', { n: Math.min(a.current, a.target), total: a.target });
  return (
    <Reveal delay={Math.min(index, 6) * 40}>
      <View
        style={[styles.row, { gap: space.md, paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }]}
        accessible
        accessibilityLabel={`${title}, ${t(`achievements.tiers.${tier}`)}. ${on ? '' : `${t('achievements.howToEarn')}: `}${desc} ${status}`}
        testID={`badge-${a.id}`}
      >
        <Medal tier={tier} icon={BADGE_ICON[a.id]} earned={on} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="label">{title}</Text>
          {!on ? (
            <Text variant="caption" muted>
              {t('achievements.howToEarn')}
            </Text>
          ) : null}
          <Text variant="caption" color={on ? c.textMuted : c.text}>
            {desc}
          </Text>
          {on ? (
            <Text variant="caption" color={c.tier[tier]}>
              {status}
            </Text>
          ) : (
            <View style={[styles.row, { gap: space.sm, marginTop: 4 }]}>
              <View style={{ flex: 1 }}>
                <ProgressBar value={a.current / a.target} height={6} color={c.tier[tier]} />
              </View>
              <Text variant="caption" muted style={styles.ltr}>{`${Math.min(a.current, a.target)}/${a.target}`}</Text>
            </View>
          )}
        </View>
      </View>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  tierSummary: { flex: 1, alignItems: 'center' },
  ltr: { writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
  nums: { fontVariant: ['tabular-nums'] },
});
