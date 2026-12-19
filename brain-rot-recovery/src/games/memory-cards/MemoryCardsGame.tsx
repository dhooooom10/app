import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { haptic, Icon, Text } from '@/ui';

import { Hint, Shape, Stage, useGameClock, useOnce } from '../kit';
import type { GameProps } from '../types';
import { accuracyFor, closeOpen, flip, makeDeck, newBoard, pairsFound, paramsFor } from './engine';
import { describeItem } from '../kit/items';
import { strings } from './strings';

const PROMPT_SPACE = 64;

export function MemoryCardsGame({ level, seed, timeScale, short, paused, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, t, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const deck = useMemo(() => makeDeck(params, seed), [params, seed]);
  const clock = useGameClock(paused);
  const finish = useOnce(onFinish);

  const [board, setBoard] = useState(() => newBoard(deck.length));
  const [preview, setPreview] = useState(params.previewMs !== null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    onProgress?.(0, params.pairs);
    if (params.previewMs !== null) clock.after(params.previewMs, () => setPreview(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (i: number) => {
    if (preview || locked) return;
    const { board: next, result } = flip(deck, board, i);
    if (result === 'ignored') return;
    setBoard(next);
    if (result === 'match') {
      haptic.success();
      const found = pairsFound(next);
      onProgress?.(found, params.pairs);
      if (found === params.pairs) {
        setLocked(true);
        const durationMs = clock.elapsed();
        clock.after(500, () =>
          finish({
            correct: params.pairs,
            total: next.moves,
            attempts: next.flips,
            accuracy: accuracyFor(params.pairs, next.moves),
            durationMs,
          }),
        );
      }
    } else if (result === 'miss') {
      setLocked(true);
      clock.after(params.mismatchMs, () => {
        setBoard(closeOpen);
        setLocked(false);
      });
    }
  };

  const cols = params.cols;
  const rows = Math.ceil(deck.length / cols);
  const gap = space.sm;
  const size = Math.floor(
    Math.max(48, Math.min((area.width - gap * (cols - 1)) / cols, (area.height - PROMPT_SPACE - gap * (rows - 1)) / rows, 112)),
  );
  const missing = locked && board.open.length === 2;

  return (
    <Stage
      prompt={
        <View style={{ gap: space.xxs }}>
          <Text variant="bodyStrong" center>
            {preview ? t('game.memorize') : s.findPairs}
          </Text>
          <Hint>{interpolate(s.pairsFound, { n: pairsFound(board), total: params.pairs })}</Hint>
        </View>
      }
    >
      <View style={[styles.grid, { gap, width: cols * size + (cols - 1) * gap }]}>
        {deck.map((card, i) => {
          const matched = board.matched[i];
          const up = preview || matched || board.open.includes(i);
          const wrong = missing && board.open.includes(i);
          const border = matched ? c.success : wrong ? c.danger : up ? c.border : c.primary;
          return (
            <Pressable
              key={i}
              testID={`card-${i}`}
              accessibilityRole="button"
              accessibilityLabel={
                up ? interpolate(s.cardShown, { n: i + 1, item: describeItem(lang, card.item) }) : interpolate(s.cardHidden, { n: i + 1 })
              }
              accessibilityState={{ disabled: matched || preview || locked }}
              onPress={() => tap(i)}
              style={({ pressed }) => [
                styles.card,
                {
                  width: size,
                  height: size,
                  borderRadius: radius.md,
                  borderColor: border,
                  backgroundColor: matched ? c.successSoft : up ? c.surface : c.primarySoft,
                  transform: [{ scale: pressed && !up ? 0.96 : 1 }],
                },
              ]}
            >
              {up ? (
                <Shape kind={card.item.shape} color={c.game[card.item.color]} size={size * 0.62} />
              ) : (
                <Icon name="sparkle" size={size * 0.3} color={c.primary} />
              )}
              {matched || wrong ? (
                <View style={styles.badge}>
                  <Icon name={matched ? 'checkCircle' : 'xCircle'} size={16} color={matched ? c.success : c.danger} />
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
  card: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, end: 4 },
});
