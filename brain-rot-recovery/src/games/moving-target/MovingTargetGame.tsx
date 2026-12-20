import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { CategoryPattern, Icon } from '@/ui';
import { cue } from '@/ui/feedback';
import { haptic } from '@/ui/haptics';

import { Hint, useGameClock } from '../kit';
import type { GameProps } from '../types';
import { makeRounds, movementMs, paramsFor, type Point } from './engine';
import { strings } from './strings';

type Phase = 'show' | 'move' | 'select' | 'reveal';
const PROMPT_SPACE = 48;

export function MovingTargetGame({ level, seed, timeScale, short, paused, reduceMotion, area, onFinish, onProgress }: GameProps) {
  const { c, radius } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale, reduceMotion), [level, short, timeScale, reduceMotion]);
  const rounds = useMemo(() => makeRounds(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const ballSize = Math.max(48, Math.min(64, Math.floor(area.width / 6)));
  const arenaW = area.width;
  const arenaH = Math.max(ballSize * 5, area.height - PROMPT_SPACE);
  const toPx = (p: Point) => ({ x: p.x * (arenaW - ballSize), y: p.y * (arenaH - ballSize) });

  const [xy] = useState(() => Array.from({ length: params.balls }, () => new Animated.ValueXY()));
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const needsRestart = useRef(false);

  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState<Phase>('show');
  const [selected, setSelected] = useState<number[]>([]);
  const stats = useRef({ correct: 0, total: 0 });

  const round = rounds[index];

  const place = (k: number) => round.path[k].forEach((p, b) => xy[b].setValue(toPx(p)));

  const next = () => {
    const n = index + 1;
    if (n >= rounds.length) {
      onFinish({ correct: stats.current.correct, total: stats.current.total, durationMs: clock.elapsed() });
      return;
    }
    setSelected([]);
    setPhase('show');
    setIndex(n);
  };

  const startMoving = () => {
    setPhase('move');
    const steps = round.path.slice(1);
    const a = Animated.parallel(
      xy.map((v, b) =>
        Animated.sequence(
          steps.map((pts) =>
            Animated.timing(v, {
              toValue: toPx(pts[b]),
              duration: params.segMs,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: Platform.OS !== 'web',
            }),
          ),
        ),
      ),
    );
    anim.current = a;
    a.start();
    // The game clock (not the animation callback) decides when movement ends, so pausing is exact.
    clock.after(movementMs(params) + 60, () => {
      a.stop();
      place(round.path.length - 1);
      setPhase('select');
    });
  };

  // (Re)start a round from its highlight phase.
  useEffect(() => {
    onProgress?.(index, rounds.length);
    place(0);
    clock.after(params.highlightMs, startMoving);
    return () => {
      anim.current?.stop();
      clock.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, run]);

  // Pausing during highlight or movement restarts the round on resume: positions can't be frozen fairly.
  useEffect(() => {
    if (paused && (phase === 'show' || phase === 'move')) {
      anim.current?.stop();
      needsRestart.current = true;
    } else if (!paused && needsRestart.current) {
      needsRestart.current = false;
      setSelected([]);
      setPhase('show');
      setRun((r) => r + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  const tap = (b: number) => {
    if (phase !== 'select') return;
    haptic.tap();
    const isSel = selected.includes(b);
    const nextSel = isSel ? selected.filter((x) => x !== b) : [...selected, b];
    setSelected(nextSel);
    if (nextSel.length === round.targets.length) {
      const ok = nextSel.filter((x) => round.targets.includes(x)).length;
      stats.current.correct += ok;
      stats.current.total += round.targets.length;
      if (ok === round.targets.length) cue.correct();
      else cue.wrong();
      setPhase('reveal');
      clock.after(1500, next);
    }
  };

  const correctNow = selected.filter((x) => round.targets.includes(x)).length;
  const prompt =
    phase === 'show' ? s.remember(round.targets.length) : phase === 'move' ? t('game.watch') : phase === 'select' ? s.select(round.targets.length) : s.result(correctNow, round.targets.length);

  return (
    <View style={styles.flex}>
      <View style={{ height: PROMPT_SPACE, justifyContent: 'center' }}>
        <Hint tone={phase === 'show' ? 'primary' : phase === 'reveal' ? (correctNow === round.targets.length ? 'success' : 'miss') : 'muted'}>{prompt}</Hint>
      </View>
      {/* Ball positions are physical coordinates: the arena is always laid out left-to-right,
          otherwise native RTL turns `left: 0` into the right edge and balls drift outside. */}
      <View style={{ width: arenaW, height: arenaH, borderRadius: radius.md, backgroundColor: c.surfaceAlt, direction: 'ltr', overflow: 'hidden' }} testID="mt-arena">
        <CategoryPattern skill="focus" color={c.skill.focus} opacity={0.07} />
        {xy.map((v, b) => {
          const isTarget = round.targets.includes(b);
          const isSel = selected.includes(b);
          const highlight = phase === 'show' && isTarget;
          let fill = c.game.blue;
          let ring = 'transparent';
          let icon: 'target' | 'checkCircle' | 'xCircle' | null = null;
          if (highlight) {
            fill = c.game.orange;
            ring = c.text;
            icon = 'target';
          } else if (phase === 'select' && isSel) {
            ring = c.text;
          } else if (phase === 'reveal') {
            if (isSel && isTarget) [fill, icon] = [c.success, 'checkCircle'];
            else if (isSel) [fill, icon] = [c.miss, 'xCircle'];
            else if (isTarget) ring = c.game.orange;
          }
          return (
            <Animated.View key={b} style={[styles.ball, { width: ballSize, height: ballSize, transform: v.getTranslateTransform() }]}>
              <Pressable
                testID={`ball-${b}`}
                accessibilityRole="button"
                accessibilityLabel={`${s.ball} ${b + 1}`}
                accessibilityState={{ selected: isSel, disabled: phase !== 'select' }}
                disabled={phase !== 'select'}
                onPress={() => tap(b)}
                style={[styles.hit, { borderRadius: ballSize / 2, borderColor: ring, backgroundColor: fill }]}
              >
                {icon ? <Icon name={icon} size={ballSize * 0.45} color={c.onPrimary} /> : null}
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ball: { position: 'absolute', top: 0, left: 0 },
  hit: { flex: 1, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
});
