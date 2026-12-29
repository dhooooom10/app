import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { fixedColors, useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { ChoiceButton, Hint, Shape, useGameClock, type ChoiceState } from '../kit';
import type { GameProps } from '../types';
import { flankerDir, makeTrials, paramsFor, rotationOf, type Dir, type Distractor } from './engine';
import { strings } from './strings';

const ANSWER_ROW = 88;
const native = Platform.OS !== 'web';

function Notice({ text, now, bottom, reduceMotion }: { text: string; now: string; bottom: boolean; reduceMotion: boolean }) {
  const { c, radius, space } = useTheme();
  const [v] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) return;
    const a = Animated.timing(v, { toValue: 1, duration: 220, useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [v, reduceMotion]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [bottom ? 60 : -60, 0] });
  return (
    <Animated.View
      style={[
        styles.notice,
        bottom ? { bottom: ANSWER_ROW + space.sm } : { top: 0 },
        { borderRadius: radius.md, backgroundColor: c.surface, borderColor: c.border, opacity: v, transform: [{ translateY }] },
      ]}
    >
      <View style={[styles.noticeIcon, { backgroundColor: c.game.red }]}>
        <Icon name="bell" size={16} color={fixedColors.white} />
      </View>
      <Text variant="bodyStrong" style={styles.flex} numberOfLines={1}>
        {text}
      </Text>
      <Text variant="caption" muted>
        {now}
      </Text>
    </Animated.View>
  );
}

/**
 * A pop-up shape that pulses to pull the eye away from the arrows. It used to blink
 * every 360 ms (≈2.8 times a second, close to the photosensitivity limit); it now
 * breathes slowly and never fades below MIN_PULSE_OPACITY. See theme/flashSafety.
 */
export const BLINK = { halfCycleMs: 650, dimOpacity: 0.5 } as const;

function Blinker({ corner, color, paused, reduceMotion }: { corner: number; color: string; paused: boolean; reduceMotion: boolean }) {
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (paused || reduceMotion) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: BLINK.dimOpacity, duration: BLINK.halfCycleMs, easing: ease, useNativeDriver: native }),
        Animated.timing(v, { toValue: 1, duration: BLINK.halfCycleMs, easing: ease, useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, paused, reduceMotion]);
  const pos = [
    { top: 56, left: 4 },
    { top: 56, right: 4 },
    { bottom: ANSWER_ROW + 70, left: 4 },
    { bottom: ANSWER_ROW + 70, right: 4 },
  ][corner];
  return (
    <Animated.View style={[styles.blinker, pos, { opacity: v }]}>
      <Shape kind={corner % 2 ? 'star' : 'heart'} color={color} size={40} />
    </Animated.View>
  );
}

export function DistractionGame({ level, seed, timeScale, short, paused, reduceMotion, area, onFinish, onProgress }: GameProps) {
  const { c, space } = useTheme();
  const { pick, t, rtl } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'fix' | 'stim' | 'feedback'>('fix');
  const [feedback, setFeedback] = useState<{ choice: Dir | null; ok: boolean } | null>(null);
  const [active, setActive] = useState<{ id: number; d: Distractor }[]>([]);
  const shownAt = useRef(0);
  const nextId = useRef(1);
  const stats = useRef({ correct: 0, misses: 0, distractors: 0, rts: [] as number[] });
  const cancelLimit = useRef<(() => void) | null>(null);

  const trial = trials[index];

  const advance = () => {
    const n = index + 1;
    if (n >= trials.length) {
      onFinish({
        correct: stats.current.correct,
        total: trials.length,
        durationMs: clock.elapsed(),
        reactionTimesMs: stats.current.rts,
        details: { misses: stats.current.misses, distractors: stats.current.distractors },
      });
      return;
    }
    setFeedback(null);
    setPhase('fix');
    setIndex(n);
  };

  useEffect(() => {
    onProgress?.(index, trials.length);
    for (const d of trial.distractors) {
      clock.after(params.gapMs + d.atMs, () => {
        const id = nextId.current++;
        stats.current.distractors++;
        setActive((a) => [...a, { id, d }]);
        clock.after(d.kind === 'notice' ? params.noticeMs : params.blinkMs, () => setActive((a) => a.filter((x) => x.id !== id)));
      });
    }
    const cancelFix = clock.after(params.gapMs, () => {
      shownAt.current = clock.elapsed();
      setPhase('stim');
      cancelLimit.current = clock.after(params.limitMs, () => {
        stats.current.misses++;
        setFeedback({ choice: null, ok: false });
        setPhase('feedback');
        clock.after(500, advance);
      });
    });
    return () => {
      cancelFix();
      cancelLimit.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const choose = (d: Dir) => {
    if (phase !== 'stim') return;
    cancelLimit.current?.();
    const ok = d === trial.center;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
    }
    setFeedback({ choice: d, ok });
    setPhase('feedback');
    clock.after(ok ? 250 : 500, advance);
  };

  const stateOf = (d: Dir): ChoiceState => {
    if (!feedback) return 'idle';
    if (d === trial.center) return 'correct';
    if (d === feedback.choice) return 'wrong';
    return 'dim';
  };

  const size = Math.max(36, Math.min(60, Math.floor((area.width - 40) / 5.5)));
  const flank = flankerDir(trial);
  const arrows = [flank, flank, trial.center, flank, flank];

  return (
    <View style={styles.flex}>
      <View style={[styles.flex, styles.center, { gap: space.lg }]}>
        <Text variant="bodyStrong" center>
          {s.prompt}
        </Text>
        <View style={[styles.arrows, { height: size + 8 }]} testID="flanker-row">
          {phase === 'fix' ? (
            <Text variant="title" muted>
              +
            </Text>
          ) : (
            // Arrows mean physical directions: always laid out left-to-right.
            <View style={[styles.arrowsRow, { flexDirection: rtl ? 'row-reverse' : 'row', gap: 4 }]}>
              {arrows.map((d, i) => (
                <Shape key={i} kind="arrow" color={i === 2 ? c.text : c.textMuted} size={size} rotation={rotationOf(d)} />
              ))}
            </View>
          )}
        </View>
        {feedback && feedback.choice === null ? <Hint tone="miss">{t('game.timeUp')}</Hint> : <View style={{ height: 22 }} />}
      </View>
      <View style={{ height: ANSWER_ROW, flexDirection: rtl ? 'row-reverse' : 'row', gap: space.sm }}>
        {(['left', 'right'] as const).map((d) => (
          <ChoiceButton key={d} testID={`resp-${d}`} onPress={() => choose(d)} state={stateOf(d)} accessibilityLabel={t(`game.${d}`)} style={styles.flex}>
            <View style={[styles.answer, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              {d === 'left' ? <Icon name="arrowLeft" physical /> : null}
              <Text variant="heading">{t(`game.${d}`)}</Text>
              {d === 'right' ? <Icon name="arrowRight" physical /> : null}
            </View>
          </ChoiceButton>
        ))}
      </View>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {active.map(({ id, d }) =>
          d.kind === 'notice' ? (
            <Notice key={id} text={s.notices[d.text]} now={s.now} bottom={d.slot === 1} reduceMotion={reduceMotion} />
          ) : (
            <Blinker key={id} corner={d.slot} color={c.game[d.color]} paused={paused} reduceMotion={reduceMotion} />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  arrows: { alignItems: 'center', justifyContent: 'center' },
  arrowsRow: { alignItems: 'center' },
  answer: { alignItems: 'center', gap: 8 },
  notice: {
    position: 'absolute',
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderWidth: 1,
    shadowColor: fixedColors.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  noticeIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  blinker: { position: 'absolute' },
});
