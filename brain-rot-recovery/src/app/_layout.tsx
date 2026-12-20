import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { bootstrap, subscribeSystemPrefs } from '@/features/bootstrap';
import { useT } from '@/i18n';
import { useApp } from '@/state/store';
import { useTheme } from '@/theme';
import { Text } from '@/ui';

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
    bootstrap();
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

function StartupError() {
  const { t } = useT();
  const { c } = useTheme();
  const error = useApp((s) => s.error);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: c.bg }}>
      <Text variant="title" center>
        {t('common.errorTitle')}
      </Text>
      <Text muted center>
        {t('common.errorBody')}
      </Text>
      {__DEV__ && error ? (
        <Text variant="caption" muted center>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
