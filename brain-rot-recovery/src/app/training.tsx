import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { CATALOG } from '@/core/catalog';
import { availableGames } from '@/core/entitlements';
import { planProgress, swapOptions } from '@/core/plan';
import type { GameId } from '@/core/types';
import { useToday } from '@/features/hooks';
import { getGame, isRegistered } from '@/games/registry';
import { useT } from '@/i18n';
import { ensurePlan, entitlements, replacePlanSlot, useApp } from '@/state/store';
import { HIT, useLabelLines, useTheme } from '@/theme';
import { Button, Card, CategoryGlyph, Header, Icon, ListItem, Screen, Text } from '@/ui';

/** Outline width of the up-next card. */
const NEXT_BORDER = 2;

/** Daily training: the plan for today, with swap and resume. */
export default function TrainingScreen() {
  const { t, pick } = useT();
  const { c, space, radius } = useTheme();
  // One line at normal sizes, so the rows keep one rhythm; two from the app's Large size, so nothing is cut off.
  const labelLines = useLabelLines();
  const day = useToday();
  const plan = useApp((s) => s.plans[day]);
  const results = useApp((s) => s.results);
  const [swapIndex, setSwapIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!plan) ensurePlan(day);
  }, [plan, day]);
  if (!plan) return null;

  const prog = planProgress(plan, results);
  const name = (id: GameId) => (isRegistered(id) ? pick(getGame(id).strings).name : id);
  const open = (i: number) =>
    router.push({ pathname: '/game/[id]', params: { id: plan.slots[i].gameId, context: 'training', slot: String(i) } });
  const options = swapIndex === null ? [] : swapOptions(plan, swapIndex, availableGames(entitlements())).filter(isRegistered);

  return (
    <Screen
      header={<Header title={t('training.title')} />}
      footer={
        prog.next !== null ? (
          <Button label={t('training.startExercise', { n: prog.next + 1 })} icon="play" onPress={() => open(prog.next as number)} testID="training-start" />
        ) : (
          <Button label={t('results.backHome')} variant="secondary" onPress={() => router.replace('/(tabs)')} />
        )
      }
      testID="screen-training"
    >
      <Text muted>{t('training.subtitle')}</Text>
      {prog.next === null ? (
        <Card tone="primary" style={[styles.row, { gap: space.md }]}>
          <Icon name="checkCircle" color={c.success} />
          <Text variant="bodyStrong" style={{ flex: 1 }}>
            {t('training.allDone')}
          </Text>
        </Card>
      ) : null}
      <View style={{ gap: space.sm }}>
        {plan.slots.map((slot, i) => {
          const done = prog.done[i];
          const isNext = prog.next === i;
          const mod = isRegistered(slot.gameId) ? getGame(slot.gameId) : null;
          const label = `${isNext ? t('training.upNext') : t('training.exercise', { n: i + 1 })} · ${t(`skillsShort.${slot.skill}`)}`;
          const swap = (
            <Pressable
              onPress={() => setSwapIndex(i)}
              accessibilityRole="button"
              accessibilityLabel={`${t('training.swap')}: ${name(slot.gameId)}`}
              testID={`training-swap-${i}`}
              style={[styles.iconBtn, { borderRadius: radius.md }]}
            >
              <Icon name="swap" size={20} color={c.textMuted} />
            </Pressable>
          );
          if (isNext) {
            // The one exercise with weight on this screen; the fixed button below starts it. Its outline takes the button's
            // colour, so the card and the button read as one action; the category colour stays in the glyph tile.
            return (
              <Card key={`${i}-${slot.gameId}`} style={{ gap: space.sm, borderColor: c.primary, borderWidth: NEXT_BORDER }} testID={`training-slot-${i}`}>
                <View style={[styles.row, { gap: space.md }]}>
                  <View style={[styles.num, { backgroundColor: c.skillSoft[slot.skill], borderRadius: radius.md }]}>
                    <CategoryGlyph skill={slot.skill} size={28} color={c.skill[slot.skill]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="caption" muted numberOfLines={labelLines}>
                      {label}
                    </Text>
                    <Text variant="heading">{name(slot.gameId)}</Text>
                  </View>
                  {swap}
                </View>
                {mod ? (
                  // Starts under the title, not under the glyph tile, so the card has one text edge.
                  <Text variant="caption" muted numberOfLines={2} style={{ paddingStart: HIT + space.md }} testID="training-next-tagline">
                    {pick(mod.strings).tagline}
                  </Text>
                ) : null}
              </Card>
            );
          }
          return (
            // Inset like the up-next card (its padding plus its border), so glyph tiles and swap buttons line up in two columns.
            <View
              key={`${i}-${slot.gameId}`}
              style={[styles.row, { gap: space.md, paddingVertical: space.xs, paddingHorizontal: space.lg + NEXT_BORDER }]}
              testID={`training-slot-${i}`}
            >
              <Pressable
                onPress={() => open(i)}
                disabled={done}
                accessibilityRole="button"
                accessibilityState={{ disabled: done }}
                accessibilityLabel={`${label}: ${name(slot.gameId)}${done ? `, ${t('training.done')}` : ''}`}
                testID={`training-play-${i}`}
                style={({ pressed }) => [styles.row, { flex: 1, gap: space.md, minHeight: HIT, opacity: pressed ? 0.7 : 1 }]}
              >
                <View style={[styles.num, { backgroundColor: done ? c.successSoft : c.skillSoft[slot.skill], borderRadius: radius.md }]}>
                  {done ? <Icon name="check" color={c.success} /> : <CategoryGlyph skill={slot.skill} size={24} color={c.skill[slot.skill]} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="caption" muted numberOfLines={labelLines}>
                    {label}
                  </Text>
                  <Text variant="label" color={done ? c.textMuted : c.text}>
                    {name(slot.gameId)}
                  </Text>
                </View>
              </Pressable>
              {done ? (
                <Text variant="caption" color={c.success}>
                  {t('training.done')}
                </Text>
              ) : (
                swap
              )}
            </View>
          );
        })}
      </View>
      <Text variant="caption" muted center>
        {t('common.minutes', { count: Math.round(plan.slots.reduce((a, s) => a + CATALOG[s.gameId].estSeconds, 0) / 60) })}
      </Text>

      <Modal visible={swapIndex !== null} transparent animationType="fade" onRequestClose={() => setSwapIndex(null)}>
        <Pressable style={[styles.backdrop, { backgroundColor: c.overlay }]} onPress={() => setSwapIndex(null)} accessibilityLabel={t('common.close')}>
          <Pressable accessibilityViewIsModal onPress={() => {}} style={[styles.sheet, { backgroundColor: c.surface, borderRadius: radius.lg, padding: space.lg, gap: space.sm }]}>
            <Text variant="heading" accessibilityRole="header">
              {t('training.swapTitle')}
            </Text>
            {options.length === 0 ? (
              <Text muted>{t('training.noSwap')}</Text>
            ) : (
              options.map((id) => (
                <ListItem
                  key={id}
                  icon={getGame(id).icon}
                  iconColor={c.skill[CATALOG[id].skill]}
                  title={name(id)}
                  subtitle={pick(getGame(id).strings).tagline}
                  testID={`swap-option-${id}`}
                  onPress={() => {
                    if (swapIndex !== null) replacePlanSlot(day, swapIndex, id);
                    setSwapIndex(null);
                  }}
                />
              ))
            )}
            <Button label={t('common.cancel')} variant="secondary" size="md" onPress={() => setSwapIndex(null)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  num: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  iconBtn: { width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, justifyContent: 'center', padding: 20 },
  sheet: { maxHeight: '85%' },
});
