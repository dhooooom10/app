import { Tabs } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { TabIcon, type TabIconName } from '@/ui';

const TAB_ICONS: Record<string, TabIconName> = {
  index: 'today',
  games: 'games',
  progress: 'progress',
  wellness: 'wellness',
  profile: 'profile',
};

export default function TabsLayout() {
  const { c, type, reduceMotion } = useTheme();
  const { t, lang } = useT();
  // Arabic labels take the Arabic caption size (14), as everywhere else; the bar grows by 2 px to fit.
  const ar = lang === 'ar';
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        // A short cross-fade between tabs; none when motion is reduced.
        animation: reduceMotion ? 'none' : 'fade',
        tabBarActiveTintColor: route.name === 'wellness' ? c.wellness : c.primary,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          // 28 icon + 18 label + 10 item padding + 12 bar padding + border.
          height: (ar ? 72 : 70) + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontFamily: type('caption').fontFamily, fontSize: ar ? 14 : 12, lineHeight: ar ? 20 : 18 },
        sceneStyle: { backgroundColor: c.bg },
        tabBarIcon: ({ color, focused }) => <TabIcon name={TAB_ICONS[route.name] ?? 'today'} color={String(color ?? c.textMuted)} focused={focused} />,
      })}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.today') }} />
      <Tabs.Screen name="games" options={{ title: t('tabs.games') }} />
      <Tabs.Screen name="progress" options={{ title: t('tabs.progress') }} />
      <Tabs.Screen name="wellness" options={{ title: t('tabs.wellness') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  );
}
