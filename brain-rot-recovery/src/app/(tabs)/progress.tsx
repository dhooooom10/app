import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';

import { comparePeriods, mostImproved, SCORE_WINDOW, series, weakPoints, type Period } from '@/core/analytics';
import { SKILLS } from '@/core/types';
import { useDerived, useToday } from '@/features/hooks';
import { bucketLabel } from '@/features/labels';
import { getGame, isRegistered } from '@/games/registry';
import { useT } from '@/i18n';
import { useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { BarChart, Button, Card, CategoryGlyph, EmptyState, Icon, LineChart, Screen, SectionTitle, Segmented, StatStrip, Text } from '@/ui';

const BUCKETS: Record<Period, number> = { day: 7, week: 8, month: 6 };

/** Five empty skill columns, one per skill: each fills from real results once there are some. */
function EmptySkillsArt() {
  const { c } = useTheme();
  const { rtl } = useT();
  const W = 30;
  const GAP = 12;
  const H = 64;
  // SVG coordinates are physical: list the skills in reading order.
  const order = rtl ? [...SKILLS].reverse() : SKILLS;
  return (
    <Svg width={SKILLS.length * W + (SKILLS.length - 1) * GAP} height={H}>
      {order.map((s, i) => {
        const x = i * (W + GAP);
        return (
          <G key={s}>
            <Rect x={x + 1} y={1} width={W - 2} height={H - 2} rx={8} fill="none" stroke={c.skill[s]} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="4 4" />
            <Rect x={x + 5} y={H - 13} width={W - 10} height={8} rx={4} fill={c.skill[s]} />
          </G>
        );
      })}
    </Svg>
  );
}

/** Progress dashboard. Every number comes from stored results; no data → we say so. */
export default function ProgressScreen() {
  const { t, pick, lang } = useT();
  const { c, space } = useTheme();
  const day = useToday();
  const d = useDerived(day);
  const results = useApp((s) => s.results);
  const [period, setPeriod] = useState<Period>('day');

  const buckets = useMemo(() => series(results, period, BUCKETS[period], day), [results, period, day]);
  const cmp = useMemo(() => comparePeriods(results, period, day), [results, period, day]);
  const improved = useMemo(() => mostImproved(results), [results]);
  // Most improved needs 4 plays of one game: say so only when that is the reason the list is empty.
  const hasRepeatPlays = useMemo(() => {
    const plays = new Map<string, number>();
    for (const r of results) if (r.context !== 'assessment') plays.set(r.gameId, (plays.get(r.gameId) ?? 0) + 1);
    return [...plays.values()].some((n) => n >= 4);
  }, [results]);
  const weak = useMemo(() => weakPoints(d.scores, day), [d.scores, day]);
  // The score uses each skill's most recent results, so that is what we report.
  const scored = SKILLS.reduce((a, s) => a + Math.min(d.scores[s].samples, SCORE_WINDOW), 0);

  if (results.length === 0) {
    return (
      <Screen edges={['top']} testID="screen-progress">
        <Text variant="title" accessibilityRole="header">
          {t('progress.title')}
        </Text>
        <EmptyState
          art={<EmptySkillsArt />}
          title={t('progress.emptyTitle')}
          body={t('progress.emptyBody')}
          action={<Button label={t('home.startTraining')} icon="play" onPress={() => router.push('/training')} />}
        />
      </Screen>
    );
  }

  const deltaText = (n: number | null) => (n === null ? t('progress.compareNone') : n > 0 ? t('progress.up', { n }) : n < 0 ? t('progress.down', { n: -n }) : t('progress.flat'));

  return (
    <Screen edges={['top']} testID="screen-progress">
      <Text variant="title" accessibilityRole="header">
        {t('progress.title')}
      </Text>

      {/* Overall score */}
      <Card tone="primary" style={{ gap: space.sm }} testID="progress-overall">
        <Text variant="label">{t('progress.overall')}</Text>
        {/* The number alone: "out of 1000" made a typical score look nearly empty. The hint keeps the scale honest. */}
        <Text variant="display" color={c.primary} style={{ writingDirection: 'ltr', alignSelf: 'flex-start' }}>
          {d.overall === null ? '—' : String(d.overall)}
        </Text>
        <Text variant="caption" muted>
          {t('progress.overallHint')} {t('progress.basedOn', { count: scored })}
        </Text>
      </Card>

      {/* Skills */}
      <SectionTitle>{t('progress.skills')}</SectionTitle>
      <Card style={{ gap: space.lg }}>
        {SKILLS.map((s) => {
          const sc = d.scores[s];
          const delta = sc.score !== null && sc.baseline !== null ? sc.score - sc.baseline : null;
          const rose = delta !== null && delta > 0;
          // Change from the starting point, not a bar on 0-1000: a drop is stated as a neutral fact, never as a minus.
          const change =
            sc.score === null
              ? t('progress.reasonUntrained')
              : delta === null
                ? t('progress.noBaseline')
                : delta > 0
                  ? t('progress.aboveBaseline', { n: delta })
                  : delta === 0
                    ? t('progress.atBaseline')
                    : t('progress.belowBaseline', { start: sc.baseline ?? 0 });
          return (
            <View
              key={s}
              style={[styles.row, { gap: space.md }]}
              accessible
              accessibilityLabel={`${t(`skills.${s}`)}: ${sc.score ?? t('common.noData')}. ${change}`}
              testID={`skill-${s}`}
            >
              <View style={[styles.glyph, { backgroundColor: c.skillSoft[s] }]}>
                <CategoryGlyph skill={s} size={22} color={c.skill[s]} stroke={2} />
              </View>
              <View style={{ flex: 1, gap: space.xxs }}>
                <Text variant="label">{t(`skills.${s}`)}</Text>
                <View style={[styles.row, { gap: space.xs }]}>
                  {rose ? <Icon name="trendUp" size={16} color={c.success} /> : null}
                  <Text variant="caption" color={rose ? c.success : c.textMuted} style={{ flexShrink: 1 }}>
                    {change}
                  </Text>
                </View>
              </View>
              <Text variant="number" color={sc.score === null ? c.textMuted : c.skill[s]} style={{ writingDirection: 'ltr' }}>
                {sc.score === null ? '—' : String(sc.score)}
              </Text>
            </View>
          );
        })}
        {SKILLS.some((s) => {
          const { score, baseline } = d.scores[s];
          return score !== null && baseline !== null && score < baseline;
        }) ? (
          <Text variant="caption" muted>
            {t('progress.dayToDay')}
          </Text>
        ) : null}
      </Card>

      {/* Charts */}
      <Segmented
        options={[
          { value: 'day', label: t('progress.day') },
          { value: 'week', label: t('progress.week') },
          { value: 'month', label: t('progress.month') },
        ]}
        value={period}
        onChange={setPeriod}
        testID="progress-period"
      />
      <Card style={{ gap: space.md }}>
        <Text variant="label">{t('progress.activity')}</Text>
        <BarChart
          title={t('progress.activity')}
          data={buckets.map((b) => ({ label: bucketLabel(b.start, period, lang), value: b.minutes, spoken: t('common.minutesShort', { n: Math.round(b.minutes) }) }))}
          format={(m) => (m < 1 ? '<1' : String(Math.round(m)))}
          testID="chart-minutes"
        />
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="label">{t('progress.performance')}</Text>
        {/* One dot over empty gridlines says nothing; the line appears once there are two points. */}
        {buckets.filter((b) => b.avgIndex !== null).length >= 2 ? (
          <LineChart
            title={t('progress.performance')}
            data={buckets.map((b) => ({ label: bucketLabel(b.start, period, lang), value: b.avgIndex }))}
            testID="chart-performance"
          />
        ) : (
          <Text variant="caption" muted testID="chart-performance-waiting">
            {t('progress.lineNeedsMore')}
          </Text>
        )}
      </Card>
      <Card style={{ gap: space.sm }} testID="progress-compare">
        <Text variant="label">{t('progress.compare')}</Text>
        <View style={[styles.row, { gap: space.sm }]}>
          <Icon name={cmp.delta === null || cmp.delta === 0 ? 'minus' : cmp.delta > 0 ? 'trendUp' : 'trendDown'} color={cmp.delta && cmp.delta > 0 ? c.success : c.textMuted} />
          <Text variant="bodyStrong">{deltaText(cmp.delta === null ? null : Math.round(cmp.delta))}</Text>
        </View>
        <Text variant="caption" muted>
          {t('progress.sessionsCompare', { now: cmp.current.sessions, before: cmp.previous.sessions })}
        </Text>
      </Card>

      {/* Most improved */}
      <SectionTitle>{t('progress.mostImproved')}</SectionTitle>
      <Card style={{ gap: space.md }}>
        {improved.length === 0 ? (
          <Text variant="caption" muted testID="most-improved-empty">
            {t(hasRepeatPlays ? 'progress.mostImprovedNone' : 'progress.mostImprovedEmpty')}
          </Text>
        ) : (
          improved.map((imp) => (
            <View key={imp.gameId} style={[styles.row, { gap: space.md }]}>
              <Icon name="trendUp" color={c.success} />
              <Text variant="label" style={{ flex: 1 }}>
                {isRegistered(imp.gameId) ? pick(getGame(imp.gameId).strings).name : imp.gameId}
              </Text>
              <Text variant="caption" muted style={{ writingDirection: 'ltr' }}>
                {`${imp.from} → ${imp.to}`}
              </Text>
              <Text variant="label" color={c.success}>
                {t('progress.improvedBy', { n: imp.delta })}
              </Text>
            </View>
          ))
        )}
      </Card>

      {/* Weak points */}
      {weak.length ? (
        <>
          <SectionTitle>{t('progress.weakPoints')}</SectionTitle>
          <Card style={{ gap: space.md }}>
            {weak.map((w) => (
              <View key={w.skill} style={[styles.row, { gap: space.md }]}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.skill[w.skill] }} />
                <Text variant="label" style={{ flex: 1 }}>
                  {t(`skills.${w.skill}`)}
                </Text>
                <Text variant="caption" muted>
                  {t(w.reason === 'untrained' ? 'progress.reasonUntrained' : w.reason === 'stale' ? 'progress.reasonStale' : 'progress.reasonLowest')}
                </Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {/* Totals */}
      <SectionTitle>{t('progress.totals')}</SectionTitle>
      <StatStrip
        testID="progress-totals"
        stats={[
          { value: String(d.totalGames), label: t('progress.totalGames') },
          { value: String(Math.round(d.totalMinutes)), label: t('progress.totalMinutes') },
          { value: String(d.streak.longest), label: t('progress.bestStreak') },
        ]}
      />
      <Button label={t('progress.achievements')} icon="trophy" variant="secondary" onPress={() => router.push('/achievements')} testID="progress-achievements" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  glyph: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
