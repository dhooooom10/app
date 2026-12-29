import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { PREMIUM_ENABLED } from '@/core/entitlements';
import type { PlanKind } from '@/core/monetization';
import { buyOffer, loadOffers, manageSubscriptions, purchasesAvailable, restorePurchases, type Offer } from '@/features/monetization';
import { useT } from '@/i18n';
import { useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Header, Icon, OptionCard, Screen, SectionTitle, Text } from '@/ui';

/** Apple's standard licence agreement, which the App Store applies when an app has no terms of its own. */
const APPLE_EULA = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

/**
 * The full version (owner decision, 2026-12-29): a yearly subscription or a lifetime purchase. Both remove ads,
 * open the 13 full-version games and lift the daily free-play limit. Prices come from the store, in each person's
 * currency. Reachable only when EXPO_PUBLIC_PREMIUM_ENABLED=true; otherwise, even from a direct link, it redirects home.
 */
export default function PremiumScreen() {
  if (!PREMIUM_ENABLED) return <Redirect href="/" />;
  return <PremiumBody />;
}

type Status = 'restoring' | 'restored' | 'notFound' | 'pending' | 'failed' | 'unavailable' | 'storeError' | null;

function PremiumBody() {
  const { t } = useT();
  const { space } = useTheme();
  const premium = useApp((s) => s.premiumActive);
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [kind, setKind] = useState<PlanKind>('yearly');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const fetchOffers = useCallback(() => {
    loadOffers()
      .then((list) => {
        setOffers(list);
        if (list.length === 0) setStatus('storeError');
        else setKind((k) => (list.some((o) => o.kind === k) ? k : list[0].kind));
      })
      .catch(() => {
        setOffers([]);
        setStatus('storeError');
      });
  }, []);

  useEffect(() => {
    if (!premium) fetchOffers();
  }, [premium, fetchOffers]);

  const retry = () => {
    setOffers(null);
    setStatus(null);
    fetchOffers();
  };

  const restore = async () => {
    setBusy('restore');
    setStatus('restoring');
    const found = await restorePurchases();
    setBusy(null);
    setStatus(found === null ? (purchasesAvailable ? 'storeError' : 'unavailable') : found ? 'restored' : 'notFound');
  };

  if (premium) return <ActiveBody status={status} />;

  const offer = offers?.find((o) => o.kind === kind) ?? null;
  const yearly = offers?.find((o) => o.kind === 'yearly');
  const lifetime = offers?.find((o) => o.kind === 'lifetime');

  const buy = async () => {
    if (!offer) return;
    setBusy('buy');
    setStatus(null);
    const result = await buyOffer(offer);
    setBusy(null);
    // A completed purchase turns the full version on, and this screen shows it; a cancelled one says nothing.
    if (result === 'pending') setStatus('pending');
    else if (result === 'error') setStatus('failed');
    else if (result === 'unavailable') setStatus('unavailable');
  };

  return (
    <Screen header={<Header title={t('premium.title')} />} testID="screen-premium">
      <Text muted>{t('premium.subtitle')}</Text>
      <View style={{ gap: space.sm }} testID="premium-benefits">
        <Benefit text={t('premium.benefitNoAds')} />
        <Benefit text={t('premium.benefitGames')} />
        <Benefit text={t('premium.benefitUnlimited')} />
      </View>

      <SectionTitle>{t('premium.choose')}</SectionTitle>
      <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
        {offers === null || yearly ? (
          <OptionCard
            title={t('premium.yearly')}
            meta={yearly ? t('premium.yearlyMeta', { price: yearly.price }) : undefined}
            subtitle={t('premium.yearlyNote')}
            selected={kind === 'yearly'}
            onPress={() => setKind('yearly')}
            testID="premium-yearly"
          />
        ) : null}
        {offers === null || lifetime ? (
          <OptionCard
            title={t('premium.lifetime')}
            meta={lifetime ? t('premium.lifetimeMeta', { price: lifetime.price }) : undefined}
            subtitle={t('premium.lifetimeNote')}
            selected={kind === 'lifetime'}
            onPress={() => setKind('lifetime')}
            testID="premium-lifetime"
          />
        ) : null}
      </View>

      <View style={{ gap: space.sm }}>
        {offers === null ? (
          <Text variant="caption" muted center>
            {t('premium.loading')}
          </Text>
        ) : null}
        <Button
          label={
            offer
              ? t(kind === 'yearly' ? 'premium.buyYearly' : 'premium.buyLifetime', { price: offer.price })
              : t(kind === 'yearly' ? 'premium.yearly' : 'premium.lifetime')
          }
          onPress={buy}
          loading={busy === 'buy'}
          disabled={!offer || busy !== null}
          testID="premium-buy"
        />
        {status ? (
          <Text variant="caption" center accessibilityLiveRegion="polite" testID="premium-status">
            {t(`premium.${status}`)}
          </Text>
        ) : null}
        {status === 'storeError' ? <Button label={t('premium.retry')} variant="secondary" onPress={retry} testID="premium-retry" /> : null}
        {kind === 'yearly' ? (
          <Text variant="caption" muted testID="premium-renewal">
            {t('premium.renewal', { store: t(Platform.OS === 'android' ? 'premium.storeGoogle' : 'premium.storeApple') })}
          </Text>
        ) : null}
      </View>

      <View style={[styles.links, { gap: space.xs }]}>
        <Button
          label={t('premium.restore')}
          variant="ghost"
          size="md"
          onPress={restore}
          loading={busy === 'restore'}
          disabled={busy !== null}
          testID="premium-restore"
        />
        {Platform.OS !== 'android' ? (
          <Button label={t('premium.terms')} variant="ghost" size="md" onPress={() => Linking.openURL(APPLE_EULA).catch(() => {})} testID="premium-terms" />
        ) : null}
        <Button label={t('premium.privacy')} variant="ghost" size="md" onPress={() => router.push('/privacy')} testID="premium-privacy" />
      </View>
    </Screen>
  );
}

function Benefit({ text }: { text: string }) {
  const { c, space } = useTheme();
  return (
    <View style={[styles.benefit, { gap: space.sm }]}>
      <Icon name="checkCircle" size={22} color={c.primary} />
      <Text style={styles.flex}>{text}</Text>
    </View>
  );
}

function ActiveBody({ status }: { status: Status }) {
  const { t } = useT();
  const { c, space } = useTheme();
  const kind = useApp((s) => s.monetization.entitlement?.kind);
  return (
    <Screen header={<Header title={t('premium.title')} />} testID="screen-premium">
      <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.lg }} testID="premium-active">
        <Icon name="checkCircle" size={48} color={c.primary} />
        <Text variant="title" center accessibilityRole="header">
          {t('premium.activeTitle')}
        </Text>
        <Text muted center>
          {kind === 'lifetime' ? t('premium.activeLifetime') : t('premium.activeYearly')}
        </Text>
        {status === 'restored' ? (
          <Text variant="caption" center accessibilityLiveRegion="polite">
            {t('premium.restored')}
          </Text>
        ) : null}
      </View>
      <View style={{ gap: space.sm }}>
        <Button label={t('common.done')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} testID="premium-done" />
        {kind === 'yearly' ? (
          <Button label={t('premium.manage')} variant="secondary" onPress={() => void manageSubscriptions()} testID="premium-manage" />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  benefit: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
