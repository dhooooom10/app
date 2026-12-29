import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';

import { PREMIUM_ENABLED } from '@/core/entitlements';
import { mentionsCrisis } from '@/core/safety';
import { SELECTABLE_AGE_GROUPS, type AgeGroup } from '@/core/types';
import { cloudConfig } from '@/features/cloud/supabase';
import { useDerived, useToday } from '@/features/hooks';
import { useT } from '@/i18n';
import { updateProfile, useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Card, Icon, ListItem, ProgressBar, Screen, SectionTitle, Segmented, SupportNote, Text } from '@/ui';

export default function ProfileScreen() {
  const { t, rtl } = useT();
  const { c, space, radius, type } = useTheme();
  const day = useToday();
  const d = useDerived(day);
  const profile = useApp((s) => s.profile);
  const premiumActive = useApp((s) => s.premiumActive);
  const [name, setName] = useState(profile.displayName);
  const [focused, setFocused] = useState(false);
  const [saved, setSaved] = useState(false);
  // The name saves when editing ends; a short "Saved" line confirms it (read out politely by screen readers).
  const saveName = () => {
    const next = name.trim().slice(0, 40);
    if (next === useApp.getState().profile.displayName) return;
    updateProfile({ displayName: next });
    setSaved(true);
  };
  useEffect(() => {
    if (!saved) return;
    const id = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(id);
  }, [saved]);
  const inProgress = profile.assessmentStartedAt !== null;

  return (
    <Screen edges={['top']} testID="screen-profile">
      <Text variant="title" accessibilityRole="header">
        {t('profile.title')}
      </Text>

      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="user" color={c.primary} size={28} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="heading" numberOfLines={1}>
              {profile.displayName || t('profile.guest')}
            </Text>
            <Text variant="caption" muted>
              {t('profile.level', { n: d.level.level })} · {t('common.xp', { n: d.xp.total })}
            </Text>
          </View>
        </View>
        {/* XP is a reward: amber, as everywhere else. */}
        <ProgressBar value={d.level.progress} color={c.accent} />
        <Text variant="caption" muted>
          {t('profile.xpToNext', { n: d.level.levelSpan - d.level.intoLevel })}
        </Text>
        <Text variant="caption" muted>
          {t('profile.nameLabel')}
        </Text>
        <TextInput
          value={name}
          onChangeText={(v) => {
            setName(v);
            setSaved(false);
          }}
          onFocus={() => setFocused(true)}
          onEndEditing={saveName}
          onBlur={() => {
            setFocused(false);
            saveName();
          }}
          placeholder={t('profile.namePlaceholder')}
          placeholderTextColor={c.textMuted}
          maxLength={40}
          autoCorrect={false}
          accessibilityLabel={t('profile.nameLabel')}
          testID="profile-name"
          style={[
            type('body'),
            {
              minHeight: HIT,
              color: c.text,
              backgroundColor: c.surfaceAlt,
              // A visible edge at 3:1 (WCAG 1.4.11), and a teal edge while typing.
              borderWidth: focused ? 2 : 1,
              borderColor: focused ? c.primary : c.trackStrong,
              borderRadius: radius.md,
              paddingHorizontal: space.md - (focused ? 1 : 0),
              textAlign: 'auto',
              // An empty field has no text to guess a direction from, so the placeholder follows the app language.
              writingDirection: rtl ? 'rtl' : 'ltr',
            },
          ]}
        />
        {saved ? (
          <Text variant="caption" muted accessibilityLiveRegion="polite" testID="profile-name-saved">
            {t('profile.nameSaved')}
          </Text>
        ) : null}
        {mentionsCrisis(name) ? <SupportNote /> : null}
      </Card>

      <SectionTitle>{t('profile.ageGroup')}</SectionTitle>
      <Segmented<AgeGroup>
        options={SELECTABLE_AGE_GROUPS.map((g) => ({ value: g, label: t(`ageGroups.${g}`) }))}
        value={profile.ageGroup ?? 'adult'}
        onChange={(g) => updateProfile({ ageGroup: g })}
        testID="profile-age"
      />
      <Text variant="caption" muted>
        {t(`ageGroups.${profile.ageGroup ?? 'adult'}Note`)}
      </Text>

      <Card style={{ gap: 0 }}>
        <ListItem
          icon="gauge"
          title={inProgress ? t('profile.resumeCheckin') : profile.assessmentDone ? t('profile.retake') : t('profile.takeCheckin')}
          onPress={() => router.push('/assessment')}
          testID="profile-checkin"
        />
        <ListItem icon="trophy" title={t('profile.achievements')} subtitle={t('achievements.unlocked', { n: d.achievements.filter((a) => a.unlockedAt).length, total: d.achievements.length })} onPress={() => router.push('/achievements')} />
        <ListItem icon="settings" title={t('profile.settings')} onPress={() => router.push('/settings')} testID="profile-settings" />
        {cloudConfig() ? <ListItem icon="cloud" title={t('profile.account')} onPress={() => router.push('/account')} /> : null}
        {PREMIUM_ENABLED ? (
          <ListItem
            icon="crown"
            title={t('profile.premium')}
            subtitle={premiumActive ? t('profile.premiumActive') : undefined}
            onPress={() => router.push('/premium')}
            testID="profile-premium"
          />
        ) : null}
        <ListItem icon="shield" title={t('profile.privacy')} onPress={() => router.push('/privacy')} />
      </Card>
      <Text variant="caption" muted center>
        {t('common.disclaimer')}
      </Text>
    </Screen>
  );
}
