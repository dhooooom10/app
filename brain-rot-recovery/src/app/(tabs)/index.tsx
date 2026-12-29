import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { headlineFor } from '@/content/messages';
import { minutesOn } from '@/core/analytics';
import { CATALOG } from '@/core/catalog';
import { evaluateDaily, evaluateWeekly, type ChallengeStatus } from '@/core/challenges';
import { isUnlocked } from '@/core/entitlements';
import { BONUS_XP } from '@/core/levels';
import { planProgress } from '@/core/plan';
import { GAME_IDS, SKILLS } from '@/core/types';
import { featuredGame, type Featured } from '@/features/featured';
import { useDerived, useToday } from '@/features/hooks';
import { challengeText } from '@/features/labels';
import { BADGE_ICON, BADGE_TIER } from '@/features/badges';
import { getGame, isRegistered } from '@/games/registry';
import { useT, type Translator } from '@/i18n';
import { currentLevel, ensurePlan, entitlements, useApp } from '@/state/store';
import { fontFamily, HIT, MAX_FONT_SCALE, useLabelLines, useTextZoom, useTheme } from '@/theme';
import {
  BrandWordmark,
  Button,
  CategoryGlyph,
  CategoryTile,
  contentWidth,
  fitRingLines,
  haptic,
  Icon,
  Medal,
  ProgressBar,
  RING_LINE,
  Screen,
  SectionTitle,
  SegmentRing,
  StatStrip,
  Text,
} from '@/ui';

export default function TodayScreen() {
  const { t, pick, lang } = useT();
  const { c, space, radius, type } = useTheme();
  const day = useToday();
  const d = useDerived(day);
  const plan = useApp((s) => s.plans[day]);
  const results = useApp((s) => s.results);
  const focusSessions = useApp((s) => s.focusSessions);
  const name = useApp((s) => s.profile.displayName);
  const goal = useApp((s) => s.profile.goal);
  const goalMinutes = useApp((s) => s.settings.dailyGoalMinutes);
  const assessmentPending = useApp((s) => !s.profile.assessmentDone);
  const premiumActive = useApp((s) => s.premiumActive);

  useEffect(() => {
    if (!plan) ensurePlan(day);
  }, [plan, day]);

  const prog = plan ? planProgress(plan, results) : null;
  const ringText = `${prog?.completed ?? 0}/${prog?.total ?? 0}`;
  const minutesToday = minutesOn(results, day);
  const daily = evaluateDaily(day, results);
  const weekly = evaluateWeekly(day, results, focusSessions);
  const hour = new Date().getHours();
  const greeting = t(hour < 12 ? 'home.morning' : hour < 18 ? 'home.afternoon' : 'home.evening');
  const planDone = !!prog && prog.next === null;
  // Under 380 px the ring gives the headline more room, so it wraps less.
  const { width, height, fontScale } = useWindowDimensions();
  const narrow = width < 380;
  // From 1.4x text the ring moves above the headline and grows with the text: beside it, the text column was too
  // narrow for long words at large sizes ("wherev / er"). Its figure is sized from the ring's hole.
  const zoom = useTextZoom();
  const stacked = zoom >= HERO_STACK_AT;
  const ringBase = narrow ? 108 : 124;
  // On a short phone (under 700 px) the stacked ring keeps its size, the greeting sits beside it and the minutes line
  // (also on the training screen) is left out, so Start training stays above the fold (round 15, P3-1).
  const compact = stacked && height < 700;
  const ringSize = stacked && !compact ? Math.round(ringBase * Math.min(1.5, zoom)) : ringBase;
  // Beside the ring, the headline has the content width less the ring and the gap between them.
  const heroColumn = stacked ? contentWidth(width) : contentWidth(width) - ringSize - space.xl;
  const labelLines = useLabelLines();
  const ringStroke = narrow ? 12 : 13;
  const [ringFigure] = fitRingLines(ringSize, ringStroke, [
    { text: ringText, size: Number(type('number').fontSize) * Math.min(fontScale || 1, MAX_FONT_SCALE), em: 0.66 },
  ]);
  const headline = headlineFor(day, planDone ? 'done' : prog && prog.completed > 0 ? 'going' : 'start', lang);
  const leftSeconds = plan && prog ? plan.slots.reduce((a, s, i) => (prog.done[i] ? a : a + CATALOG[s.gameId].estSeconds), 0) : 0;

  const available = useMemo(() => {
    const ent = entitlements({ ...useApp.getState(), premiumActive });
    return GAME_IDS.filter((id) => isRegistered(id) && isUnlocked(id, ent));
  }, [premiumActive]);
  const featured = featuredGame(day, daily, plan, prog, results, goal, available);

  const lastBadge = d.achievements.filter((a) => a.unlockedAt !== null).sort((a, b) => (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0))[0];

  const openSlot = (i: number) => {
    if (!plan) return;
    router.push({ pathname: '/game/[id]', params: { id: plan.slots[i].gameId, context: 'training', slot: String(i) } });
  };

  const greetingText = (
    <Text variant="caption" muted numberOfLines={labelLines} testID="today-greeting">
      {name ? t('home.greetingNamed', { greeting, name }) : greeting}
    </Text>
  );
  const ring = (
    <SegmentRing
      size={ringSize}
      stroke={ringStroke}
      testID="today-ring"
      // Exercises not done yet sit on a neutral track: dimmed category tones read muddy on the dark navy.
      // The next exercise shows a thin line of its category colour, so 0/4 reads as ready to start, not empty.
      segments={(plan?.slots ?? []).map((s, i) => ({ color: c.skill[s.skill], pending: c.trackStrong, done: prog?.done[i] ?? false, next: prog?.next === i }))}
      accessibilityLabel={prog ? t('home.ringLabel', { done: prog.completed, total: prog.total }) : undefined}
    >
      {planDone ? (
        <Icon name="check" size={40} color={c.primary} />
      ) : (
        // Done out of total, so an untouched day reads as "0/5" to start, not as a bare zero.
        <Text
          variant="number"
          allowFontScaling={false}
          style={{ writingDirection: 'ltr', fontSize: ringFigure, lineHeight: Math.round(ringFigure * RING_LINE) }}
          importantForAccessibility="no"
          accessibilityElementsHidden
          testID="today-ring-figure"
        >
          {ringText}
        </Text>
      )}
    </SegmentRing>
  );

  return (
    <Screen edges={['top']} testID="screen-today">
      {/* Top bar: wordmark and profile. */}
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <BrandWordmark />
        </View>
        <Pressable
          onPress={() => {
            haptic.tap();
            router.push('/profile');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('home.profile')}
          style={{ width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
            {name ? <Text variant="bodyStrong">{name.trim().charAt(0).toUpperCase()}</Text> : <Icon name="user" size={20} color={c.textMuted} />}
          </View>
        </Pressable>
      </View>

      {/* Hero: the ring closes as today's exercises are done, one segment per exercise in its category colour. */}
      <View style={[stacked ? styles.stack : styles.row, { gap: stacked ? space.lg : space.xl, marginTop: space.sm }]} testID="today-plan">
        {compact ? (
          <View style={[styles.row, { gap: space.lg }]} testID="today-ring-row">
            {ring}
            <View style={styles.flex}>{greetingText}</View>
          </View>
        ) : (
          ring
        )}
        <View style={[stacked ? null : styles.flex, { gap: space.xs }]} testID="today-hero-text">
          {compact ? null : greetingText}
          <Text variant="title" accessibilityRole="header" column={heroColumn} testID="today-headline">
            {headline}
          </Text>
          {prog && !planDone && !compact ? (
            <Text variant="caption" muted testID="today-minutes">
              {t('home.minutesLeft', { count: Math.max(1, Math.round(leftSeconds / 60)) })}
            </Text>
          ) : null}
        </View>
      </View>

      {prog && !planDone ? (
        // Side by side while both labels fit on one line; otherwise (English at 360 px, large text) the secondary button
        // wraps to a full-width line under the main one instead of squeezing "Start training" onto two lines.
        <View style={[styles.row, { gap: space.sm, flexWrap: 'wrap' }]} testID="today-actions">
          <Button
            label={prog.completed === 0 ? t('home.startTraining') : t('home.continueTraining')}
            icon="play"
            onPress={() => openSlot(prog.next as number)}
            style={{ flexGrow: 1, minWidth: '55%' }}
            testID="today-start"
          />
          <Button label={t('home.viewPlan')} variant="secondary" onPress={() => router.push('/training')} style={{ flexGrow: 1 }} testID="today-view-plan" />
        </View>
      ) : planDone ? (
        <View style={[styles.row, { gap: space.md, backgroundColor: c.primarySoft, borderRadius: radius.lg, padding: space.lg }]} accessibilityLiveRegion="polite">
          <Icon name="coffee" color={c.primary} />
          <Text variant="label" style={{ flex: 1 }}>
            {t('home.planDoneBody')}
          </Text>
          <Button label={t('home.viewPlan')} variant="ghost" size="md" onPress={() => router.push('/training')} testID="today-view-plan" />
        </View>
      ) : null}

      {minutesToday >= goalMinutes && !planDone ? (
        <View style={[styles.row, { gap: space.sm }]}>
          <Icon name="coffee" size={18} color={c.textMuted} />
          <Text variant="caption" muted style={{ flex: 1 }}>
            {t('home.goalReached')}
          </Text>
        </View>
      ) : null}

      {assessmentPending ? (
        <Pressable
          onPress={() => router.push('/assessment')}
          accessibilityRole="button"
          accessibilityLabel={t('profile.takeCheckin')}
          testID="today-checkin"
          style={[styles.row, { gap: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, padding: space.md, minHeight: HIT }]}
        >
          <Icon name="gauge" color={c.primary} />
          <View style={{ flex: 1 }}>
            <Text variant="label">{t('profile.takeCheckin')}</Text>
            <Text variant="caption" muted>
              {t('home.checkinBody')}
            </Text>
          </View>
          <Icon name="chevronRight" color={c.textMuted} />
        </Pressable>
      ) : null}

      {/* Today's challenge: one game in a quiet card. Hidden before the first session, so a new user has one path to start. */}
      {featured && results.length > 0 ? <ChallengeBlock featured={featured} status={daily} t={t} pick={pick} onStart={() => (featured.slot !== null ? openSlot(featured.slot) : router.push({ pathname: '/game/[id]', params: { id: featured.gameId, context: 'free' } }))} /> : null}

      {/* Train by skill. */}
      <SectionTitle>{t('home.trainBySkill')}</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg }} style={{ marginHorizontal: -space.lg }}>
        {SKILLS.map((s) => (
          <CategoryTile key={s} skill={s} label={t(`skills.${s}`)} shortLabel={t(`skillsShort.${s}`)} onPress={() => router.push({ pathname: '/games', params: { skill: s } })} testID={`today-skill-${s}`} />
        ))}
      </ScrollView>

      {/* Compact progress. */}
      <StatStrip
        testID="today-stats"
        stats={[
          { value: String(d.level.level), label: t('home.statLevel') },
          // No "0 days in a row": the streak only appears once there is one.
          ...(d.streak.current > 0 ? [{ value: String(d.streak.current), label: t('home.statStreak', { count: d.streak.current }) }] : []),
          { value: d.xp.total.toLocaleString('en-US'), label: t('home.statXp') },
          {
            value: lastBadge ? t(`achievements.items.${lastBadge.id}.title`) : t('home.noBadge'),
            label: t('home.lastBadge'),
            lead: lastBadge ? <Medal tier={BADGE_TIER[lastBadge.id]} icon={BADGE_ICON[lastBadge.id]} earned size={32} /> : <BadgeDot />,
            wide: true,
          },
        ]}
      />

      {/* This week. */}
      <SectionTitle>{t('home.weeklyChallenges')}</SectionTitle>
      <View style={{ gap: space.lg }}>
        {weekly.map((w) => (
          <WeeklyRow key={w.id} status={w} reward={BONUS_XP.weeklyChallenge} t={t} />
        ))}
      </View>

      {/* A calm way out of the game area. */}
      <Pressable
        onPress={() => router.push('/warmup')}
        accessibilityRole="button"
        accessibilityLabel={`${t('home.wellnessTitle')}. ${t('home.wellnessBody')}`}
        testID="today-warmup"
        style={[styles.row, { gap: space.md, backgroundColor: c.wellnessSoft, borderRadius: radius.lg, padding: space.lg, marginTop: space.sm }]}
      >
        <Svg width={40} height={40} accessible={false}>
          <Circle cx={20} cy={20} r={18} fill="none" stroke={c.wellness} strokeWidth={1.5} opacity={0.5} />
          <Circle cx={20} cy={20} r={11} fill={c.wellness} opacity={0.35} />
        </Svg>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{t('home.wellnessTitle')}</Text>
          <Text variant="caption" muted>
            {t('home.wellnessBody')}
          </Text>
        </View>
        <Icon name="chevronRight" color={c.textMuted} />
      </Pressable>

      {d.streak.atRisk ? (
        <Text variant="caption" muted center>
          {t('home.restDayOk')}
        </Text>
      ) : null}
      <Text variant="caption" muted center>
        {t('common.disclaimer')}
      </Text>
    </Screen>
  );
}

function ChallengeBlock({
  featured,
  status,
  t,
  pick,
  onStart,
}: {
  featured: Featured;
  status: ChallengeStatus;
  t: Translator['t'];
  pick: Translator['pick'];
  onStart: () => void;
}) {
  const { c, space, radius } = useTheme();
  const name = pick(getGame(featured.gameId).strings).name;
  const minutes = Math.max(1, Math.round(CATALOG[featured.gameId].estSeconds / 60));
  const level = currentLevel(featured.gameId);
  const meta = `${t(`skills.${featured.skill}`)} · ${t('home.duration', { count: minutes })} · ${t('common.level', { n: level })}`;
  if (status.done) {
    // Done: finished work steps right back, to a compact neutral row like the check-in row (no tint, no button, a
    // success check), so "Start training" stays the one focal point. It names the challenge that was met, not the
    // suggested game: any game can meet it, so naming the suggestion would claim a play that may not have happened.
    const rule = challengeText(status, t);
    return (
      <View
        testID="today-challenge"
        accessible
        accessibilityLabel={`${t('home.dailyChallenge')}: ${rule}. ${t('home.challengeDone')}`}
        style={{
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: c.border,
          paddingHorizontal: space.md,
          paddingVertical: space.sm,
          minHeight: HIT,
          gap: space.md,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <Icon name="check" size={22} color={c.success} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="caption" muted>
            {t('home.dailyChallenge')} · {t('home.challengeDone')}
          </Text>
          <Text variant="label">{rule}</Text>
        </View>
      </View>
    );
  }
  // Not done: a quiet surface card (category colour only in the glyph tile) with a secondary
  // button, so it never outweighs "Start training" above it.
  return (
    <View
      testID="today-challenge"
      style={{
        backgroundColor: c.surface,
        borderColor: c.border,
        borderWidth: 1,
        borderRadius: radius.xl,
        padding: space.lg,
        gap: space.xs,
      }}
    >
      <View style={[styles.corner, { backgroundColor: c.skillSoft[featured.skill] }]} accessible={false}>
        <CategoryGlyph skill={featured.skill} size={26} color={c.skill[featured.skill]} />
      </View>
      <Text variant="caption" muted style={{ fontFamily: fontFamily.semibold, marginEnd: 64 }}>
        {t('home.dailyChallenge')}
      </Text>
      <Text variant="heading" accessibilityRole="header" style={{ marginEnd: 64 }}>
        {name}
      </Text>
      <Text variant="caption" muted style={{ marginEnd: 64 }}>
        {challengeText(status, t)}
      </Text>
      <Text variant="caption" muted>
        {meta}
      </Text>
      <View style={[styles.row, { gap: space.md, marginTop: space.sm }]}>
        <Button label={t('common.start')} icon="play" variant="secondary" size="md" onPress={onStart} testID="today-challenge-start" />
        <Text variant="label" color={c.accent}>
          {t('challenges.reward', { n: BONUS_XP.dailyChallenge })}
        </Text>
      </View>
    </View>
  );
}

/** No badge yet: the empty medal outline the achievements screen uses for a locked badge. */
function BadgeDot() {
  return <Medal tier="bronze" icon="award" earned={false} size={32} />;
}

function WeeklyRow({ status, reward, t }: { status: ChallengeStatus; reward: number; t: Translator['t'] }) {
  const { c, space } = useTheme();
  const text = challengeText(status, t);
  return (
    <View style={{ gap: space.sm }} accessible accessibilityLabel={`${text}, ${Math.min(status.current, status.target)}/${status.target}`}>
      <View style={[styles.row, { gap: space.sm }]}>
        <Icon name={status.done ? 'checkCircle' : 'calendar'} size={20} color={status.done ? c.success : c.textMuted} />
        <Text variant="label" style={{ flex: 1 }}>
          {text}
        </Text>
        <Text variant="caption" color={status.done ? c.success : c.textMuted}>
          {status.done ? t('challenges.completed') : t('challenges.reward', { n: reward })}
        </Text>
      </View>
      {status.target > 1 ? (
        <View style={[styles.row, { gap: space.sm }]}>
          <View style={{ flex: 1 }}>
            <ProgressBar value={status.current / status.target} color={status.done ? c.success : c.accent} height={6} />
          </View>
          <Text variant="caption" muted style={{ writingDirection: 'ltr', fontVariant: ['tabular-nums'] }}>{`${Math.min(status.current, status.target)}/${status.target}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Text zoom (in-app size times system size) from which the Today ring sits above the headline. */
export const HERO_STACK_AT = 1.4;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stack: { alignItems: 'flex-start' },
  flex: { flex: 1 },
  corner: { position: 'absolute', end: 16, top: 16, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
