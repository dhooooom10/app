import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { makeTranslator } from '@/i18n';
import { toLocalDate } from '@/core/dates';
import { completedPlanDays, slotsForGoal } from '@/core/plan';
import { trainingReminderTimes } from '@/core/reminders';
import { useApp } from '@/state/store';
import type { ReminderPref } from '@/state/models';

/**
 * Local notifications only (no server, no push tokens):
 *  - one optional daily training reminder, left out on a day whose training is already done (core/reminders),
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

/** One notification per day ahead, identified by its date (the repeating alarm of earlier builds is removed too). */
async function scheduleTraining(pref: ReminderPref, title: string, body: string, doneToday: boolean, now: Date) {
  const pending = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  for (const n of pending) {
    if (n.identifier.startsWith(IDS.training)) await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {});
  }
  if (!pref.enabled) return;
  for (const date of trainingReminderTimes(now, pref.hour, pref.minute, doneToday)) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${IDS.training}-${toLocalDate(date.getTime())}`,
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
}

/** What the training reminder depends on; when it has not changed, there is nothing to schedule again. */
let trainingKey = '';

function trainingState(now: Date) {
  const { settings, results } = useApp.getState();
  const day = toLocalDate(now.getTime());
  const doneToday = completedPlanDays(results).has(day);
  const pref = settings.trainingReminder;
  const key = [pref.enabled, pref.hour, pref.minute, settings.language, settings.dailyGoalMinutes, day, doneToday].join('|');
  return { settings, doneToday, key };
}

/** Re-schedules both reminders from current settings (call after any change). */
export async function syncReminders(now = new Date()): Promise<void> {
  if (Platform.OS === 'web') return;
  const { settings, doneToday, key } = trainingState(now);
  const { t } = makeTranslator(settings.language);
  const minutes = slotsForGoal(settings.dailyGoalMinutes) * 3;
  trainingKey = key;
  await scheduleTraining(settings.trainingReminder, t('notifications.trainingTitle'), t('notifications.trainingBody', { n: minutes }), doneToday, now);
  await schedule(IDS.screenBreak, settings.screenBreakReminder, t('notifications.breakTitle'), t('notifications.breakBody'));
}

/**
 * At launch, when the app comes back, and after each result: schedules the training reminder again when the day
 * changed or today's training was just finished. Does nothing for someone who never turned the reminder on.
 */
export async function refreshTrainingReminder(now = new Date()): Promise<void> {
  if (Platform.OS === 'web') return;
  const { settings, key } = trainingState(now);
  if (!settings.trainingReminder.enabled || key === trainingKey) return;
  await syncReminders(now);
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

export function openSystemSettings(): void {
  Linking.openSettings().catch(() => {});
}
