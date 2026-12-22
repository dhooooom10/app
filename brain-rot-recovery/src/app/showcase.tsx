import { Redirect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { SKILLS, type Skill } from '@/core/types';
import { ChoiceButton, FlipCard, GameSkillContext, Shape } from '@/games/kit';
import { useT } from '@/i18n';
import { typeScale, useTheme, type TextVariant } from '@/theme';
import {
  BreathOrb,
  BrandRing,
  BrandWordmark,
  Button,
  Card,
  CategoryGlyph,
  CategoryPattern,
  CategoryTile,
  EmptyState,
  Icon,
  TabIcon,
  Medal,
  OptionCard,
  Pill,
  ProgressBar,
  ProgressRing,
  SegmentRing,
  Segmented,
  StatStrip,
  Text,
  ToggleRow,
  WellnessMark,
} from '@/ui';

/**
 * Design-system showcase: every base component on one page, for docs/DESIGN-SYSTEM.md screenshots.
 * Only reachable in development or in a build made with EXPO_PUBLIC_SHOWCASE=1; otherwise it redirects home.
 */
const ENABLED = __DEV__ || process.env.EXPO_PUBLIC_SHOWCASE === '1';

export default function Showcase() {
  if (!ENABLED) return <Redirect href="/" />;
  return <ShowcaseBody />;
}

function ShowcaseBody() {
  const { c, space, radius } = useTheme();
  const { t } = useT();
  const [seg, setSeg] = useState(15);
  const [toggle, setToggle] = useState(true);
  const skillName = (s: Skill) => t(`skills.${s}`);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: space.lg, gap: space.xl }} testID="screen-showcase">
      <Section id="brand" title="Brand">
        <View style={[styles.row, { gap: space.lg }]}>
          <BrandWordmark size={22} />
          <BrandRing size={40} stroke={5} />
        </View>
      </Section>

      <Section id="colors" title="Colour roles">
        <View style={styles.wrap}>
          {(
            [
              ['bg', c.bg],
              ['surface', c.surface],
              ['surfaceAlt', c.surfaceAlt],
              ['primary', c.primary],
              ['accent (rewards)', c.accent],
              ['success', c.success],
              ['miss', c.miss],
              ['wellness', c.wellness],
              ['wellnessBg', c.wellnessBg],
            ] as const
          ).map(([name, hex]) => (
            <Swatch key={name} name={name} hex={hex} />
          ))}
          {SKILLS.map((s) => (
            <Swatch key={s} name={`skillBlock.${s}`} hex={c.skillBlock[s]} />
          ))}
          {(['bronze', 'silver', 'gold'] as const).map((tier) => (
            <Swatch key={tier} name={`tier.${tier}`} hex={c.tier[tier]} />
          ))}
          {(Object.keys(c.figure) as (keyof typeof c.figure)[]).map((k) => (
            <Swatch key={k} name={`figure.${k}`} hex={c.figure[k]} />
          ))}
        </View>
      </Section>

      <Section id="type" title="Type scale">
        {(Object.keys(typeScale) as TextVariant[]).map((v) => (
          <View key={v} style={[styles.row, { gap: space.md }]}>
            <Text variant="caption" muted style={{ width: 92 }}>{`${v} ${typeScale[v].size}/${typeScale[v].line}`}</Text>
            <Text variant={v} style={{ flex: 1 }} numberOfLines={1}>
              {v.startsWith('number') ? '1 234' : t('common.tagline')}
            </Text>
          </View>
        ))}
      </Section>

      <Section id="buttons" title="Buttons">
        <Button label={t('common.start')} icon="play" onPress={() => {}} />
        <View style={[styles.row, { gap: space.sm }]}>
          {SKILLS.map((s) => (
            <View key={s} style={{ flex: 1 }}>
              <Button label={t('common.start')} size="md" skill={s} onPress={() => {}} />
            </View>
          ))}
        </View>
        <Button label={t('wellness.warmupStart')} wellness onPress={() => {}} />
        <Button label={t('common.back')} variant="secondary" onPress={() => {}} />
        <Button label={t('common.skip')} variant="ghost" onPress={() => {}} />
        <Button label={t('common.start')} disabled onPress={() => {}} />
        <View style={{ backgroundColor: c.skillBlock.memory, borderRadius: radius.lg, padding: space.md }}>
          <Button label={t('common.start')} variant="onBlock" size="md" onPress={() => {}} />
        </View>
      </Section>

      <Section id="category" title="Category identity">
        <View style={[styles.row, { gap: space.sm, flexWrap: 'wrap' }]}>
          {SKILLS.map((s) => (
            <CategoryTile key={s} skill={s} label={skillName(s)} width={100} height={112} onPress={() => {}} />
          ))}
        </View>
        <View style={[styles.row, { gap: space.sm }]}>
          {SKILLS.map((s) => (
            <View key={s} style={[styles.patternTile, { backgroundColor: c.skillBlock[s], borderRadius: radius.md }]}>
              <CategoryPattern skill={s} color={c.onSkillBlock} opacity={0.16} />
              <CategoryGlyph skill={s} size={26} color={c.onSkillBlock} />
            </View>
          ))}
        </View>
      </Section>

      <Section id="progress" title="Progress">
        <View style={[styles.row, { gap: space.lg, justifyContent: 'space-around' }]}>
          <SegmentRing
            size={112}
            stroke={11}
            segments={SKILLS.map((s, i) => ({ color: c.skill[s], pending: c.skillSoft[s], done: i < 2 }))}
            accessibilityLabel="2 / 5"
          >
            <Text variant="number">2/5</Text>
          </SegmentRing>
          <ProgressRing value={0.72} size={112} stroke={11} color={c.skill.memory} track={c.skillSoft.memory}>
            <Text variant="heading">72%</Text>
          </ProgressRing>
        </View>
        <ProgressBar value={0.4} color={c.skill.focus} track={c.skillSoft.focus} />
        <ProgressBar value={0.65} color={c.wellness} track={c.wellnessSoft} />
        <StatStrip
          stats={[
            { label: t('results.score'), value: '128' },
            { label: t('results.time'), value: '1:24' },
            { label: 'XP', value: '+26' },
          ]}
        />
      </Section>

      <Section id="medals" title="Badge tiers">
        <View style={[styles.row, { gap: space.lg, justifyContent: 'space-around' }]}>
          <Medal tier="bronze" icon="sparkles" earned />
          <Medal tier="silver" icon="flame" earned />
          <Medal tier="gold" icon="trophy" earned />
          <Medal tier="gold" icon="trophy" earned={false} />
        </View>
      </Section>

      <Section id="game-kit" title="Game kit">
        <GameSkillContext.Provider value="logic">
          <View style={[styles.row, { gap: space.sm }]}>
            {(['idle', 'selected', 'correct', 'wrong', 'dim'] as const).map((st) => (
              <View key={st} style={{ flex: 1 }}>
                <ChoiceButton label={st === 'idle' ? '12' : st === 'selected' ? '14' : st === 'correct' ? '16' : st === 'wrong' ? '18' : '20'} state={st} onPress={() => {}} minHeight={56} />
              </View>
            ))}
          </View>
        </GameSkillContext.Provider>
        <View style={[styles.row, { gap: space.md }]}>
          {[false, true].map((up) => (
            <FlipCard
              key={String(up)}
              up={up}
              reduceMotion
              style={{ width: 84, height: 108 }}
              backStyle={{ backgroundColor: c.skillBlock.memory, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
              frontStyle={{ backgroundColor: c.surface, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' }}
              back={
                <>
                  <CategoryPattern skill="memory" color={c.onSkillBlock} opacity={0.14} />
                  <CategoryGlyph skill="memory" size={28} color={c.onSkillBlock} />
                </>
              }
              front={<Shape kind="star" color={c.game.purple} size={48} />}
            />
          ))}
        </View>
      </Section>

      <Section id="wellness" title="Wellness">
        <View style={[styles.row, { gap: space.lg, backgroundColor: c.wellnessBg, borderRadius: radius.lg, padding: space.lg }]}>
          <BreathOrb size={140}>
            <Text variant="label">{t('warmup.breathIn')}</Text>
          </BreathOrb>
          <View style={{ gap: space.md }}>
            <WellnessMark kind="breath" color={c.wellness} />
            <WellnessMark kind="focus" color={c.wellness} />
            <WellnessMark kind="rest" color={c.wellness} />
          </View>
        </View>
      </Section>

      <Section id="controls" title="Controls and surfaces">
        <Segmented options={[10, 15, 20].map((n) => ({ value: n, label: t('wellness.goalOption', { count: n }) }))} value={seg} onChange={setSeg} />
        <ToggleRow icon="bell" title={t('wellness.trainingReminder')} value={toggle} onChange={setToggle} />
        <OptionCard title={t('common.minutes', { count: 25 })} icon="timer" selected onPress={() => {}} />
        <View style={[styles.row, { gap: space.sm, flexWrap: 'wrap' }]}>
          <Pill label={t('game.relaxedOn')} icon="hourglass" />
          <Pill label={t('achievements.tiers.gold')} color={c.tier.gold} bg={c.tierSoft.gold} icon="trophy" />
        </View>
        <Card tone="wellness">
          <Text>{t('wellness.breakTitle')}</Text>
        </Card>
        <EmptyState icon="search" title={t('games.emptyTitle')} body={t('games.emptyBody')} />
        <View style={[styles.row, { gap: space.md }]}>
          {(['chevronRight', 'arrowLeft', 'play', 'clock'] as const).map((n) => (
            <Icon key={n} name={n} />
          ))}
          <Text variant="caption" muted style={{ flex: 1 }}>
            chevron / arrow mirror in RTL; play / clock do not
          </Text>
        </View>
        <View style={[styles.row, { gap: space.md }]}>
          {(['today', 'games', 'progress', 'wellness', 'profile'] as const).map((n, i) => (
            <TabIcon key={n} name={n} color={i === 0 ? c.primary : c.textMuted} focused={i === 0} />
          ))}
          <Text variant="caption" muted style={{ flex: 1 }}>
            tab icons, the selected one filled
          </Text>
        </View>
      </Section>
    </ScrollView>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const { c, space } = useTheme();
  return (
    <View testID={`ds-${id}`} style={{ gap: space.md, backgroundColor: c.bg, paddingVertical: space.sm }}>
      <Text variant="caption" muted>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Swatch({ name, hex }: { name: string; hex: string }) {
  const { c, radius } = useTheme();
  return (
    <View style={styles.swatch}>
      <View style={{ height: 44, borderRadius: radius.sm, backgroundColor: hex, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }} />
      <Text variant="caption" numberOfLines={2}>
        {name}
      </Text>
      <Text variant="caption" muted style={{ writingDirection: 'ltr' }}>
        {hex}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 116, gap: 2 },
  patternTile: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
