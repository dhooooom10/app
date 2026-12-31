import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { toLocalDate } from '@/core/dates';
import { REMINDER_DAYS_AHEAD } from '@/core/reminders';
import { updateSettings, useApp } from '@/state/store';
import { makeResult } from '@/test-utils/factories';
import { setupApp } from '@/test-utils/render';

import { ensurePermission, refreshTrainingReminder, syncReminders } from '../notifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily' },
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
}));

const N = Notifications as unknown as Record<string, jest.Mock>;

describe('reminder channel on Android', () => {
  const os = Platform.OS;
  beforeAll(() => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' }));
  afterAll(() => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os }));

  it('is created silent and without a launcher badge, as the reminders promise', async () => {
    await expect(ensurePermission()).resolves.toBe('granted');
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('reminders', expect.objectContaining({ sound: null, showBadge: false }));
  });
});

describe('daily training reminder (READINESS note 17)', () => {
  const os = Platform.OS;
  beforeAll(() => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'ios' }));
  afterAll(() => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os }));
  beforeEach(() => {
    jest.clearAllMocks();
    setupApp({ lang: 'en' });
    updateSettings({ trainingReminder: { enabled: true, hour: 19, minute: 0 } });
  });

  const morning = new Date(2027, 0, 10, 9, 30);
  const day = toLocalDate(morning.getTime());
  const trainingCalls = () => N.scheduleNotificationAsync.mock.calls.map((c) => c[0]).filter((r) => r.identifier.startsWith('training-reminder'));
  /** Today's training, all slots finished. */
  const finishToday = (size = 4) =>
    useApp.setState({
      results: Array.from({ length: size }, (_, i) => makeResult({ localDate: day, context: 'training', planDate: day, planSlot: i, planSize: size })),
    });

  it('is scheduled once per day ahead, today included, and the repeating alarm of earlier builds is removed', async () => {
    N.getAllScheduledNotificationsAsync.mockResolvedValueOnce([{ identifier: 'training-reminder' }, { identifier: 'screen-break-reminder' }]);
    await syncReminders(morning);
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith('training-reminder');
    const calls = trainingCalls();
    expect(calls).toHaveLength(REMINDER_DAYS_AHEAD);
    expect(calls[0].identifier).toBe(`training-reminder-${day}`);
    expect(calls[0].trigger).toEqual(expect.objectContaining({ type: 'date', channelId: 'reminders' }));
    expect((calls[0].trigger.date as Date).getHours()).toBe(19);
  });

  it("finishing today's training leaves today's reminder out; tomorrow's stays", async () => {
    await syncReminders(morning);
    jest.clearAllMocks();
    finishToday();
    await refreshTrainingReminder(morning);
    const calls = trainingCalls();
    expect(calls).toHaveLength(REMINDER_DAYS_AHEAD - 1);
    expect(calls.some((c) => c.identifier === `training-reminder-${day}`)).toBe(false);
    expect(calls[0].identifier).toBe('training-reminder-2027-01-11');
  });

  it('nothing changed since the last time: nothing is scheduled again', async () => {
    await syncReminders(morning);
    jest.clearAllMocks();
    await refreshTrainingReminder(morning);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('a reminder that is off is not scheduled, and is not touched at launch', async () => {
    updateSettings({ trainingReminder: { enabled: false, hour: 19, minute: 0 } });
    await refreshTrainingReminder(morning);
    expect(N.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    await syncReminders(morning);
    expect(trainingCalls()).toHaveLength(0);
  });
});
