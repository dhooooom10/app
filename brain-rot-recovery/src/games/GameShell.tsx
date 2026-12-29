import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AchievementId } from '@/core/achievements';
import { CATALOG, PACED_GAMES, timeScaleFor } from '@/core/catalog';
import { toLocalDate } from '@/core/dates';
import { randomSeed } from '@/core/rng';
import type { GameId, GameOutcome, PlayContext } from '@/core/types';
import { useT } from '@/i18n';
import { recordResult, selectDerived, useApp, type RecordSummary } from '@/state/store';
import { fontFamily, HIT, SECOND_LINE_AT, useLabelLines, useTextZoom, useTheme } from '@/theme';
import { CONTENT_MAX_WIDTH } from '@/theme/tokens';
import { Button, CategoryGlyph, CategoryPattern, ConfirmDialog, contentWidth, cue, Icon, Pill, Reveal, SegmentRing, Text } from '@/ui';
import { haptic } from '@/ui/haptics';

import { GameSkillContext } from './kit/accent';
import { useOnce } from './kit/useGameClock';
import { getGame } from './registry';
import type { PlayArea } from './types';

export interface ShellProps {
  gameId: GameId;
  level: number;
  context: PlayContext;
  short?: boolean;
  plan?: { date: string; slot: number; size: number } | null;
  /** Shown above the title (e.g. "Task 2 of 5"). */
  eyebrow?: string;
  onComplete: (summary: RecordSummary, newBadges: AchievementId[]) => void;
  onExit: () => void;
}

type Phase = 'intro' | 'countdown' | 'playing' | 'saving';

/**
 * Runs one play-through: intro card → optional countdown → game → scoring & save.
 * Pauses automatically when the app goes to the background; paused time is not counted.
 */
export function GameShell({ gameId, level, context, short = false, plan, eyebrow, onComplete, onExit }: ShellProps) {
  const theme = useTheme();
  const { c, space, radius } = theme;
  // The game name takes a second line from the app's Large size instead of being cut off ("Pattern Recogn…").
  const zoom = useTextZoom();
  const titleLines = useLabelLines();
  // Intro hero: at normal sizes the glyph sits beside the title (84 px kept free for it). From the app's Large size it
  // moves above, so the game name has the hero's full width and long words ("Classification") stay whole.
  const glyphAbove = zoom >= SECOND_LINE_AT - 1e-6;
  const heroInner = contentWidth(useWindowDimensions().width) - 2 * space.lg;
  const heroColumn = glyphAbove ? heroInner : heroInner - HERO_GLYPH_ROOM;
  const titlePad = Math.max(0, (HIT - (theme.type('label').lineHeight ?? 22)) / 2);
  const { t, pick } = useT();
  const mod = getGame(gameId);
  const meta = CATALOG[gameId];
  const strings = pick(mod.strings);
  const ageGroup = useApp((s) => s.profile.ageGroup);
  const relaxed = useApp((s) => s.settings.relaxedTimers);
  const timeScale = timeScaleFor(ageGroup, relaxed);

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [manualPause, setManualPause] = useState(false);
  const [bgPause, setBgPause] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [area, setArea] = useState<PlayArea | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const seed = useMemo(() => randomSeed(), []);
  const paused = phase === 'playing' && (manualPause || bgPause || confirmQuit);

  // Auto-pause when the app leaves the foreground. It stays paused on return until the
  // person taps Resume, so a timed game never restarts before they are looking.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      setBgPause(s !== 'active');
      if (s !== 'active' && phase === 'playing') setManualPause(true);
    });
    return () => sub.remove();
  }, [phase]);

  // 3-2-1 countdown for reaction-sensitive games.
  const countdownTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (phase !== 'countdown') return;
    countdownTimer.current = setTimeout(
      () => {
        if (count <= 1) setPhase('playing');
        else setCount(count - 1);
      },
      theme.reduceMotion ? 600 : 800,
    );
    return () => {
      if (countdownTimer.current) clearTimeout(countdownTimer.current);
    };
  }, [phase, count, theme.reduceMotion]);

  const start = () => {
    haptic.tap();
    cue.category(meta.skill);
    if (mod.countdown) {
      setCount(3);
      setPhase('countdown');
    } else setPhase('playing');
  };

  const finish = useOnce((outcome: GameOutcome) => {
    setPhase('saving');
    const day = toLocalDate(Date.now());
    const before = new Set(
      selectDerived(useApp.getState(), day)
        .achievements.filter((a) => a.unlockedAt !== null)
        .map((a) => a.id),
    );
    const summary = recordResult({ gameId, context, level, outcome, plan });
    const after = selectDerived(useApp.getState(), day).achievements;
    const newBadges = after.filter((a) => a.unlockedAt !== null && !before.has(a.id)).map((a) => a.id);
    // The reward is proportional: a badge or a personal best gets the strongest cue,
    // any finished round gets a soft completion chime.
    if (newBadges.length > 0 || summary.isPersonalBest) cue.achievement();
    else {
      if (summary.record.accuracy >= 0.6) haptic.success();
      cue.complete();
    }
    onComplete(summary, newBadges);
  });

  const onProgress = useCallback((done: number, total: number) => setProgress({ done, total }), []);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (!area || Math.abs(area.width - width) > 1 || Math.abs(area.height - height) > 1) setArea({ width, height });
  };

  const Game = mod.Component;
  const skill = meta.skill;
  const skillColor = c.skill[skill];
  const calm = skill === 'deep';
  // The full how-to is shown the first time; afterwards it is one tap away.
  const playedBefore = useApp((s) => s.results.some((r) => r.gameId === gameId));
  const [howTo, setHowTo] = useState(!playedBefore || context === 'assessment');

  return (
    <GameSkillContext.Provider value={skill}>
      <SafeAreaView style={[styles.flex, styles.column, { backgroundColor: c.bg }]} edges={['top', 'bottom']} testID={`game-${gameId}`}>
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: space.sm }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('game.quit')}
            onPress={() => (phase === 'playing' ? setConfirmQuit(true) : onExit())}
            style={styles.iconBtn}
            hitSlop={8}
            testID="game-quit"
          >
            <Icon name="close" />
          </Pressable>
          {/* The intro's hero already names the game, so the header title starts with the countdown. Its first line
              lines up with the icons, and the counter line below is always laid out (blank until play), so the title
              never moves. */}
          <View style={[styles.titleWrap, { paddingTop: titlePad }]}>
            {phase !== 'intro' ? (
              <>
                <View style={[styles.titleRow, { gap: space.xs }]}>
                  <CategoryGlyph skill={skill} size={16} color={skillColor} stroke={2} />
                  <Text variant="label" numberOfLines={titleLines} style={styles.shrink} testID="game-header-title">
                    {strings.name}
                  </Text>
                </View>
                {phase === 'playing' && progress ? (
                  <Text variant="caption" muted center testID="game-counter">
                    {t('game.progress', { n: progress.done, total: progress.total })}
                  </Text>
                ) : (
                  <Text variant="caption" center accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="game-counter-space">
                    {'\u00a0'}
                  </Text>
                )}
              </>
            ) : null}
          </View>
          {phase === 'playing' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('game.pause')}
              onPress={() => setManualPause(true)}
              style={styles.iconBtn}
              hitSlop={8}
              testID="game-pause"
            >
              <Icon name="pause" />
            </Pressable>
          ) : (
            <View style={styles.iconBtn} />
          )}
        </View>
        {phase === 'playing' && progress ? <RoundTrack done={progress.done} total={progress.total} color={skillColor} /> : null}

        <View style={[styles.flex, { padding: space.lg, paddingTop: space.sm }]}>
          {/* Distinct keys: each phase mounts its own view. react-native-web only starts
              measuring a view that has onLayout when it mounts, so the play area must
              not reuse the intro or countdown node. */}
          {phase === 'intro' ? (
            <ScrollView key="intro" style={styles.flex} contentContainerStyle={[styles.introScroll, { gap: space.lg }]} showsVerticalScrollIndicator={false}>
              {/* Category identity: colour, pattern, glyph. */}
              <Reveal>
                <View style={[styles.hero, { backgroundColor: c.skillBlock[skill], borderRadius: radius.xl, padding: space.lg, gap: space.xs }]}>
                  <CategoryPattern skill={skill} color={c.onSkillBlock} opacity={0.12} />
                  <View style={glyphAbove ? styles.heroGlyphAbove : styles.heroGlyph} accessible={false} testID="game-intro-glyph">
                    <CategoryGlyph skill={skill} size={glyphAbove ? 56 : 72} color={c.onSkillBlock} stroke={1.6} />
                  </View>
                  {eyebrow ? (
                    <Text variant="caption" color={c.onSkillBlock} style={{ fontFamily: fontFamily.semibold, marginEnd: glyphAbove ? 0 : HERO_GLYPH_ROOM }}>
                      {eyebrow}
                    </Text>
                  ) : null}
                  <Text
                    variant="title"
                    color={c.onSkillBlock}
                    accessibilityRole="header"
                    column={heroColumn}
                    style={{ marginEnd: glyphAbove ? 0 : HERO_GLYPH_ROOM }}
                    testID="game-intro-title"
                  >
                    {strings.name}
                  </Text>
                  <Text variant="label" color={c.onSkillBlock}>
                    {t(`skills.${skill}`)}
                  </Text>
                </View>
              </Reveal>

              {howTo ? (
                <View style={{ gap: space.sm }}>
                  <View style={[styles.row, { gap: space.sm, minHeight: HIT }]}>
                    <Text variant="caption" muted accessibilityRole="header" style={styles.flex}>
                      {t('game.howToPlay')}
                    </Text>
                    {playedBefore && context !== 'assessment' ? (
                      <Pressable
                        onPress={() => setHowTo(false)}
                        accessibilityRole="button"
                        accessibilityLabel={`${t('game.hideHowTo')}: ${t('game.howToPlay')}`}
                        style={[styles.center, { minHeight: HIT, minWidth: HIT, paddingHorizontal: space.sm }]}
                        testID="game-howto-hide"
                      >
                        <Text variant="caption" color={skillColor}>
                          {t('game.hideHowTo')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <Reveal delay={120}>
                    <Text variant="bodyStrong">{strings.rule}</Text>
                  </Reveal>
                  {mod.Example ? (
                    <Reveal delay={360}>
                      <View
                        style={[styles.example, { backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, minHeight: 120 }]}
                        accessibilityLabel={t('game.example')}
                      >
                        {!calm ? <CategoryPattern skill={skill} color={skillColor} opacity={0.08} /> : null}
                        <mod.Example />
                      </View>
                    </Reveal>
                  ) : null}
                </View>
              ) : (
                <Pressable
                  onPress={() => setHowTo(true)}
                  accessibilityRole="button"
                  testID="game-howto"
                  style={[styles.row, { gap: space.md, minHeight: HIT, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, paddingHorizontal: space.md }]}
                >
                  <Icon name="info" size={20} color={skillColor} />
                  <Text variant="label" style={styles.flex}>
                    {t('game.howToPlay')}
                  </Text>
                  <Icon name="plus" size={20} color={c.textMuted} />
                </Pressable>
              )}

              <Reveal delay={howTo ? 520 : 120}>
                <View style={[styles.pills, { gap: space.sm }]}>
                  {context !== 'assessment' ? <Pill label={t('common.level', { n: level })} icon="gauge" /> : null}
                  {/* "No timer" only where the player sets the pace; a paced game that ignores speed says just that. */}
                  {meta.speedWeight === 0 ? (
                    <Pill label={t(PACED_GAMES.has(gameId) ? 'game.speedFree' : 'game.noTimer')} icon="hourglass" testID="intro-timing" />
                  ) : relaxed ? (
                    <Pill label={t('game.relaxedOn')} icon="hourglass" testID="intro-timing" />
                  ) : null}
                </View>
              </Reveal>
            </ScrollView>
          ) : phase === 'countdown' ? (
            <View key="countdown" style={[styles.flex, styles.center, { gap: space.lg }]} accessibilityLiveRegion="polite">
              <Text variant="label" muted>
                {t('game.getReady')}
              </Text>
              <SegmentRing
                size={168}
                stroke={10}
                gapDeg={10}
                segments={[3, 2, 1].map((n) => ({ color: skillColor, pending: c.track, done: count <= n }))}
                accessibilityLabel={t('game.countdownLabel', { n: Math.max(1, count) })}
              >
                <Reveal key={count} rise={0} duration={theme.dur(250)}>
                  <Text style={{ fontSize: 72, lineHeight: 88, fontFamily: theme.type('display').fontFamily, color: c.text, fontVariant: ['tabular-nums'] }}>
                    {String(Math.max(1, count))}
                  </Text>
                </Reveal>
              </SegmentRing>
            </View>
          ) : (
            <View key="play" style={styles.flex} onLayout={onLayout} testID="play-area">
              {area ? (
                <Game
                  level={level}
                  seed={seed}
                  timeScale={timeScale}
                  short={short}
                  paused={paused}
                  reduceMotion={theme.reduceMotion}
                  area={area}
                  onFinish={finish}
                  onProgress={onProgress}
                />
              ) : null}
              {paused && !confirmQuit ? (
                <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: c.bg, gap: space.md }]} testID="pause-overlay">
                  <Icon name="pause" size={40} color={c.textMuted} />
                  <Text variant="title">{t('game.paused')}</Text>
                  <Text muted center>
                    {t('game.pausedBody')}
                  </Text>
                  <Button
                    label={t('game.resume')}
                    icon="play"
                    skill={skill}
                    onPress={() => {
                      setManualPause(false);
                      setBgPause(false);
                    }}
                    testID="game-resume"
                  />
                </View>
              ) : null}
            </View>
          )}
        </View>

        {phase === 'intro' ? (
          <View style={{ paddingHorizontal: space.lg, paddingBottom: space.md }}>
            <Button label={t('game.start')} onPress={start} icon="play" skill={skill} testID="game-start" />
          </View>
        ) : null}

        <ConfirmDialog
          visible={confirmQuit}
          title={t('game.quitTitle')}
          body={t('game.quitBody')}
          confirmLabel={t('game.quit')}
          cancelLabel={t('game.keepPlaying')}
          destructive
          onConfirm={() => {
            setConfirmQuit(false);
            onExit();
          }}
          onCancel={() => setConfirmQuit(false)}
        />
      </SafeAreaView>
    </GameSkillContext.Provider>
  );
}

/** Progress through the rounds: one short segment per round when they fit, a bar otherwise. */
function RoundTrack({ done, total, color }: { done: number; total: number; color: string }) {
  const { c, space } = useTheme();
  if (total <= 0) return null;
  const segmented = total <= 24;
  return (
    <View
      style={[styles.track, { paddingHorizontal: space.lg, gap: segmented ? 3 : 0 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="round-track"
    >
      {segmented ? (
        // Rounds still to play sit on the progress-track colour, as in every other progress bar: surfaceAlt was close to
        // the play background and the dashes nearly disappeared.
        Array.from({ length: total }, (_, i) => (
          <View key={i} testID={`round-seg-${i}`} style={[styles.seg, { backgroundColor: i < done ? color : c.track }]} />
        ))
      ) : (
        <View style={[styles.seg, { backgroundColor: c.track }]}>
          <View style={{ width: `${Math.min(100, (done / total) * 100)}%`, height: '100%', borderRadius: 2, backgroundColor: color }} />
        </View>
      )}
    </View>
  );
}

/** Room kept beside the intro title for the 72 px glyph (glyph and its 12 px gap). */
const HERO_GLYPH_ROOM = 84;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', maxWidth: '100%' },
  shrink: { flexShrink: 1 },
  // Top-anchored: the hero stays where it is when "How to play" opens or closes, and on a returning visit.
  introScroll: { flexGrow: 1, justifyContent: 'flex-start', paddingVertical: 8 },
  hero: { overflow: 'hidden', minHeight: 132, justifyContent: 'flex-end' },
  heroGlyph: { position: 'absolute', top: 16, end: 16, opacity: 0.35 },
  heroGlyphAbove: { alignSelf: 'flex-end', opacity: 0.35, marginBottom: 8 },
  track: { flexDirection: 'row', height: 4, marginBottom: 4 },
  seg: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 56 },
  iconBtn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, alignItems: 'center' },
  example: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pills: { flexDirection: 'row', flexWrap: 'wrap' },
});
