import { reloadAppAsync } from 'expo';
import { AccessibilityInfo } from 'react-native';

import { openExpoDriver } from '@/data/expoDriver';
import { applyDirection, deviceLanguage, type Lang } from '@/i18n';
import { initApp, updateSettings, useApp } from '@/state/store';
import { useSystemPrefs } from '@/theme';

import { configureNotifications } from './notifications';

/** Opens the local database and applies language direction. Runs once at startup. */
export function bootstrap(): void {
  if (useApp.getState().status !== 'loading') return;
  initApp(openExpoDriver(), { language: deviceLanguage() });
  const { status, settings } = useApp.getState();
  if (status !== 'ready') return;
  if (applyDirection(settings.language)) {
    // React Native reads the layout direction at startup; reload once to apply it.
    reloadAppAsync('layout-direction').catch(() => {});
  }
  configureNotifications();
  AccessibilityInfo.isReduceMotionEnabled()
    .then((reduceMotion) => useSystemPrefs.setState({ reduceMotion }))
    .catch(() => {});
}

export function subscribeSystemPrefs(): () => void {
  const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduceMotion) =>
    useSystemPrefs.setState({ reduceMotion }),
  );
  return () => sub.remove();
}

/** Switches language; reloads the app when the layout direction must change. */
export function changeLanguage(lang: Lang): void {
  updateSettings({ language: lang });
  if (applyDirection(lang)) reloadAppAsync('layout-direction').catch(() => {});
}
