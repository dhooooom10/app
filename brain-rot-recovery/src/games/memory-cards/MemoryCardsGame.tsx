import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { interpolate } from '@/i18n/core';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { CategoryGlyph, CategoryPattern, cue, Icon, Text } from '@/ui';

import { FlipCard, Hint, Shape, Stage, useGameClock, useOnce } from '../kit';
import type { GameProps } from '../types';
import { accuracyFor, closeOpen, flip, makeDeck, newBoard, pairsFound, paramsFor } from './engine';
import { describeFace, faceStyles } from './faces';
import { strings } from './strings';

const PROMPT_SPACE = 64;

/** The dot sits on the visual centre of the shape: lower in a triangle, in the thick part of the crescent (drawn the same in both directions). */
function dotOffset(shape: string, box: number) {
  if (shape === 'triangle') return { transform: [{ translateY: box * 0.1 }] };
  if (shape === 'moon') return { transform: [{ translateX: -box * 0.19 }, { translateY: box * 0.06 }] };
  return null;
}

export function MemoryCardsGame({ level, seed, timeScale, short, paused, reduceMotion, area, onFinish, onProgress }: GameProps) {
  const { c, radius, space } = useTheme();
  const { pick, t, lang } = useT();
  const s = pick(strings);
  const params = useMemo(() => paramsFor(level, short, timeScale), [level, short, timeScale]);
  const deck = useMemo(() => makeDeck(params, seed), [params, seed]);
  const looks = useMemo(() => faceStyles(deck), [deck]);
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
      cue.correct();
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
          const faceRadius = { borderRadius: radius.md, borderWidth: 2 };
          return (
            <Pressable
              key={i}
              testID={`card-${i}`}
              accessibilityRole="button"
              accessibilityLabel={
                up ? interpolate(s.cardShown, { n: i + 1, item: describeFace(lang, card.item.shape, looks[card.pair]) }) : interpolate(s.cardHidden, { n: i + 1 })
              }
              accessibilityState={{ disabled: matched || preview || locked }}
              onPress={() => tap(i)}
              style={({ pressed }) => ({ width: size, height: size, transform: [{ scale: pressed && !up ? 0.96 : 1 }] })}
            >
              <FlipCard
                up={up}
                reduceMotion={reduceMotion}
                style={styles.fill}
                // Face down: the memory identity (purple block, dot grid, four squares).
                backStyle={[faceRadius, { backgroundColor: c.skillBlock.memory, borderColor: c.skillBlock.memory }]}
                back={
                  <>
                    <CategoryPattern skill="memory" color={c.onSkillBlock} opacity={0.16} />
                    <CategoryGlyph skill="memory" size={size * 0.3} color={c.onSkillBlock} />
                  </>
                }
                frontStyle={[
                  faceRadius,
                  { backgroundColor: matched ? c.successSoft : wrong ? c.missSoft : c.surface, borderColor: matched ? c.success : wrong ? c.miss : c.border },
                ]}
                front={
                  <>
                    {/* One Memory tone for every face: pairs differ by shape, then by fill (see faces.ts). */}
                    <Shape kind={card.item.shape} color={c.skill.memory} size={size * 0.62} outline={looks[card.pair] !== 'solid'} strokeWidth={9} />
                    {looks[card.pair] === 'dot' ? (
                      <View
                        style={[
                          styles.dot,
                          { width: size * 0.13, height: size * 0.13, borderRadius: size, backgroundColor: c.skill.memory },
                          dotOffset(card.item.shape, size * 0.62),
                        ]}
                      />
                    ) : null}
                    {matched || wrong ? (
                      <View style={styles.badge}>
                        <Icon name={matched ? 'checkCircle' : 'xCircle'} size={16} color={matched ? c.success : c.miss} />
                      </View>
                    ) : null}
                  </>
                }
              />
            </Pressable>
          );
        })}
      </View>
    </Stage>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  fill: { flex: 1 },
  badge: { position: 'absolute', top: 4, end: 4 },
  dot: { position: 'absolute' },
});
