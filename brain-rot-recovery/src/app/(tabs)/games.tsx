import { router } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CATALOG } from '@/core/catalog';
import { isUnlocked } from '@/core/entitlements';
import { SKILLS, type GameId, type Skill } from '@/core/types';
import { useDerived, useToday } from '@/features/hooks';
import { registeredForSkill } from '@/games/registry';
import type { BaseGameStrings, GameModule } from '@/games/types';
import { useT } from '@/i18n';
import { currentLevel, entitlements, useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { haptic, Icon, Pill, Text } from '@/ui';

type Filter = 'all' | Skill;

export default function GamesScreen() {
  const { t } = useT();
  const { c, space } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const day = useToday();
  const d = useDerived(day);
  const premiumActive = useApp((s) => s.premiumActive);
  const ent = useMemo(() => entitlements({ ...useApp.getState(), premiumActive }), [premiumActive]);

  const sections = useMemo(
    () =>
      SKILLS.filter((s) => filter === 'all' || s === filter)
        .map((skill) => ({ skill, title: t(`skills.${skill}`), data: registeredForSkill(skill) }))
        .filter((s) => s.data.length > 0),
    [filter, t],
  );

  const open = useCallback(
    (id: GameId) => {
      if (!isUnlocked(id, ent)) router.push('/premium');
      else router.push({ pathname: '/game/[id]', params: { id, context: 'free' } });
    },
    [ent],
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }} testID="screen-games">
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.xs }}>
        <Text variant="title" accessibilityRole="header">
          {t('games.title')}
        </Text>
        <Text variant="caption" muted>
          {t('games.subtitle')}
        </Text>
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: space.lg, gap: space.sm }} accessibilityRole="tablist">
          {(['all', ...SKILLS] as Filter[]).map((f) => (
            <Chip key={f} label={f === 'all' ? t('games.all') : t(`skills.${f}`)} active={filter === f} color={f === 'all' ? c.primary : c.skill[f]} onPress={() => setFilter(f)} testID={`filter-${f}`} />
          ))}
        </ScrollView>
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(g) => g.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.xxxl, gap: space.sm }}
        renderSectionHeader={({ section }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingTop: space.md, paddingBottom: space.xs }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.skill[section.skill] }} />
            <Text variant="heading" accessibilityRole="header" style={{ flex: 1 }}>
              {section.title}
            </Text>
            <Text variant="caption" muted>
              {t('games.count', { count: section.data.length })}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <GameRow
            mod={item}
            plays={d.playsByGame[item.id] ?? 0}
            best={d.personalBests[item.id] ?? null}
            level={currentLevel(item.id)}
            locked={!isUnlocked(item.id, ent)}
            onOpen={open}
          />
        )}
        initialNumToRender={10}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const Chip = memo(function Chip({ label, active, color, onPress, testID }: { label: string; active: boolean; color: string; onPress: () => void; testID?: string }) {
  const { c, radius, space } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={{
        minHeight: HIT - 8,
        paddingHorizontal: space.lg,
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: active ? color : c.border,
        backgroundColor: active ? color : c.surface,
      }}
    >
      <Text variant="label" color={active ? c.surface : c.text}>
        {label}
      </Text>
    </Pressable>
  );
});

const GameRow = memo(function GameRow({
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
  const s = pick(mod.strings);
  const skill = CATALOG[mod.id].skill;
  const playsText = t('games.plays', { count: plays });
  return (
    <Pressable
      testID={`game-row-${mod.id}`}
      accessibilityRole="button"
      accessibilityLabel={[s.name, s.tagline, locked ? t('games.premium') : t('common.level', { n: level }), playsText].join('، ')}
      onPress={() => {
        haptic.tap();
        onOpen(mod.id);
      }}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: c.surface, borderRadius: radius.lg, padding: space.md, gap: space.md, borderColor: c.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: c.skillSoft[skill], borderRadius: radius.md }]}>
        <Icon name={mod.icon} color={c.skill[skill]} size={24} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" numberOfLines={1}>
          {s.name}
        </Text>
        <Text variant="caption" muted numberOfLines={2}>
          {s.tagline}
        </Text>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: 2, flexWrap: 'wrap' }}>
          <Text variant="caption" muted>
            {playsText}
          </Text>
          {best !== null ? (
            <Text variant="caption" color={c.accent}>
              {t('games.best', { n: best })}
            </Text>
          ) : null}
        </View>
      </View>
      {locked ? <Pill icon="lock" label={t('games.premium')} color={c.accent} bg={c.accentSoft} /> : <Pill label={t('common.levelShort', { n: level })} />}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
