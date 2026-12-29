import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { fontFamily, useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { Hint, Numpad, Stage, useGameClock, useOnce, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { creditFor, directionPlan, expectedAnswer, makeDigits, nextSpan, paramsFor, showDuration } from './engine';
import { strings } from './strings';

interface Trial {
  index: number;
  span: number;
  digits: number[];
  backwards: boolean;
}

type Phase = 'show' | 'input' | 'feedback';

export function NumberMemoryGame({ level, seed, timeScale, short, paused, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const accent = useGameAccent();
  const { pick, t, rtl } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const plan = useMemo(() => directionPlan(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const makeTrial = (index: number, span: number): Trial => ({ index, span, digits: makeDigits(seed, index, span), backwards: plan[index] });

  const [trial, setTrial] = useState<Trial>(() => makeTrial(0, params.startSpan));
  const [phase, setPhase] = useState<Phase>('show');
  const [visible, setVisible] = useState(-1);
  const [shown, setShown] = useState(0);
  const [typed, setTyped] = useState('');
  const [lastOk, setLastOk] = useState(false);
  const stats = useRef({ correct: 0, credits: [] as number[], maxSpan: 0, backwardsCorrect: 0 });

  // Play the digits of each new trial.
  useEffect(() => {
    onProgress?.(trial.index, params.trials);
    const cancels: (() => void)[] = [];
    let at = params.leadMs;
    trial.digits.forEach((_, k) => {
      cancels.push(
        clock.after(at, () => {
          setVisible(k);
          setShown(k + 1);
        }),
      );
      cancels.push(clock.after(at + params.onMs, () => setVisible(-1)));
      at += params.onMs + params.gapMs;
    });
    cancels.push(clock.after(showDuration(params, trial.span), () => setPhase('input')));
    return () => cancels.forEach((cancel) => cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trial]);

  const expected = expectedAnswer(trial.digits, trial.backwards);

  const submit = () => {
    if (phase !== 'input') return;
    const credit = creditFor(expected, typed);
    const ok = credit === 1;
    const st = stats.current;
    st.credits.push(credit);
    if (ok) {
      st.correct++;
      st.maxSpan = Math.max(st.maxSpan, trial.span);
      if (trial.backwards) st.backwardsCorrect++;
    }
    setLastOk(ok);
    setPhase('feedback');
    const next = trial.index + 1;
    onProgress?.(next, params.trials);
    clock.after(ok ? 700 : 1800, () => {
      if (next >= params.trials) {
        finish({
          correct: st.correct,
          total: params.trials,
          accuracy: st.credits.reduce((a, b) => a + b, 0) / params.trials,
          durationMs: clock.elapsed(),
          details: { maxSpan: st.maxSpan, backwardsCorrect: st.backwardsCorrect },
        });
      } else {
        setTyped('');
        setVisible(-1);
        setShown(0);
        setPhase('show');
        setTrial(makeTrial(next, nextSpan(params, trial.span, ok)));
      }
    });
  };

  const prompt =
    phase === 'feedback' ? (
      <Hint tone={lastOk ? 'success' : 'miss'}>
        {lastOk ? t('game.correct') : interpolate(s.answerWas, { x: expected.join(' ') })}
      </Hint>
    ) : trial.backwards ? (
      <View style={[styles.banner, { backgroundColor: accent.soft, borderRadius: radius.md, gap: space.sm }]}>
        <Icon name="swap" size={20} color={accent.color} physical />
        <Text variant="bodyStrong" color={accent.color} center style={styles.shrink}>
          {phase === 'show' ? s.backwards : s.typeBackwards}
        </Text>
      </View>
    ) : (
      <Text variant="bodyStrong" center>
        {phase === 'show' ? s.forwards : s.typeForwards}
      </Text>
    );

  return (
    <Stage
      prompt={prompt}
      answers={
        <Numpad
          value={phase === 'show' ? '' : typed}
          onChange={setTyped}
          onSubmit={submit}
          maxLength={trial.span + 2}
          disabled={phase !== 'input'}
        />
      }
    >
      {phase === 'show' ? (
        <View style={styles.center}>
          <Text
            testID="nm-digit"
            accessibilityLiveRegion="assertive"
            style={{ fontSize: 88, lineHeight: 110, fontFamily: fontFamily.bold, color: c.text, writingDirection: 'ltr', minWidth: 80, textAlign: 'center' }}
          >
            {visible >= 0 ? String(trial.digits[visible]) : ' '}
          </Text>
          <View style={{ gap: space.xs, flexDirection: rtl ? 'row-reverse' : 'row' }}>
            {trial.digits.map((_, k) => (
              <View key={k} style={[styles.dot, { backgroundColor: k < shown ? c.primary : c.surfaceAlt }]} />
            ))}
          </View>
          {shown === 0 ? <Hint>{t('game.watch')}</Hint> : null}
        </View>
      ) : (
        <Hint>{interpolate(s.digits, { n: trial.span })}</Hint>
      )}
    </Stage>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 12 },
  shrink: { flexShrink: 1 },
  center: { alignItems: 'center', gap: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
