import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { AchievementId } from '@/core/achievements';
import { CATALOG, timeScaleFor } from '@/core/catalog';
import type { GameId } from '@/core/types';
import { BADGE_ICON, BADGE_TIER } from '@/features/badges';
import { speedShare } from '@/features/resultView';
import { useT, type TKey } from '@/i18n';
import { useApp, type RecordSummary } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, CategoryGlyph, Icon, Medal, PressableScale, ProgressBar, ProgressRing, Reveal, StatStrip, Text, type IconName } from '@/ui';

import { getGame } from './registry';

const FADE = 28;

export interface ResultAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  testID?: string;
}

/** Steps of the staged reveal, in ms after the screen opens. */
const STAGE = 130;

export function GameResultView({
  summary,
  badges,
  actions,
  breakHint,
  heading,
  note,
  suggestion,
}: {
  summary: RecordSummary;
  badges: AchievementId[];
  actions: ResultAction[];
  breakHint?: boolean;
  heading?: string;
  /** One calm line under the title, e.g. when today's training is finished. */
  note?: string;
  /** A next game to offer, e.g. the next slot of today's plan. */
  suggestion?: { gameId: GameId; onPress: () => void };
}) {
  const { c, space, radius } = useTheme();
  const { t, pick } = useT();
  const ageGroup = useApp((s) => s.profile.ageGroup);
  const relaxed = useApp((s) => s.settings.relaxedTimers);
  const r = summary.record;
  const meta = CATALOG[r.gameId];
  const skill = meta.skill;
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
  const speed = speedShare(r.gameId, r.meanRtMs, timeScaleFor(ageGroup, relaxed));
  const avg = r.meanRtMs ? t('common.seconds', { n: (r.meanRtMs / 1000).toFixed(2) }) : null;
  const showPrevBest = r.context !== 'assessment' && !summary.isPersonalBest && summary.previousBest !== null;
  const rewarded = summary.isPersonalBest || badges.length > 0;

  const stats = [
    { label: t('results.score'), value: String(r.score) },
    { label: t('results.time'), value: time },
    ...(speed === null && avg ? [{ label: t('results.avgResponse'), value: avg }] : []),
  ];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]} edges={['top', 'bottom']} testID="game-result">
      <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { padding: space.lg, paddingBottom: space.lg + FADE, gap: space.lg }]}>
        <Reveal>
          <View style={[styles.caption, { gap: space.sm }]}>
            <CategoryGlyph skill={skill} size={18} color={c.skill[skill]} />
            <Text variant="caption" muted>
              {heading ?? name}
            </Text>
          </View>
          <Text variant="title" accessibilityRole="header" style={{ marginTop: space.xs }}>
            {encouragement}
          </Text>
          {note ? (
            <Text variant="body" muted style={{ marginTop: space.xs }}>
              {note}
            </Text>
          ) : null}
        </Reveal>

        <Reveal delay={STAGE}>
          <View style={[styles.panel, { backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md }]}>
            <ProgressRing value={r.accuracy} size={132} stroke={12} color={c.skill[skill]} track={c.skillSoft[skill]}>
              <Text variant="display" testID="result-accuracy" style={styles.nums}>
                {Math.round(r.accuracy * 100)}%
              </Text>
              <Text variant="caption" muted>
                {t('results.accuracy')}
              </Text>
            </ProgressRing>
            {speed !== null ? (
              <View style={[styles.speed, { gap: space.xs }]} testID="result-speed">
                <View style={styles.between}>
                  <Text variant="label">{t('results.speed')}</Text>
                  {avg ? (
                    <Text variant="label" muted style={styles.nums}>
                      {t('results.avgResponse')} {avg}
                    </Text>
                  ) : null}
                </View>
                <ProgressBar value={speed} color={c.skill[skill]} track={c.skillSoft[skill]} />
                <Text variant="caption" muted>
                  {t('results.speedNote')}
                </Text>
              </View>
            ) : null}
          </View>
        </Reveal>

        <Reveal delay={STAGE * 2}>
          <StatStrip stats={stats} testID="result-stats" />
        </Reveal>

        <Reveal delay={STAGE * 3}>
          <View style={{ gap: space.sm }}>
            {r.context !== 'assessment' ? <Line icon="gauge" text={levelText} color={c.text} /> : null}
            {showPrevBest ? <Line icon="trophy" text={t('results.prevBest', { n: summary.previousBest ?? 0 })} color={c.textMuted} /> : null}
            {breakHint ? <Line icon="coffee" text={t('results.breakHint')} color={c.primary} /> : null}
          </View>
        </Reveal>

        <Reveal delay={STAGE * 4}>
          <View style={{ gap: space.sm }} testID="result-rewards">
            <Line icon="sparkles" text={t('results.xpEarned', { n: r.xp })} color={c.accent} />
            {summary.isPersonalBest ? <Line icon="trophy" text={t('results.newBest')} color={c.accent} /> : null}
            {badges.map((b, i) => (
              <View
                key={b}
                style={[styles.badge, { backgroundColor: c.tierSoft[BADGE_TIER[b]], borderRadius: radius.md, padding: space.md, gap: space.md }]}
                accessibilityLiveRegion="polite"
                testID={`result-badge-${b}`}
              >
                <Medal tier={BADGE_TIER[b]} icon={BADGE_ICON[b]} earned size={48} unlock delay={STAGE * 4 + 120 + i * 160} />
                <View style={styles.flex}>
                  <Text variant="caption" color={c.tier[BADGE_TIER[b]]}>
                    {t('results.unlocked')} · {t(`achievements.tiers.${BADGE_TIER[b]}` as TKey)}
                  </Text>
                  <Text variant="bodyStrong">{t(`achievements.items.${b}.title` as TKey)}</Text>
                </View>
              </View>
            ))}
          </View>
        </Reveal>

        {suggestion ? (
          <Reveal delay={STAGE * (rewarded ? 5 : 4)}>
            <Suggestion gameId={suggestion.gameId} onPress={suggestion.onPress} />
          </Reveal>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md, paddingTop: space.sm, gap: space.sm }}>
        {/* Content scrolling under the fixed actions fades out instead of being cut through a line of text. */}
        <View pointerEvents="none" style={styles.fade}>
          <Svg width="100%" height={FADE}>
            <Defs>
              <LinearGradient id="resultFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.bg} stopOpacity={0} />
                <Stop offset="1" stopColor={c.bg} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height={FADE} fill="url(#resultFade)" />
          </Svg>
        </View>
        {actions.map((a, i) => {
          const variant = a.variant ?? (i === 0 ? 'primary' : 'secondary');
          return <Button key={a.label} label={a.label} onPress={a.onPress} variant={variant} skill={variant === 'primary' ? skill : undefined} testID={a.testID} />;
        })}
      </View>
    </SafeAreaView>
  );
}

function Suggestion({ gameId, onPress }: { gameId: GameId; onPress: () => void }) {
  const { c, space, radius } = useTheme();
  const { t, pick } = useT();
  const skill = CATALOG[gameId].skill;
  const name = pick(getGame(gameId).strings).name;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('results.suggestNext')}: ${name}`}
      testID="result-suggestion"
      style={[styles.suggestion, { borderColor: c.border, borderRadius: radius.md, padding: space.md, gap: space.md }]}
    >
      <View style={[styles.tile, { backgroundColor: c.skillBlock[skill], borderRadius: radius.sm }]}>
        <CategoryGlyph skill={skill} size={22} color={c.onSkillBlock} />
      </View>
      <View style={styles.flex}>
        <Text variant="caption" muted>
          {t('results.suggestNext')}
        </Text>
        <Text variant="bodyStrong">{name}</Text>
      </View>
      <Icon name="chevronRight" color={c.textMuted} size={20} />
    </PressableScale>
  );
}

function Line({ icon, text, color }: { icon: IconName; text: string; color: string }) {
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
  content: { flexGrow: 1, justifyContent: 'center' },
  fade: { position: 'absolute', left: 0, right: 0, top: -FADE, height: FADE },
  caption: { flexDirection: 'row', alignItems: 'center' },
  panel: { alignItems: 'center' },
  speed: { alignSelf: 'stretch' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  nums: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { flexDirection: 'row', alignItems: 'center' },
  suggestion: { flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, minHeight: 64 },
  tile: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
