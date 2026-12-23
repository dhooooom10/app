import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { availableGames } from '@/core/entitlements';
import { CATALOG } from '@/core/catalog';
import { hashSeed } from '@/core/rng';
import { useToday } from '@/features/hooks';
import { useGameClock } from '@/games/kit/useGameClock';
import { getGame, isRegistered } from '@/games/registry';
import { useT } from '@/i18n';
import { entitlements } from '@/state/store';
import { duration, useTheme } from '@/theme';
import { BreathOrb, Button, Card, CategoryGlyph, Header, Icon, Screen, Text, WellnessMark } from '@/ui';

const BREATHS = 3;

/** Before work or study: three slow breaths (4 s in, 6 s out), then one short focus exercise. No sounds here. */
export default function WarmupScreen() {
  const { t, pick } = useT();
  const { c, space } = useTheme();
  const day = useToday();
  const [stage, setStage] = useState<'breath' | 'exercise' | 'ready'>('breath');
  const [step, setStep] = useState(0); // 0..BREATHS*2-1 (even = in, odd = out)
  const { after } = useGameClock(stage !== 'breath');

  // A focus exercise that changes daily.
  const gameId = useMemo(() => {
    const pool = availableGames(entitlements()).filter((g) => isRegistered(g) && (CATALOG[g].skill === 'focus' || CATALOG[g].skill === 'deep') && CATALOG[g].estSeconds <= 150);
    return pool.length ? pool[hashSeed(`warmup:${day}`) % pool.length] : null;
  }, [day]);

  useEffect(() => {
    if (stage !== 'breath') return;
    const inhale = step % 2 === 0;
    return after(inhale ? duration.breatheIn : duration.breatheOut, () => {
      if (step + 1 >= BREATHS * 2) setStage('exercise');
      else setStep(step + 1);
    });
  }, [stage, step, after]);

  if (stage === 'ready') {
    return (
      <Screen
        bg={c.wellnessBg}
        header={<Header title={t('warmup.title')} />}
        footer={<Button label={t('common.done')} wellness onPress={() => router.back()} testID="warmup-done" />}
      >
        <View style={{ alignItems: 'center', gap: space.lg, paddingTop: space.xxl }}>
          <WellnessMark kind="breath" size={72} color={c.wellness} />
          <Text variant="title" center accessibilityRole="header">
            {t('warmup.doneTitle')}
          </Text>
          <Text muted center>
            {t('warmup.doneBody')}
          </Text>
        </View>
      </Screen>
    );
  }

  if (stage === 'exercise') {
    const mod = gameId ? getGame(gameId) : null;
    return (
      <Screen
        bg={c.wellnessBg}
        header={<Header title={t('warmup.title')} />}
        footer={
          <View style={{ gap: space.sm }}>
            {gameId ? (
              <Button
                wellness
                label={t('warmup.start')}
                icon="play"
                testID="warmup-start"
                onPress={() => {
                  setStage('ready');
                  router.push({ pathname: '/game/[id]', params: { id: gameId, context: 'warmup' } });
                }}
              />
            ) : null}
            <Button label={t('common.skip')} variant="ghost" wellness onPress={() => setStage('ready')} />
          </View>
        }
      >
        <Text variant="title" accessibilityRole="header">
          {t('warmup.exerciseTitle')}
        </Text>
        {mod ? (
          <Card tone="wellness" style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <CategoryGlyph skill={CATALOG[mod.id].skill} color={c.wellness} size={28} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{pick(mod.strings).name}</Text>
              <Text variant="caption" muted>
                {pick(mod.strings).tagline}
              </Text>
            </View>
          </Card>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name="bellOff" color={c.wellness} />
          <Text variant="caption" style={{ flex: 1 }}>
            {t('wellness.tips.notifications')}
          </Text>
        </View>
      </Screen>
    );
  }

  const inhale = step % 2 === 0;
  const breath = Math.min(BREATHS, Math.floor(step / 2) + 1);
  return (
    // Centred while it fits; scrolls when large text makes it taller than the screen, instead of running under the
    // header and the Skip button (round 15, P2-2: 2x text on a 640 to 667 px tall phone).
    <Screen
      bg={c.wellnessBg}
      header={<Header title={t('warmup.title')} />}
      footer={<Button label={t('warmup.skipBreath')} variant="ghost" wellness onPress={() => setStage('exercise')} testID="warmup-skip" />}
      contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
      testID="screen-warmup-breath"
    >
      <View style={{ alignItems: 'center', gap: space.xl }}>
        <View style={{ gap: space.xs }}>
          <Text muted center>
            {t('warmup.intro')}
          </Text>
          <Text variant="caption" muted center>
            {t('warmup.rhythm')}
          </Text>
        </View>
        <BreathOrb size={240} phase={inhale ? 'in' : 'out'}>
          {/* One step below title: "Breathe out" (and 130% text) keeps a margin inside the orb at its smallest. */}
          <Text variant="heading" center color={c.text} accessibilityLiveRegion="polite" testID="warmup-phase">
            {inhale ? t('warmup.breathIn') : t('warmup.breathOut')}
          </Text>
        </BreathOrb>
        <Text variant="caption" muted style={{ fontVariant: ['tabular-nums'] }}>
          {t('warmup.breathCount', { n: breath, total: BREATHS })}
        </Text>
      </View>
    </Screen>
  );
}
