import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { prepareRewarded, rewardedAdsAvailable, watchRewarded } from '@/features/monetization';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Button, EmptyState, Header, Screen, Text } from '@/ui';

/**
 * Shown in place of a game the free version cannot open now: a full-version game, or a free game once today's
 * free plays are used. The person chooses: watch an ad for one more game, see the full version, or train.
 */
export function GateView({ reason, onExtraGame }: { reason: 'premium' | 'limit'; onExtraGame: () => void }) {
  const { t } = useT();
  const { space } = useTheme();
  const [ad, setAd] = useState<'idle' | 'loading' | 'unavailable' | 'closed'>('idle');

  useEffect(() => {
    if (reason === 'limit') prepareRewarded();
  }, [reason]);

  const watch = async () => {
    setAd('loading');
    const result = await watchRewarded();
    if (result === 'earned') onExtraGame();
    else setAd(result);
  };

  if (reason === 'premium') {
    return (
      <Screen header={<Header title={t('premium.title')} />} testID="gate-locked">
        <EmptyState
          icon="lock"
          title={t('locked.title')}
          body={t('locked.body')}
          action={
            <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.md }}>
              <Button label={t('locked.see')} onPress={() => router.push('/premium')} testID="gate-see-full" />
              <Button label={t('common.back')} variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
            </View>
          }
        />
      </Screen>
    );
  }

  return (
    <Screen header={<Header title={t('games.title')} />} testID="gate-limit">
      <EmptyState
        icon="hourglass"
        title={t('limit.title')}
        body={t('limit.body')}
        action={
          <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.md }}>
            {rewardedAdsAvailable ? (
              <Button
                label={ad === 'loading' ? t('limit.adLoading') : t('limit.watchAd')}
                icon="play"
                onPress={watch}
                loading={ad === 'loading'}
                testID="gate-watch-ad"
              />
            ) : null}
            {ad === 'unavailable' || ad === 'closed' ? (
              <Text variant="caption" center accessibilityLiveRegion="polite" testID="gate-ad-status">
                {t(ad === 'closed' ? 'limit.adClosed' : 'limit.adUnavailable')}
              </Text>
            ) : null}
            <Button
              label={t('limit.getFull')}
              variant={rewardedAdsAvailable ? 'secondary' : 'primary'}
              onPress={() => router.push('/premium')}
              disabled={ad === 'loading'}
              testID="gate-get-full"
            />
            <Button
              label={t('limit.training')}
              variant="ghost"
              onPress={() => router.replace('/training')}
              disabled={ad === 'loading'}
              testID="gate-training"
            />
          </View>
        }
      />
    </Screen>
  );
}
