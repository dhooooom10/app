import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { haptic, Icon, Text } from '@/ui';

import { Hint, Shape, Stage, useGameClock, useOnce } from '../kit';
import { describeItem, shapeName } from '../kit/items';
import type { GameProps } from '../types';
import { makeSequence, nextLength, PADS, paramsFor, playbackDuration } from './engine';
import { strings } from './strings';

type Phase = 'watch' | 'input' | 'feedback';

interface Round {
  index: number;
  sequence: number[];
}

const PROMPT_SPACE = 70;

export function SequenceMemoryGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, t, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const makeRound = (index: number, length: number): Round => ({ index, sequence: makeSequence(params, seed, index, length) });

  const [round, setRound] = useState<Round>(() => makeRound(0, params.startLength));
  const [phase, setPhase] = useState<Phase>('watch');
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  const [miss, setMiss] = useState<{ tapped: number; expected: number } | null>(null);
  const stats = useRef({ perfect: 0, credits: [] as number[], longest: 0 });
  const unflash = useRef<(() => void) | null>(null);

  // Play back each new sequence.
  useEffect(() => {
    onProgress?.(round.index, params.rounds);
    const cancels: (() => void)[] = [];
    let at = params.leadMs;
    for (const pad of round.sequence) {
      cancels.push(clock.after(at, () => setLit(pad)));
      cancels.push(clock.after(at + params.onMs, () => setLit(null)));
      at += params.onMs + params.offMs;
    }
    cancels.push(clock.after(playbackDuration(params, round.sequence.length), () => setPhase('input')));
    return () => cancels.forEach((cancel) => cancel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const length = round.sequence.length;

  const endRound = (correctSteps: number) => {
    const perfect = correctSteps === length;
    const st = stats.current;
    st.credits.push(correctSteps / length);
    if (perfect) {
      st.perfect++;
      st.longest = Math.max(st.longest, length);
    }
    setPhase('feedback');
    const next = round.index + 1;
    onProgress?.(next, params.rounds);
    clock.after(perfect ? 800 : 1600, () => {
      if (next >= params.rounds) {
        finish({
          correct: st.perfect,
          total: params.rounds,
          accuracy: st.credits.reduce((a, b) => a + b, 0) / params.rounds,
          durationMs: clock.elapsed(),
          details: { longest: st.longest },
        });
      } else {
        setPhase('watch');
        setPos(0);
        setMiss(null);
        setLit(null);
        setRound(makeRound(next, nextLength(params, length, perfect)));
      }
    });
  };

  const tap = (pad: number) => {
    if (phase !== 'input') return;
    unflash.current?.();
    setLit(pad);
    unflash.current = clock.after(180, () => setLit(null));
    const expected = round.sequence[pos];
    if (pad !== expected) {
      haptic.error();
      setMiss({ tapped: pad, expected });
      endRound(pos);
      return;
    }
    const nextPos = pos + 1;
    setPos(nextPos);
    if (nextPos === length) {
      haptic.success();
      endRound(length);
    }
  };

  const cols = params.cols;
  const rows = Math.ceil(params.pads / cols);
  const gap = space.md;
  const size = Math.floor(
    Math.max(56, Math.min((area.width - gap * (cols - 1)) / cols, (area.height - PROMPT_SPACE - gap * (rows - 1)) / rows, 140)),
  );

  const prompt =
    phase === 'watch' ? (
      <Hint>{t('game.watch')}</Hint>
    ) : phase === 'input' ? (
      <Text variant="bodyStrong" center>
        {s.repeat}
      </Text>
    ) : miss ? (
      <Hint tone="danger">{interpolate(s.gotSteps, { n: pos, total: length })}</Hint>
    ) : (
      <Hint tone="success">{t('game.correct')}</Hint>
    );

  return (
    <Stage
      prompt={
        <View style={{ gap: space.xxs }}>
          {prompt}
          <Hint>{interpolate(s.steps, { n: length })}</Hint>
        </View>
      }
    >
      <View style={[styles.grid, { gap, width: cols * size + (cols - 1) * gap }]}>
        {PADS.slice(0, params.pads).map((pad, i) => {
          const color = pad.color === 'ink' ? c.text : c.game[pad.color];
          const isLit = lit === i;
          const wrong = miss?.tapped === i;
          const right = miss?.expected === i;
          const border = wrong ? c.danger : right ? c.success : isLit ? color : c.border;
          const label = pad.color === 'ink' ? shapeName(lang, pad.shape) : describeItem(lang, { shape: pad.shape, color: pad.color });
          return (
            <Pressable
              key={i}
              testID={`pad-${i}`}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ disabled: phase !== 'input', selected: isLit }}
              onPress={() => tap(i)}
              style={[
                styles.pad,
                {
                  width: size,
                  height: size,
                  borderRadius: radius.lg,
                  borderColor: border,
                  borderWidth: isLit || wrong || right ? 4 : 2,
                  backgroundColor: isLit ? c.surface : c.surfaceAlt,
                },
              ]}
            >
              <View style={{ opacity: isLit ? 1 : phase === 'input' ? 0.8 : 0.35, transform: [{ scale: isLit ? 1.08 : 1 }] }}>
                <Shape kind={pad.shape} color={color} size={size * 0.56} />
              </View>
              {wrong || right ? (
                <View style={styles.badge}>
                  <Icon name={right ? 'checkCircle' : 'xCircle'} size={18} color={right ? c.success : c.danger} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  pad: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 6, end: 6 },
});
