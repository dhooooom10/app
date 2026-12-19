import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { haptic, Icon, Text } from '@/ui';

import { Hint, Stage, useGameClock, useOnce } from '../kit';
import type { GameProps } from '../types';
import { makeRounds, paramsFor, scoreRound } from './engine';
import { strings } from './strings';

type Phase = 'lead' | 'flash' | 'input' | 'feedback';

const PROMPT_SPACE = 80;

export function SpatialMemoryGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, t } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const rounds = useMemo(() => makeRounds(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('lead');
  const [picked, setPicked] = useState<number[]>([]);
  const stats = useRef({ hits: 0, falseAlarms: 0 });

  const target = rounds[index];

  useEffect(() => {
    onProgress?.(index, rounds.length);
    const a = clock.after(params.leadMs, () => setPhase('flash'));
    const b = clock.after(params.leadMs + params.flashMs, () => setPhase('input'));
    return () => {
      a();
      b();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const tap = (cell: number) => {
    if (phase !== 'input') return;
    if (picked.includes(cell)) {
      setPicked(picked.filter((p) => p !== cell));
      return;
    }
    const next = [...picked, cell];
    setPicked(next);
    if (next.length < target.length) return;

    const { hits, falseAlarms } = scoreRound(target, next);
    const st = stats.current;
    st.hits += hits;
    st.falseAlarms += falseAlarms;
    if (falseAlarms) haptic.error();
    else haptic.success();
    setPhase('feedback');
    onProgress?.(index + 1, rounds.length);
    clock.after(1300, () => {
      if (index + 1 >= rounds.length) {
        finish({
          correct: st.hits,
          total: params.cells * rounds.length,
          durationMs: clock.elapsed(),
          details: { falseAlarms: st.falseAlarms },
        });
      } else {
        setPicked([]);
        setPhase('lead');
        setIndex(index + 1);
      }
    });
  };

  const g = params.grid;
  const gap = g >= 6 ? space.xs : space.sm;
  const size = Math.floor(
    Math.max(44, Math.min(92, (area.width - gap * (g - 1)) / g, (area.height - PROMPT_SPACE - gap * (g - 1)) / g)),
  );
  const isTarget = (i: number) => target.includes(i);
  const result = phase === 'feedback' ? scoreRound(target, picked) : null;

  const prompt =
    phase === 'lead' ? (
      <Hint>{t('game.watch')}</Hint>
    ) : phase === 'flash' ? (
      <Text variant="bodyStrong" center>
        {s.remember}
      </Text>
    ) : result ? (
      <Hint tone={result.falseAlarms ? 'primary' : 'success'}>{interpolate(s.found, { n: result.hits, total: target.length })}</Hint>
    ) : (
      <View>
        <Text variant="bodyStrong" center>
          {s.tapCells}
        </Text>
        <Hint>{interpolate(s.picked, { n: picked.length, total: target.length })}</Hint>
      </View>
    );

  return (
    <Stage prompt={prompt}>
      <View style={{ gap }}>
        {Array.from({ length: g }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row', gap }}>
            {Array.from({ length: g }, (_, col) => {
              const i = r * g + col;
              const lit = phase === 'flash' && isTarget(i);
              const chosen = picked.includes(i);
              let bg = c.surfaceAlt;
              let border = c.border;
              let badge: 'check' | 'x' | null = null;
              if (lit) {
                bg = c.primary;
                border = c.primary;
              } else if (phase === 'input' && chosen) {
                bg = c.primarySoft;
                border = c.primary;
              } else if (phase === 'feedback') {
                if (chosen && isTarget(i)) {
                  bg = c.successSoft;
                  border = c.success;
                  badge = 'check';
                } else if (chosen) {
                  bg = c.dangerSoft;
                  border = c.danger;
                  badge = 'x';
                } else if (isTarget(i)) {
                  border = c.primary; // a lit square that was missed
                }
              }
              return (
                <Pressable
                  key={col}
                  testID={`cell-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={interpolate(s.cell, { row: r + 1, col: col + 1 }) + (lit ? `, ${s.lit}` : '')}
                  accessibilityState={{ selected: chosen, disabled: phase !== 'input' }}
                  onPress={() => tap(i)}
                  style={[styles.cell, { width: size, height: size, borderRadius: radius.sm, backgroundColor: bg, borderColor: border }]}
                >
                  {badge ? <Icon name={badge === 'check' ? 'check' : 'close'} size={size * 0.4} color={badge === 'check' ? c.success : c.danger} /> : null}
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
  cell: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
