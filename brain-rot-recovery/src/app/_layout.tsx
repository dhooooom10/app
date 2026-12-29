import { useFonts } from 'expo-font';
import { SplashScreen, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bootstrap, start, subscribeSystemPrefs } from '@/features/bootstrap';
import { useT } from '@/i18n';
import { updateSettings, useApp } from '@/state/store';
import { fontFamily, useTheme } from '@/theme';
import { BrandSplash, Button, chooseSplash, Text } from '@/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fontFamily.regular]: require('../../assets/fonts/IBMPlexSansArabic_400Regular.ttf'),
    [fontFamily.medium]: require('../../assets/fonts/IBMPlexSansArabic_500Medium.ttf'),
    [fontFamily.semibold]: require('../../assets/fonts/IBMPlexSansArabic_600SemiBold.ttf'),
    [fontFamily.bold]: require('../../assets/fonts/IBMPlexSansArabic_700Bold.ttf'),
  });
  const status = useApp((s) => s.status);
  const onboarded = useApp((s) => s.profile.onboarded);
  const reduceInApp = useApp((s) => s.settings.reduceMotion);
  const sound = useApp((s) => s.settings.sound);
  const revealSeen = useApp((s) => s.settings.revealSeen);
  const reduceSystem = useReducedMotion();
  const [splash, setSplash] = useState(true);

  useEffect(() => {
    start();
    return subscribeSystemPrefs();
  }, []);

  const ready = (fontsLoaded || !!fontError) && status !== 'loading';
  // The logo animation: in full the first time the app opens, short after that, a fade with reduce motion. It is
  // chosen once the stored settings are read (the database opens in milliseconds; the splash waits on its empty frame).
  const variant = chooseSplash({ status, onboarded, revealSeen, reduceSystem, reduceInApp });
  // Once seen (or skipped), the reveal does not come back: not on the next opening, and not after the reload that
  // applies Arabic's layout direction when it is picked on the first screen.
  const hideSplash = useCallback(() => {
    setSplash(false);
    if (variant === 'reveal') updateSettings({ revealSeen: true });
  }, [variant]);

  return (
    <SafeAreaProvider>
      {ready ? status === 'error' ? <StartupError /> : <AppStack /> : null}
      {splash ? (
        <BrandSplash
          variant={variant}
          appReady={ready}
          sound={sound}
          onDone={hideSplash}
          // The brand splash now covers the screen in the same colour, so the native one (background only) can go.
          onLayout={() => SplashScreen.hideAsync().catch(() => {})}
        />
      ) : null}
    </SafeAreaProvider>
  );
}

function AppStack() {
  const { c, scheme, reduceMotion } = useTheme();
  const { lang, rtl } = useT();
  // New screens enter from the reading end (from the left in Arabic); no slide when motion is reduced.
  const push = reduceMotion ? 'none' : rtl ? 'slide_from_left' : 'slide_from_right';
  const fade = reduceMotion ? 'none' : 'fade';
  // react-native-web resolves start/end styles from the nearest `dir`, not from <html dir>;
  // without this, logical insets and margins come out left-to-right in Arabic on web.
  const webDir = (Platform.OS === 'web' ? { dir: rtl ? 'rtl' : 'ltr', lang } : {}) as ViewProps;
  return (
    <View style={{ flex: 1 }} {...webDir}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        key={lang}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
          animation: push,
        }}
      >
        <Stack.Screen name="game/[id]" options={{ gestureEnabled: false, animation: fade }} />
        <Stack.Screen name="assessment" options={{ gestureEnabled: false, animation: fade }} />
        <Stack.Screen name="focus-session" options={{ gestureEnabled: false }} />
      </Stack>
    </View>
  );
}

/** The database could not be opened at startup. "Try again" re-runs startup. */
function StartupError() {
  const error = useApp((s) => s.error);
  return (
    <ErrorScreen
      detail={error}
      onRetry={() => {
        useApp.setState({ status: 'loading', error: null });
        bootstrap();
      }}
    />
  );
}

/**
 * Catches a crash while drawing any screen, so the person sees a calm message and a way back
 * instead of a blank screen. Nothing is sent anywhere (no crash reporting in 1.0).
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorScreen detail={error.message} onRetry={() => void retry()} />;
}

function ErrorScreen({ detail, onRetry }: { detail?: string | null; onRetry: () => void }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: c.bg }} testID="error-screen">
      <Text variant="title" center accessibilityRole="header">
        {t('common.errorTitle')}
      </Text>
      <Text muted center>
        {t('common.errorBody')}
      </Text>
      <Button label={t('common.retry')} icon="refreshCw" onPress={onRetry} testID="error-retry" />
      {__DEV__ && detail ? (
        <Text variant="caption" muted center>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}
