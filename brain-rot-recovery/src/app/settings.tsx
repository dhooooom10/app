import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PREMIUM_ENABLED } from '@/core/entitlements';
import { changeLanguage } from '@/features/bootstrap';
import { adPrivacyChoices, purchasesAvailable, restorePurchases } from '@/features/monetization';
import { cancelAllReminders } from '@/features/notifications';
import { useT, type Lang } from '@/i18n';
import type { TextScale, ThemePref } from '@/state/models';
import { updateSettings, useApp, wipeAllData } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Card, ConfirmDialog, Header, ListItem, Screen, SectionTitle, Segmented, Text, ToggleRow } from '@/ui';

export default function SettingsScreen() {
  const { t } = useT();
  const { space } = useTheme();
  const settings = useApp((s) => s.settings);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const premiumActive = useApp((s) => s.premiumActive);
  const [restore, setRestore] = useState<'restoring' | 'restored' | 'notFound' | 'storeError' | 'unavailable' | null>(null);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen header={<Header title={t('settings.title')} />} testID="screen-settings">
      <SectionTitle>{t('settings.appearance')}</SectionTitle>
      <Card style={{ gap: space.md }}>
        <Text variant="label">{t('settings.theme')}</Text>
        <Segmented<ThemePref>
          options={[
            { value: 'system', label: t('settings.themeSystem') },
            { value: 'light', label: t('settings.themeLight') },
            { value: 'dark', label: t('settings.themeDark') },
          ]}
          value={settings.theme}
          onChange={(v) => updateSettings({ theme: v })}
          testID="settings-theme"
        />
        <Text variant="label">{t('settings.textSize')}</Text>
        <Segmented<TextScale>
          options={[
            { value: 1, label: t('settings.textNormal') },
            { value: 1.15, label: t('settings.textLarge') },
            { value: 1.3, label: t('settings.textXLarge') },
          ]}
          value={settings.textScale}
          onChange={(v) => updateSettings({ textScale: v })}
          testID="settings-text"
        />
        <Text variant="label">{t('settings.language')}</Text>
        <Segmented<Lang>
          options={[
            { value: 'ar', label: 'العربية' },
            { value: 'en', label: 'English' },
          ]}
          value={settings.language}
          onChange={(v) => changeLanguage(v)}
          testID="settings-language"
        />
        <Text variant="caption" muted>
          {t('settings.languageRestart')}
        </Text>
      </Card>

      <SectionTitle>{t('settings.feedback')}</SectionTitle>
      <Card style={{ gap: 0 }}>
        <ToggleRow icon="volume" title={t('settings.sound')} value={settings.sound} onChange={(v) => updateSettings({ sound: v })} testID="settings-sound" />
        <ToggleRow icon="vibrate" title={t('settings.haptics')} value={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} testID="settings-haptics" />
        <ToggleRow icon="wind" title={t('settings.reduceMotion')} value={settings.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} testID="settings-motion" />
        <ToggleRow
          icon="clock"
          title={t('settings.relaxed')}
          subtitle={t('settings.relaxedHint')}
          value={settings.relaxedTimers}
          onChange={(v) => updateSettings({ relaxedTimers: v })}
          testID="settings-relaxed"
        />
        <ListItem
          icon="bell"
          title={t('settings.notifications')}
          onPress={() => router.push('/reminders')}
          testID="settings-notifications"
        />
      </Card>

      {PREMIUM_ENABLED ? (
        <>
          <SectionTitle>{t('settings.purchases')}</SectionTitle>
          <Card style={{ gap: 0 }}>
            <ListItem
              icon="crown"
              title={premiumActive ? t('premium.activeTitle') : t('limit.getFull')}
              onPress={() => router.push('/premium')}
              testID="settings-premium"
            />
            <ListItem
              icon="refreshCw"
              title={t('premium.restore')}
              subtitle={restore ? t(`premium.${restore}`) : undefined}
              onPress={async () => {
                setRestore('restoring');
                const found = await restorePurchases();
                setRestore(found === null ? (purchasesAvailable ? 'storeError' : 'unavailable') : found ? 'restored' : 'notFound');
              }}
              testID="settings-restore"
            />
            {/* Google's consent form must stay reachable where the law requires it (EEA, UK, Switzerland). */}
            {!premiumActive && adPrivacyChoices.needed() ? (
              <ListItem icon="shield" title={t('settings.adPrivacy')} onPress={() => void adPrivacyChoices.open()} testID="settings-ad-privacy" />
            ) : null}
          </Card>
        </>
      ) : null}

      <SectionTitle>{t('settings.data')}</SectionTitle>
      <Card style={{ gap: space.md }}>
        <Text variant="caption" muted>
          {t('settings.dataBody')}
        </Text>
        <Button label={t('settings.deleteData')} variant="danger" icon="trash" onPress={() => setConfirmDelete(true)} testID="settings-delete" />
        {deleteFailed ? (
          <Text variant="caption" accessibilityLiveRegion="polite" testID="settings-delete-failed">
            {t('settings.deleteFailed')}
          </Text>
        ) : null}
      </Card>

      <SectionTitle>{t('settings.about')}</SectionTitle>
      <Card style={{ gap: 0 }}>
        <ListItem icon="heart" title={t('settings.help')} onPress={() => router.push('/help')} testID="settings-help" />
        <ListItem icon="shield" title={t('settings.privacy')} onPress={() => router.push('/privacy')} />
        <ListItem icon="info" title={t('settings.aboutApp')} subtitle={t('settings.version', { v: version })} onPress={() => router.push('/about')} testID="settings-about" />
      </Card>
      <View>
        <Text variant="caption" muted center>
          {t('common.disclaimer')}
        </Text>
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title={t('settings.deleteTitle')}
        body={t('settings.deleteBody')}
        confirmLabel={t('settings.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (!wipeAllData()) {
            setDeleteFailed(true);
            return;
          }
          cancelAllReminders().catch(() => {});
          router.replace('/onboarding');
        }}
      />
    </Screen>
  );
}
