import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon } from '@/ui';
import { haptic } from '@/ui/haptics';

import { Hint, Shape, Stage, useGameClock } from '../kit';
import type { GameProps } from '../types';
import { makeTrials, paramsFor } from './engine';
import { strings } from './strings';

const PROMPT_SPACE = 64;

export function OddOneGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const trials = useMemo(() => makeTrials(params, seed), [params, seed]);
  const clock = useGameClock(paused);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<{ tapped: number | null } | null>(null);
  const shownAt = useRef(0);
  const stats = useRef({ correct: 0, misses: 0, rts: [] as number[] });
  const cancelLimit = useRef<(() => void) | null>(null);

  const trial = trials[index];

  const advance = () => {
    const next = index + 1;
    if (next >= trials.length) {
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
    setIndex(next);
  };

  useEffect(() => {
    onProgress?.(index, trials.length);
    shownAt.current = clock.elapsed();
    cancelLimit.current = clock.after(params.limitMs, () => {
      stats.current.misses++;
      setFeedback({ tapped: null });
      clock.after(700, advance);
    });
    return () => cancelLimit.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const tap = (i: number) => {
    if (feedback) return;
    cancelLimit.current?.();
    const ok = i === trial.odd;
    if (ok) {
      stats.current.correct++;
      stats.current.rts.push(clock.elapsed() - shownAt.current);
      haptic.success();
    } else haptic.error();
    setFeedback({ tapped: i });
    clock.after(ok ? 300 : 700, advance);
  };

  const side = Math.max(120, Math.min(area.width, area.height - PROMPT_SPACE));
  const cell = Math.floor(side / trial.grid);
  const rows = Array.from({ length: trial.grid }, (_, r) => trial.items.slice(r * trial.grid, (r + 1) * trial.grid));

  return (
    <Stage prompt={feedback && feedback.tapped === null ? <Hint tone="danger">{t('game.timeUp')}</Hint> : s.prompt}>
      <View style={{ width: cell * trial.grid }}>
        {rows.map((row, r) => (
          <View key={r} style={styles.row}>
            {row.map((item, k) => {
              const i = r * trial.grid + k;
              const isOdd = i === trial.odd;
              const reveal = feedback && isOdd;
              const wrong = feedback && feedback.tapped === i && !isOdd;
              return (
                <Pressable
                  key={k}
                  testID={`cell-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.item} ${i + 1}`}
                  onPress={() => tap(i)}
                  style={{ width: cell, height: cell, padding: 3 }}
                >
                  <View
                    style={[
                      styles.tile,
                      {
                        borderRadius: radius.sm,
                        backgroundColor: reveal ? c.successSoft : wrong ? c.dangerSoft : c.surface,
                        borderColor: reveal ? c.success : wrong ? c.danger : c.border,
                      },
                    ]}
                  >
                    <Shape kind={item.kind} color={c.game[item.color]} size={cell - 12} rotation={item.rotation} scale={params.itemScale} />
                    {reveal || wrong ? (
                      <View style={styles.badge}>
                        <Icon name={reveal ? 'checkCircle' : 'xCircle'} size={16} color={reveal ? c.success : c.danger} />
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { flex: 1, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 2, end: 2 },
});
