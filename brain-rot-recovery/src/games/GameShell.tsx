import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { AchievementId } from '@/core/achievements';
import { CATALOG, timeScaleFor } from '@/core/catalog';
import { toLocalDate } from '@/core/dates';
import { randomSeed } from '@/core/rng';
import type { GameId, GameOutcome, PlayContext } from '@/core/types';
import { useT } from '@/i18n';
import { recordResult, selectDerived, useApp, type RecordSummary } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Button, Card, ConfirmDialog, cue, Icon, Pill, Text } from '@/ui';
import { haptic } from '@/ui/haptics';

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

  // Auto-pause when the app leaves the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setBgPause(s !== 'active'));
    return () => sub.remove();
  }, []);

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
  const skillColor = c.skill[meta.skill];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: c.bg }]} edges={['top', 'bottom']} testID={`game-${gameId}`}>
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
        <View style={styles.titleWrap}>
          <Text variant="label" numberOfLines={1} center>
            {strings.name}
          </Text>
          {phase === 'playing' && progress ? (
            <Text variant="caption" muted center>
              {t('game.progress', { n: progress.done, total: progress.total })}
            </Text>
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

      <View style={[styles.flex, { padding: space.lg, paddingTop: space.sm }]}>
        {/* Distinct keys: each phase mounts its own view. react-native-web only starts
            measuring a view that has onLayout when it mounts, so the play area must
            not reuse the intro or countdown node. */}
        {phase === 'intro' ? (
          <View key="intro" style={[styles.flex, { justifyContent: 'center', gap: space.lg }]}>
            <Card style={{ gap: space.md }}>
              {eyebrow ? (
                <Text variant="caption" muted>
                  {eyebrow}
                </Text>
              ) : null}
              <View style={[styles.introTop, { gap: space.md }]}>
                <View style={[styles.introIcon, { backgroundColor: c.skillSoft[meta.skill], borderRadius: radius.md }]}>
                  <Icon name={mod.icon} color={skillColor} size={28} />
                </View>
                <View style={styles.flex}>
                  <Text variant="title">{strings.name}</Text>
                  <Text variant="caption" color={skillColor}>
                    {t(`skills.${meta.skill}`)}
                  </Text>
                </View>
              </View>
              <Text variant="caption" muted accessibilityRole="header">
                {t('game.howToPlay')}
              </Text>
              <Text variant="bodyStrong">{strings.rule}</Text>
              {mod.Example ? (
                <View style={[styles.example, { backgroundColor: c.surfaceAlt, borderRadius: radius.md, padding: space.md }]}>
                  <mod.Example />
                </View>
              ) : null}
              <View style={[styles.pills, { gap: space.sm }]}>
                {context !== 'assessment' ? <Pill label={t('common.level', { n: level })} icon="gauge" /> : null}
                {meta.speedWeight === 0 ? <Pill label={t('game.noTimer')} icon="hourglass" /> : null}
              </View>
            </Card>
            <Button label={t('game.start')} onPress={start} icon="play" testID="game-start" />
          </View>
        ) : phase === 'countdown' ? (
          <View key="countdown" style={[styles.flex, styles.center]}>
            <Text variant="caption" muted>
              {t('game.getReady')}
            </Text>
            <Text style={{ fontSize: 96, lineHeight: 120, fontFamily: theme.type('display').fontFamily, color: skillColor }}>
              {String(Math.max(1, count))}
            </Text>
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
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  iconBtn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, alignItems: 'center' },
  introTop: { flexDirection: 'row', alignItems: 'center' },
  introIcon: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  example: { alignItems: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap' },
});
