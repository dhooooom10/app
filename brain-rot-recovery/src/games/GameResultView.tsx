import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AchievementId } from '@/core/achievements';
import { CATALOG, timeScaleFor } from '@/core/catalog';
import type { GameId } from '@/core/types';
import { BADGE_ICON, BADGE_TIER } from '@/features/badges';
import { speedShare } from '@/features/resultView';
import { useT, type TKey } from '@/i18n';
import { useApp, type RecordSummary } from '@/state/store';
import { MAX_FONT_SCALE, useTextZoom, useTheme } from '@/theme';
import {
  Button,
  CategoryGlyph,
  FADE_HEIGHT,
  fitRingLines,
  Icon,
  Medal,
  PressableScale,
  ProgressRing,
  Reveal,
  RING_LINE,
  ScrollFade,
  StatStrip,
  Text,
  type IconName,
} from '@/ui';

import { getGame } from './registry';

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
  const { c, space, radius, type } = useTheme();
  const { t, pick } = useT();
  // Short phones (640 px tall) get a smaller ring and tighter rhythm, so the numbers sit above the fixed actions.
  const { height, fontScale } = useWindowDimensions();
  const compact = height < 700;
  const ringGrow = Math.min(1.5, Math.max(1, useTextZoom()));
  const ageGroup = useApp((s) => s.profile.ageGroup);
  const relaxed = useApp((s) => s.settings.relaxedTimers);
  const r = summary.record;
  // The ring grows with the text size, and its figures are sized from the hole so they never cross the ring at 2x.
  const accuracyText = `${Math.round(r.accuracy * 100)}%`;
  const sys = Math.min(fontScale || 1, MAX_FONT_SCALE);
  const ringSize = Math.round((compact ? 112 : 132) * ringGrow);
  const ringStroke = compact ? 10 : 12;
  const [figure, label] = fitRingLines(ringSize, ringStroke, [
    { text: accuracyText, size: Number(type('display').fontSize) * sys, em: 0.68 },
    { text: t('results.accuracy'), size: Number(type('caption').fontSize) * sys, em: 0.56 },
  ]);
  const ring = { size: ringSize, stroke: ringStroke, figure, label };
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
  // One unit style for every duration ("1 min 12 s", not "1:12" beside "14 s").
  const time = seconds >= 60 ? t('common.minSec', { m: Math.floor(seconds / 60), s: seconds % 60 }) : t('common.seconds', { n: seconds });
  const speed = speedShare(r.gameId, r.meanRtMs, timeScaleFor(ageGroup, relaxed));
  const timeSpoken =
    seconds < 60
      ? t('common.secondsSpoken', { count: seconds })
      : seconds % 60 === 0
        ? t('common.minutes', { count: seconds / 60 })
        : t('common.minSecSpoken', { m: t('common.minutes', { count: Math.floor(seconds / 60) }), s: t('common.secondsSpoken', { count: seconds % 60 }) });
  const avgSeconds = r.meanRtMs ? (r.meanRtMs / 1000).toFixed(2) : null;
  const avg = avgSeconds ? t('common.seconds', { n: avgSeconds }) : null;
  // On a short phone a new badge takes the room of the speed explanation, so the badge is seen above the actions.
  const showSpeedNote = !(compact && badges.length > 0);
  const showPrevBest = r.context !== 'assessment' && !summary.isPersonalBest && summary.previousBest !== null;

  const stats = [
    { label: t('results.score'), value: String(r.score) },
    { label: t('results.time'), value: time, accessibilityLabel: `${t('results.time')}: ${timeSpoken}` },
    ...(speed === null && avg && avgSeconds
      ? [{ label: t('results.avgResponse'), value: avg, accessibilityLabel: `${t('results.avgResponse')}: ${t('common.secondsSpoken', { count: avgSeconds })}` }]
      : []),
  ];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]} edges={['top', 'bottom']} testID="game-result">
      <ScrollView style={styles.flex} contentContainerStyle={[styles.content, { padding: space.lg, paddingBottom: space.lg + FADE_HEIGHT, gap: compact ? space.md : space.lg }]}>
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
          <View style={[styles.panel, { backgroundColor: c.surface, borderRadius: radius.lg, padding: compact ? space.md : space.lg, gap: space.md }]}>
            {/* The ring grows with large text (up to 1.5×) and the figure shrinks to fit inside it rather than spill over. */}
            <ProgressRing value={r.accuracy} size={ring.size} stroke={ring.stroke} color={c.skill[skill]} track={c.skillSoft[skill]} testID="result-ring">
              <Text
                variant="display"
                testID="result-accuracy"
                numberOfLines={1}
                allowFontScaling={false}
                style={[styles.nums, { fontSize: ring.figure, lineHeight: Math.round(ring.figure * RING_LINE) }]}
              >
                {accuracyText}
              </Text>
              <Text
                variant="caption"
                muted
                numberOfLines={1}
                allowFontScaling={false}
                testID="result-accuracy-label"
                style={{ fontSize: ring.label, lineHeight: Math.round(ring.label * RING_LINE) }}
              >
                {t('results.accuracy')}
              </Text>
            </ProgressRing>
            {speed !== null && avg ? (
              // Speed is shown as the measured time only. A bar here filled fastest for quick tapping, even when accuracy was low,
              // which is the habit the app helps undo. The scoring itself is unchanged.
              <View style={[styles.speed, { gap: space.xs }]} testID="result-speed">
                <View style={styles.between}>
                  <Text variant="label">{t('results.avgResponse')}</Text>
                  <Text variant="label" style={styles.nums}>
                    {avg}
                  </Text>
                </View>
                {showSpeedNote ? (
                  <Text variant="caption" muted testID="result-speed-note">
                    {t('results.speedNote')}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {/* Points and time sit in the accuracy card, so the figures and their labels are seen together above the actions. */}
            <StatStrip stats={stats} testID="result-stats" inset />
          </View>
        </Reveal>

        {/* Rewards come straight after accuracy, so a new badge is seen without scrolling under the actions. */}
        <Reveal delay={STAGE * 2}>
          <View style={{ gap: space.sm }} testID="result-rewards">
            {/* XP and a new best share one row (it wraps when the words are long). */}
            <View style={[styles.rewardRow, { columnGap: space.lg, rowGap: space.sm }]}>
              <Line icon="sparkles" text={t('results.xpEarned', { n: r.xp })} color={c.accent} inline />
              {summary.isPersonalBest ? <Line icon="trophy" text={t('results.newBest')} color={c.accent} inline /> : null}
            </View>
            {badges.map((b, i) => (
              <View
                key={b}
                style={[
                  styles.badge,
                  { backgroundColor: c.tierSoft[BADGE_TIER[b]], borderRadius: radius.md, padding: space.md, paddingVertical: compact ? space.sm : space.md, gap: space.md },
                ]}
                accessibilityLiveRegion="polite"
                testID={`result-badge-${b}`}
              >
                <Medal tier={BADGE_TIER[b]} icon={BADGE_ICON[b]} earned size={compact ? 44 : 48} unlock delay={STAGE * 2 + 120 + i * 160} />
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

        <Reveal delay={STAGE * 3}>
          <View style={{ gap: space.sm }}>
            {r.context !== 'assessment' ? <Line icon="gauge" text={levelText} color={c.text} /> : null}
            {showPrevBest ? <Line icon="trophy" text={t('results.prevBest', { n: summary.previousBest ?? 0 })} color={c.textMuted} /> : null}
            {breakHint ? <Line icon="coffee" text={t('results.breakHint')} color={c.primary} /> : null}
          </View>
        </Reveal>

        {suggestion ? (
          <Reveal delay={STAGE * 4}>
            <Suggestion gameId={suggestion.gameId} onPress={suggestion.onPress} />
          </Reveal>
        ) : null}
      </ScrollView>

      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md, paddingTop: space.sm, gap: space.sm }}>
        {/* Content scrolling under the fixed actions fades out instead of being cut through a line of text. */}
        <ScrollFade />
        {actions.map((a, i) => {
          const variant = a.variant ?? (i === 0 ? 'primary' : 'secondary');
          return (
            <Button key={a.label} label={a.label} onPress={a.onPress} variant={variant} skill={variant === 'primary' ? skill : undefined} testID={a.testID} />
          );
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
      <View style={[styles.tile, { backgroundColor: c.skillSoft[skill], borderRadius: radius.sm }]}>
        <CategoryGlyph skill={skill} size={22} color={c.skill[skill]} />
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

function Line({ icon, text, color, inline }: { icon: IconName; text: string; color: string; inline?: boolean }) {
  return (
    <View style={[styles.row, inline && styles.shrink]}>
      <Icon name={icon} color={color} size={20} />
      <Text variant="label" color={color} style={inline ? styles.shrink : styles.flex}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center' },
  caption: { flexDirection: 'row', alignItems: 'center' },
  panel: { alignItems: 'center' },
  speed: { alignSelf: 'stretch' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  nums: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rewardRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  badge: { flexDirection: 'row', alignItems: 'center' },
  suggestion: { flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, minHeight: 64 },
  tile: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
