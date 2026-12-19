import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AchievementId } from '@/core/achievements';
import { CATALOG } from '@/core/catalog';
import { useT, type TKey } from '@/i18n';
import type { RecordSummary } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, Icon, ProgressRing, Text } from '@/ui';

import { getGame } from './registry';

export interface ResultAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  testID?: string;
}

export function GameResultView({
  summary,
  badges,
  actions,
  breakHint,
  heading,
}: {
  summary: RecordSummary;
  badges: AchievementId[];
  actions: ResultAction[];
  breakHint?: boolean;
  heading?: string;
}) {
  const { c, space, radius } = useTheme();
  const { t, pick } = useT();
  const r = summary.record;
  const meta = CATALOG[r.gameId];
  const name = pick(getGame(r.gameId).strings).name;
  const encouragement = r.accuracy >= 0.85 ? t('results.great') : r.accuracy >= 0.6 ? t('results.good') : t('results.keepGoing');
  const levelText =
    summary.levelAfter > summary.levelBefore
      ? t('results.levelUp', { n: summary.levelAfter })
      : summary.levelAfter < summary.levelBefore
        ? t('results.levelDown', { n: summary.levelAfter })
        : t('results.levelSame', { n: summary.levelAfter });
  const seconds = Math.round(r.durationMs / 1000);
  const time = seconds >= 60 ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : t('common.seconds', { n: seconds });

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]} edges={['top', 'bottom']} testID="game-result">
      <View style={[styles.flex, { padding: space.lg, gap: space.lg, justifyContent: 'center' }]}>
        <View style={{ alignItems: 'center', gap: space.xs }}>
          <Text variant="caption" muted>
            {heading ?? name}
          </Text>
          <Text variant="title" center accessibilityRole="header">
            {encouragement}
          </Text>
        </View>

        <Card style={{ alignItems: 'center', gap: space.md }}>
          <ProgressRing value={r.accuracy} size={132} stroke={12} color={c.skill[meta.skill]}>
            <Text variant="display" testID="result-accuracy">
              {Math.round(r.accuracy * 100)}%
            </Text>
            <Text variant="caption" muted>
              {t('results.accuracy')}
            </Text>
          </ProgressRing>
          <View style={[styles.stats, { gap: space.sm }]}>
            <Stat label={t('results.score')} value={String(r.score)} />
            <Stat label={t('results.time')} value={time} />
            {r.meanRtMs ? <Stat label={t('results.avgResponse')} value={`${(r.meanRtMs / 1000).toFixed(2)} s`} /> : null}
          </View>
        </Card>

        <View style={{ gap: space.sm }}>
          {r.context !== 'assessment' ? (
            <Row icon="gauge" text={levelText} color={c.text} />
          ) : null}
          <Row icon="sparkles" text={t('results.xpEarned', { n: r.xp })} color={c.accent} />
          {summary.isPersonalBest ? <Row icon="trophy" text={t('results.newBest')} color={c.accent} /> : null}
          {badges.map((b) => (
            <View
              key={b}
              style={[styles.badge, { backgroundColor: c.accentSoft, borderRadius: radius.md, padding: space.md, gap: space.md }]}
              accessibilityLiveRegion="polite"
            >
              <Icon name="award" color={c.accent} />
              <View style={styles.flex}>
                <Text variant="caption" color={c.accent}>
                  {t('results.unlocked')}
                </Text>
                <Text variant="bodyStrong">{t(`achievements.items.${b}.title` as TKey)}</Text>
              </View>
            </View>
          ))}
          {breakHint ? <Row icon="coffee" text={t('results.breakHint')} color={c.primary} /> : null}
        </View>

        <View style={{ gap: space.sm }}>
          {actions.map((a, i) => (
            <Button key={a.label} label={a.label} onPress={a.onPress} variant={a.variant ?? (i === 0 ? 'primary' : 'secondary')} testID={a.testID} />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const { c, radius, space } = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: c.surfaceAlt, borderRadius: radius.md, padding: space.sm }]}>
      <Text variant="heading" center style={{ writingDirection: 'ltr' }}>
        {value}
      </Text>
      <Text variant="caption" muted center>
        {label}
      </Text>
    </View>
  );
}

function Row({ icon, text, color }: { icon: 'gauge' | 'sparkles' | 'trophy' | 'coffee'; text: string; color: string }) {
  return (
    <View style={styles.row}>
      <Icon name={icon} color={color} size={20} />
      <Text variant="label" color={color} style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stats: { flexDirection: 'row', alignSelf: 'stretch' },
  stat: { flex: 1, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { flexDirection: 'row', alignItems: 'center' },
});
