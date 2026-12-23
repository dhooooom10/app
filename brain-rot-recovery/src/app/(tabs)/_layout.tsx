import { Tabs } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { useTextZoom, useTheme } from '@/theme';
import { TabIcon, type TabIconName } from '@/ui';

/**
 * Tab labels follow the text size up to 1.1x and the bar grows with them. Past that "Progress" and "Wellness" no longer
 * fit a fifth of a 360 px phone, so they stop growing instead of being cut off; screen readers read the full names.
 */
export const TAB_LABEL_MAX = 1.1;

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
  const grow = Math.min(TAB_LABEL_MAX, Math.max(1, useTextZoom()));
  const labelSize = Math.round((ar ? 14 : 13) * grow);
  const labelLine = Math.round((ar ? 20 : 18) * grow);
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
          height: (ar ? 72 : 70) + (labelLine - (ar ? 20 : 18)) + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: { fontFamily: type('caption').fontFamily, fontSize: labelSize, lineHeight: labelLine },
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
