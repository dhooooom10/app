import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, Text } from '@/ui';

import { ChoiceButton, Hint, Shape, Stage, useGameClock, type ChoiceState, useGameAccent } from '../kit';
import type { GameProps } from '../types';
import { makeTrials, paramsFor, type Sym } from './engine';
import { strings } from './strings';

export function SymbolMatchGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const accent = useGameAccent();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ choice: boolean | null; ok: boolean } | null>(null);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, misses: 0, rts: [] as number[] });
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
        details: { misses: stats.current.misses },
      });
      return;
    }
    setFeedback(null);
    setIndex(n);
  };

  useEffect(() => {
    onProgress?.(index, trials.length);
    shownAt.current = clock.elapsed();
    cancelLimit.current = clock.after(params.limitMs, () => {
      stats.current.misses++;
      setFeedback({ choice: null, ok: false });
      clock.after(900, advance);
    });
    return () => cancelLimit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const choose = (same: boolean) => {
    if (feedback) return;
    cancelLimit.current?.();
    const ok = same === trial.same;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
    }
    setFeedback({ choice: same, ok });
    // After a mistake the difference stays visible a little longer.
    clock.after(ok ? 250 : 1000, advance);
  };

  const stateOf = (same: boolean): ChoiceState => {
    if (!feedback) return 'idle';
    if (same === trial.same) return 'correct';
    if (same === feedback.choice) return 'wrong';
    return 'dim';
  };

  const size = Math.max(30, Math.min(52, Math.floor((area.width - 48) / params.count) - 6));
  const showDiff = feedback !== null && !trial.same && !feedback.ok;

  const row = (syms: Sym[], label: string, id: string) => (
    <View
      testID={id}
      accessible
      accessibilityLabel={label}
      style={[styles.row, { backgroundColor: c.surface, borderColor: c.border, borderRadius: radius.md, padding: space.sm, gap: 6 }]}
    >
      {syms.map((sym, i) => (
        <View key={i} style={[styles.sym, { borderColor: showDiff && trial.changed.includes(i) ? accent.color : 'transparent', borderRadius: radius.sm }]}>
          <Shape kind={sym.kind} color={c.game[sym.color]} size={size} rotation={sym.rotation} scale={sym.kind === 'ring' ? 0.72 : 0.8} />
        </View>
      ))}
    </View>
  );

  return (
    <Stage
      prompt={s.prompt}
      answers={
        <View style={[styles.answers, { gap: space.sm }]}>
          {([true, false] as const).map((same) => (
            <ChoiceButton key={String(same)} testID={same ? 'ans-same' : 'ans-diff'} onPress={() => choose(same)} state={stateOf(same)} style={styles.flex}>
              <View style={[styles.answer, { gap: 8 }]}>
                <Icon name={same ? 'copy' : 'split'} />
                <Text variant="heading">{same ? t('game.same') : t('game.different')}</Text>
              </View>
            </ChoiceButton>
          ))}
        </View>
      }
    >
      <View style={{ gap: space.md, alignItems: 'center' }}>
        {row(trial.top, s.top, 'sym-top')}
        {row(trial.bottom, s.bottom, 'sym-bottom')}
        {feedback && feedback.choice === null ? <Hint tone="miss">{t('game.timeUp')}</Hint> : <View style={{ height: 22 }} />}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', borderWidth: 1, alignItems: 'center' },
  sym: { borderWidth: 2, padding: 1 },
  answers: { flexDirection: 'row' },
  answer: { flexDirection: 'row', alignItems: 'center' },
});
