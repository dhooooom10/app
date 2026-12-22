import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { makeTranslator } from '@/i18n';
import { slotsForGoal } from '@/core/plan';
import { useApp } from '@/state/store';
import type { ReminderPref } from '@/state/models';

/**
 * Local notifications only (no server, no push tokens):
 *  - one optional daily training reminder,
 *  - one optional evening screen-break reminder.
 * Permission is requested only when the user turns a reminder on.
 */
const IDS = { training: 'training-reminder', screenBreak: 'screen-break-reminder' } as const;
const CHANNEL = 'reminders';

export function configureNotifications(): void {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export type PermissionResult = 'granted' | 'denied' | 'unsupported';

export async function ensurePermission(): Promise<PermissionResult> {
  if (Platform.OS === 'web') return 'unsupported';
  if (Platform.OS === 'android') {
    // Quiet reminders: without `sound: null` an Android channel plays the system sound.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
      showBadge: false,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'denied';
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted ? 'granted' : 'denied';
}

async function schedule(id: string, pref: ReminderPref, title: string, body: string) {
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  if (!pref.enabled) return;
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: pref.hour,
      minute: pref.minute,
      channelId: CHANNEL,
    },
  });
}

/** Re-schedules both reminders from current settings (call after any change). */
export async function syncReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  const { settings } = useApp.getState();
  const { t } = makeTranslator(settings.language);
  const minutes = slotsForGoal(settings.dailyGoalMinutes) * 3;
  await schedule(IDS.training, settings.trainingReminder, t('notifications.trainingTitle'), t('notifications.trainingBody', { n: minutes }));
  await schedule(IDS.screenBreak, settings.screenBreakReminder, t('notifications.breakTitle'), t('notifications.breakBody'));
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

export function openSystemSettings(): void {
  Linking.openSettings().catch(() => {});
}
