import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CATALOG } from '@/core/catalog';
import { isUnlocked, PREMIUM_ENABLED } from '@/core/entitlements';
import { allowance } from '@/core/monetization';
import { SKILLS, type GameId, type Skill } from '@/core/types';
import { useDerived, useToday } from '@/features/hooks';
import { registeredForSkill } from '@/games/registry';
import type { BaseGameStrings, GameModule } from '@/games/types';
import { useT, type TKey } from '@/i18n';
import { currentLevel, entitlements, useApp } from '@/state/store';
import { AccentSkillContext, fontFamily, HIT, useLabelLines, useTheme } from '@/theme';
import { CONTENT_MAX_WIDTH } from '@/theme/tokens';
import { Button, CategoryGlyph, CategoryPattern, haptic, Icon, Pill, PressableScale, Text } from '@/ui';

type Filter = 'all' | Skill;
type Band = 'any' | 'easy' | 'medium' | 'hard';

/** Difficulty bands over the player's own current level for each game (levels 1 to 10). */
const BANDS: { id: Band; label: TKey; min: number; max: number }[] = [
  { id: 'any', label: 'games.levelAny', min: 1, max: 10 },
  { id: 'easy', label: 'games.levelEasy', min: 1, max: 3 },
  { id: 'medium', label: 'games.levelMedium', min: 4, max: 6 },
  { id: 'hard', label: 'games.levelHard', min: 7, max: 10 },
];

type Row =
  | { type: 'skills' }
  | { type: 'bands' }
  | { type: 'empty' }
  | { type: 'header'; skill: Skill; count: number }
  | { type: 'game'; mod: GameModule<BaseGameStrings>; level: number };

/** The skill chips are the second cell of the list (the title is the list header), and the only part that stays pinned. */
const STICKY = [1];

export default function GamesScreen() {
  const { t } = useT();
  const { c, space } = useTheme();
  const params = useLocalSearchParams<{ skill?: string }>();
  const paramSkill = params.skill && (SKILLS as readonly string[]).includes(params.skill) ? (params.skill as Skill) : null;
  const [filter, setFilter] = useState<Filter>(paramSkill ?? 'all');
  // Arriving from a category tile on Today opens that skill (adjusted during render, not in an effect).
  const [seenParam, setSeenParam] = useState(paramSkill);
  if (paramSkill !== seenParam) {
    setSeenParam(paramSkill);
    if (paramSkill) setFilter(paramSkill);
  }
  const [band, setBand] = useState<Band>('any');
  const [scrolled, setScrolled] = useState(false);
  const [titleHeight, setTitleHeight] = useState(0);
  const day = useToday();
  const d = useDerived(day);
  const premiumActive = useApp((s) => s.premiumActive);
  const ent = useMemo(() => entitlements({ ...useApp.getState(), premiumActive }), [premiumActive]);
  // The free version: how many free games are left today (the daily training never counts).
  const extra = useApp((s) => s.monetization.extra);
  const freeLeft = useMemo(
    () => (PREMIUM_ENABLED && !premiumActive ? allowance(useApp.getState().results, useApp.getState().monetization, day).left : null),
    // d changes whenever a result is recorded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [premiumActive, day, d, extra],
  );

  const rows = useMemo(() => {
    const b = BANDS.find((x) => x.id === band)!;
    const out: Row[] = [{ type: 'skills' }, { type: 'bands' }];
    for (const skill of SKILLS) {
      if (filter !== 'all' && skill !== filter) continue;
      const games = registeredForSkill(skill)
        .map((mod) => ({ mod, level: currentLevel(mod.id) }))
        .filter((g) => g.level >= b.min && g.level <= b.max);
      if (games.length === 0) continue;
      if (filter === 'all') out.push({ type: 'header', skill, count: games.length });
      for (const g of games) out.push({ type: 'game', ...g });
    }
    if (out.length === 2) out.push({ type: 'empty' });
    return out;
    // d changes whenever a result is recorded, which is when levels move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, band, d]);

  const open = useCallback(
    (id: GameId) => {
      if (!isUnlocked(id, ent)) router.push('/premium');
      else router.push({ pathname: '/game/[id]', params: { id, context: 'free' } });
    },
    [ent],
  );

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      switch (item.type) {
        case 'skills':
          return (
            // Pinned: the background covers the cards that scroll under it, and a hairline marks the edge once they do.
            <View style={{ backgroundColor: c.bg }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.strip}
                contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.xs, paddingBottom: space.sm, gap: space.sm }}
                accessibilityRole="tablist"
                accessibilityLabel={t('games.bySkill')}
              >
                {(['all', ...SKILLS] as Filter[]).map((f) => (
                  <SkillChip key={f} skill={f} label={f === 'all' ? t('games.all') : t(`skills.${f}`)} active={filter === f} onPress={() => setFilter(f)} />
                ))}
              </ScrollView>
              <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border, opacity: scrolled ? 1 : 0 }} testID="games-filter-edge" />
            </View>
          );
        case 'bands':
          return (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.strip}
              contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.xs }}
              accessibilityRole="radiogroup"
              accessibilityLabel={t('games.byLevel')}
            >
              {BANDS.map((b) => (
                <BandChip key={b.id} label={t(b.label)} active={band === b.id} onPress={() => setBand(b.id)} testID={`band-${b.id}`} />
              ))}
            </ScrollView>
          );
        case 'empty':
          return (
            <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xxl, paddingHorizontal: space.lg }} testID="games-empty">
              <CategoryGlyph skill={filter === 'all' ? 'focus' : filter} size={56} color={c.textMuted} />
              <Text variant="heading" center>
                {t('games.emptyTitle')}
              </Text>
              <Text muted center>
                {t('games.emptyBody')}
              </Text>
              <Button
                label={t('games.resetFilters')}
                variant="secondary"
                onPress={() => {
                  setFilter('all');
                  setBand('any');
                }}
              />
            </View>
          );
        case 'header':
          return (
            <View style={{ paddingHorizontal: space.lg }}>
              <SkillHeader skill={item.skill} count={item.count} />
            </View>
          );
        default:
          return (
            <View style={{ paddingHorizontal: space.lg }}>
              <GameCard
                mod={item.mod}
                plays={d.playsByGame[item.mod.id] ?? 0}
                best={d.personalBests[item.mod.id] ?? null}
                level={item.level}
                locked={!isUnlocked(item.mod.id, ent)}
                onOpen={open}
              />
            </View>
          );
      }
    },
    [d, ent, open, c, space, t, filter, band, scrolled],
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }} testID="screen-games">
      <View style={styles.column}>
        <FlatList
          data={rows}
          // The title and the level row scroll away; only the skill chips stay pinned, so a small phone keeps room for the list.
          ListHeaderComponent={
            <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.xs }} onLayout={(e) => setTitleHeight(e.nativeEvent.layout.height)}>
              <Text variant="title" accessibilityRole="header">
                {t('games.title')}
              </Text>
              <Text variant="caption" muted>
                {t('games.subtitle')}
              </Text>
              {freeLeft !== null ? (
                <Text variant="caption" testID="games-free-left">
                  {t('games.freeLeft', { count: freeLeft })}
                </Text>
              ) : null}
            </View>
          }
          stickyHeaderIndices={STICKY}
          onScroll={(e) => {
            const under = e.nativeEvent.contentOffset.y > titleHeight + 2;
            if (under !== scrolled) setScrolled(under);
          }}
          scrollEventThrottle={32}
          testID="games-list"
          keyExtractor={(r) => (r.type === 'header' ? `h-${r.skill}` : r.type === 'game' ? r.mod.id : r.type)}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: space.xxxl, gap: space.md }}
          initialNumToRender={8}
          maxToRenderPerBatch={6}
          windowSize={7}
        />
      </View>
    </SafeAreaView>
  );
}

const SkillChip = memo(function SkillChip({ skill, label, active, onPress }: { skill: Filter; label: string; active: boolean; onPress: () => void }) {
  const { c, radius, space } = useTheme();
  const fill = skill === 'all' ? c.text : c.skillBlock[skill];
  const ink = skill === 'all' ? c.bg : c.onSkillBlock;
  return (
    <Pressable
      testID={`filter-${skill}`}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={{
        minHeight: HIT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.lg,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: active ? fill : c.border,
        backgroundColor: active ? fill : c.surface,
      }}
    >
      {skill !== 'all' ? <CategoryGlyph skill={skill} size={18} color={active ? ink : c.skill[skill]} stroke={2} /> : null}
      <Text variant="label" color={active ? ink : c.text}>
        {label}
      </Text>
    </Pressable>
  );
});

const BandChip = memo(function BandChip({ label, active, onPress, testID }: { label: string; active: boolean; onPress: () => void; testID: string }) {
  const { c, radius, space } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      // The pressable is a full 48 dp tall on every platform; the drawn chip inside stays compact.
      style={{ minHeight: HIT, justifyContent: 'center' }}
    >
      {/* Selected is filled, like the skill chips above: ink on the text colour, never a faint tint. */}
      <View
        style={{
          minHeight: 36,
          justifyContent: 'center',
          paddingHorizontal: space.md,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: active ? c.text : c.border,
          backgroundColor: active ? c.text : 'transparent',
        }}
      >
        <Text variant="caption" color={active ? c.bg : c.textMuted} style={active ? { fontFamily: fontFamily.semibold } : undefined}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
});

const SkillHeader = memo(function SkillHeader({ skill, count }: { skill: Skill; count: number }) {
  const { t } = useT();
  const { c, space } = useTheme();
  return (
    <View style={[styles.row, { gap: space.sm, paddingTop: space.md }]}>
      <CategoryGlyph skill={skill} size={22} color={c.skill[skill]} stroke={2} />
      <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
        {t(`skills.${skill}`)}
      </Text>
      <Text variant="caption" muted>
        {t('games.count', { count })}
      </Text>
    </View>
  );
});

const GameCard = memo(function GameCard({
  mod,
  plays,
  best,
  level,
  locked,
  onOpen,
}: {
  mod: GameModule<BaseGameStrings>;
  plays: number;
  best: number | null;
  level: number;
  locked: boolean;
  onOpen: (id: GameId) => void;
}) {
  const { t, pick } = useT();
  const { c, space, radius } = useTheme();
  // Long names ("Distraction Challenge") take a second line from the app's Large size instead of being cut off.
  const nameLines = useLabelLines();
  const s = pick(mod.strings);
  const skill = CATALOG[mod.id].skill;
  const minutes = Math.max(1, Math.round(CATALOG[mod.id].estSeconds / 60));
  const playsText = t('games.plays', { count: plays });
  const Example = mod.Example;
  return (
    <PressableScale
      testID={`game-row-${mod.id}`}
      accessibilityRole="button"
      accessibilityLabel={[
        s.name,
        t(`skills.${skill}`),
        s.tagline,
        locked ? t('games.premium') : t('common.level', { n: level }),
        t('games.minutes', { count: minutes }),
        playsText,
        best !== null ? t('games.best', { n: best }) : null,
      ]
        .filter(Boolean)
        .join('، ')}
      onPress={() => {
        haptic.tap();
        onOpen(mod.id);
      }}
      scaleTo={0.985}
      style={{ backgroundColor: c.surface, borderRadius: radius.lg, overflow: 'hidden' }}
    >
      {/* A live preview of the game's own rule, on its category pattern. */}
      <View style={[styles.preview, { backgroundColor: c.surfaceAlt }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        <CategoryPattern skill={skill} color={c.skill[skill]} opacity={0.14} />
        {/* The preview draws in its category colour, as the game itself does. */}
        <AccentSkillContext.Provider value={skill}>{Example ? <Example /> : <Icon name={mod.icon} size={36} color={c.skill[skill]} />}</AccentSkillContext.Provider>
        <View style={[styles.badge, { backgroundColor: c.skillBlock[skill], borderRadius: radius.sm }]}>
          <CategoryGlyph skill={skill} size={18} color={c.onSkillBlock} stroke={2} />
        </View>
        {locked ? (
          <View style={styles.lock}>
            <Pill icon="lock" label={t('games.premium')} color={c.accent} bg={c.accentSoft} />
          </View>
        ) : null}
      </View>
      <View style={{ padding: space.md, gap: 2 }}>
        <View style={[styles.row, { gap: space.sm }]}>
          <Text variant="bodyStrong" numberOfLines={nameLines} style={{ flex: 1 }} testID={`game-card-name-${mod.id}`}>
            {s.name}
          </Text>
          {!locked ? (
            <Text variant="caption" muted>
              {t('common.levelShort', { n: level })}
            </Text>
          ) : null}
        </View>
        <Text variant="caption" muted numberOfLines={2}>
          {s.tagline}
        </Text>
        <View style={[styles.row, { gap: space.sm, marginTop: space.xs, flexWrap: 'wrap' }]}>
          <Icon name="clock" size={14} color={c.textMuted} />
          <Text variant="caption" muted>
            {t('games.minutes', { count: minutes })}
          </Text>
          <Text variant="caption" muted>
            ·
          </Text>
          <Text variant="caption" muted>
            {playsText}
          </Text>
          {best !== null ? (
            <Text variant="caption" color={c.accent} style={{ fontFamily: fontFamily.semibold, marginStart: 'auto' }}>
              {t('games.best', { n: best })}
            </Text>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // Horizontal strips keep their own height instead of sharing the list's flex space.
  strip: { flexGrow: 0, flexShrink: 0 },
  column: { flex: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  preview: { height: 96, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badge: { position: 'absolute', top: 10, start: 10, width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  lock: { position: 'absolute', top: 10, end: 10 },
});
