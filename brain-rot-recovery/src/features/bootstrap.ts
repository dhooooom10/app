import { reloadAppAsync } from 'expo';
import { AccessibilityInfo, AppState, Platform } from 'react-native';

import { openExpoDriver, storageReady } from '@/data/expoDriver';
import { applyDirection, deviceLanguage, type Lang } from '@/i18n';
import { initApp, retryPendingWrites, updateSettings, useApp } from '@/state/store';
import { useSystemPrefs } from '@/theme';

import { loadSession, syncIfDue } from './cloud/account';
import { monetizationOnActive, startMonetization } from './monetization';
import { configureNotifications, refreshTrainingReminder } from './notifications';

/** Starts the app: at once on Android and iOS; on the web once the database worker has loaded. */
export function start(): void {
  if (Platform.OS !== 'web') return bootstrap();
  storageReady().then(bootstrap, bootstrap);
}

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
  // Tops up the daily training reminder (one notification per day ahead; today's is left out once done).
  refreshTrainingReminder().catch(() => {});
  // The free version's limits, purchases and ads (only when switched on for the build).
  startMonetization();
  // Optional cloud sync: restore the session and sync quietly when due.
  loadSession()
    .then(() => syncIfDue())
    .catch(() => {});
  AccessibilityInfo.isReduceMotionEnabled()
    .then((reduceMotion) => useSystemPrefs.setState({ reduceMotion }))
    .catch(() => {});
}

export function subscribeSystemPrefs(): () => void {
  const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (reduceMotion) =>
    useSystemPrefs.setState({ reduceMotion }),
  );
  const app = AppState.addEventListener('change', (s) => {
    if (s !== 'active' || useApp.getState().status !== 'ready') return;
    // Saves that failed (for example, storage was full) are retried when the app comes back.
    if (useApp.getState().saveFailed) retryPendingWrites();
    syncIfDue();
    monetizationOnActive();
    refreshTrainingReminder().catch(() => {});
  });
  // Finishing today's training removes today's reminder.
  const results = useApp.subscribe((s, prev) => {
    if (s.results !== prev.results && s.status === 'ready') refreshTrainingReminder().catch(() => {});
  });
  return () => {
    sub.remove();
    app.remove();
    results();
  };
}

/** Switches language; reloads the app when the layout direction must change. */
export function changeLanguage(lang: Lang): void {
  updateSettings({ language: lang });
  if (applyDirection(lang)) reloadAppAsync('layout-direction').catch(() => {});
}
