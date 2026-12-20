import { Tabs } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui';

const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  games: 'games',
  progress: 'chart',
  wellness: 'wellness',
  profile: 'user',
};

export default function TabsLayout() {
  const { c, type, reduceMotion } = useTheme();
  const { t } = useT();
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
          height: 70 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarLabelStyle: { fontFamily: type('caption').fontFamily, fontSize: 12, lineHeight: 18 },
        sceneStyle: { backgroundColor: c.bg },
        tabBarIcon: ({ color, size }) => <Icon name={TAB_ICONS[route.name] ?? 'home'} color={String(color ?? c.textMuted)} size={size - 2} />,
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
