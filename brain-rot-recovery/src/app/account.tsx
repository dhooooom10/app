import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { cloudAvailable, deleteCloudAccount, requestCode, signIn, signOut, syncNow, useCloud } from '@/features/cloud/account';
import { cloudConfig } from '@/features/cloud/supabase';
import { useT } from '@/i18n';
import { useApp } from '@/state/store';
import { HIT, useTheme } from '@/theme';
import { Button, Card, ConfirmDialog, EmptyState, Header, Icon, Screen, Text } from '@/ui';

/** Optional account: email one-time code sign-in, sync, sign-out and account deletion. */
export default function AccountScreen() {
  const { t, date } = useT();
  const { c, space, radius, type } = useTheme();
  const ageGroup = useApp((s) => s.profile.ageGroup);
  const { session, syncing, lastSync, lastReport, error } = useCloud();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const inputStyle = [type('body'), { minHeight: HIT, color: c.text, backgroundColor: c.surfaceAlt, borderRadius: radius.md, paddingHorizontal: space.md }];
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch {
      setMessage(t('account.errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  let body: React.ReactNode;
  if (ageGroup === 'child') {
    body = <Notice icon="shield" text={t('account.childNotAllowed')} />;
  } else if (!cloudConfig() || !cloudAvailable()) {
    // No account in this version: a designed state that says where the progress lives, with the policy one tap away.
    body = (
      <EmptyState
        art={
          <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="shield" size={40} color={c.primary} />
          </View>
        }
        title={t('account.localTitle')}
        body={t('account.notConfigured')}
        action={<Button label={t('settings.privacy')} variant="secondary" icon="info" onPress={() => router.push('/privacy')} testID="account-privacy" />}
      />
    );
  } else if (session) {
    body = (
      <>
        <Card style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Icon name="cloud" color={c.primary} />
            <Text variant="label" style={{ flex: 1 }}>
              {t('account.signedInAs', { email: session.email })}
            </Text>
          </View>
          <Text variant="caption" muted>
            {lastSync ? t('account.lastSync', { time: date(lastSync) }) : t('account.neverSynced')}
          </Text>
          {lastReport ? (
            <Text variant="caption" muted>
              {t('account.syncDone', { up: lastReport.up, down: lastReport.down })}
            </Text>
          ) : null}
          {error ? (
            <Text variant="caption" color={c.danger}>
              {t('account.errorGeneric')}
            </Text>
          ) : null}
          <Button label={syncing ? t('account.syncing') : t('account.syncNow')} icon="refreshCw" loading={syncing} onPress={() => void syncNow()} testID="account-sync" />
          <Button label={t('account.signOut')} variant="secondary" icon="logOut" onPress={() => run(signOut)} />
        </Card>
        <Button label={t('account.deleteAccount')} variant="danger" icon="trash" onPress={() => setConfirmDelete(true)} />
      </>
    );
  } else {
    body = (
      <Card style={{ gap: space.md }}>
        <Text variant="label">{t('account.email')}</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder={t('account.emailPlaceholder')}
          placeholderTextColor={c.textMuted}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          accessibilityLabel={t('account.email')}
          style={[inputStyle, { writingDirection: 'ltr', textAlign: 'left' }]}
          testID="account-email"
        />
        {!sent ? (
          <Button
            label={t('account.sendCode')}
            icon="mail"
            loading={busy}
            disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
            onPress={() =>
              run(async () => {
                await requestCode(email);
                setSent(true);
                setMessage(t('account.codeSent', { email: email.trim() }));
              })
            }
          />
        ) : (
          <>
            <Text variant="label">{t('account.code')}</Text>
            <TextInput
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 8))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              accessibilityLabel={t('account.code')}
              style={[inputStyle, { writingDirection: 'ltr', textAlign: 'center', letterSpacing: 6 }]}
              testID="account-code"
            />
            <Button label={t('account.verify')} loading={busy} disabled={code.length < 6} onPress={() => run(() => signIn(email, code))} />
          </>
        )}
        {message ? (
          <Text variant="caption" muted>
            {message}
          </Text>
        ) : null}
      </Card>
    );
  }

  return (
    <Screen header={<Header title={t('account.title')} />} testID="screen-account">
      {/* The intro offers sign-in; without cloud in this build only the calm notice is shown. */}
      {cloudConfig() ? <Text muted>{t('account.intro')}</Text> : null}
      {body}
      <ConfirmDialog
        visible={confirmDelete}
        title={t('account.deleteAccountTitle')}
        body={t('account.deleteAccountBody')}
        confirmLabel={t('settings.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          void run(deleteCloudAccount);
        }}
      />
    </Screen>
  );
}

function Notice({ icon, text }: { icon: 'shield' | 'cloud'; text: string }) {
  const { c, space } = useTheme();
  return (
    <Card tone="alt" style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
      <Icon name={icon} color={c.primary} />
      <Text style={{ flex: 1 }}>{text}</Text>
    </Card>
  );
}
