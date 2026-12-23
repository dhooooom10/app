import { useFonts } from 'expo-font';
import { SplashScreen, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bootstrap, start, subscribeSystemPrefs } from '@/features/bootstrap';
import { useT } from '@/i18n';
import { useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Button, Text } from '@/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'Plex-Regular': require('../../assets/fonts/IBMPlexSansArabic_400Regular.ttf'),
    'Plex-Medium': require('../../assets/fonts/IBMPlexSansArabic_500Medium.ttf'),
    'Plex-SemiBold': require('../../assets/fonts/IBMPlexSansArabic_600SemiBold.ttf'),
    'Plex-Bold': require('../../assets/fonts/IBMPlexSansArabic_700Bold.ttf'),
  });
  const status = useApp((s) => s.status);

  useEffect(() => {
    start();
    return subscribeSystemPrefs();
  }, []);

  const ready = (fontsLoaded || !!fontError) && status !== 'loading';
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      {status === 'error' ? <StartupError /> : <AppStack />}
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
