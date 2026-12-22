import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ensurePermission } from '../notifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3 },
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
}));

describe('reminder channel on Android', () => {
  const os = Platform.OS;
  beforeAll(() => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' }));
  afterAll(() => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os }));

  it('is created silent and without a launcher badge, as the reminders promise', async () => {
    await expect(ensurePermission()).resolves.toBe('granted');
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith('reminders', expect.objectContaining({ sound: null, showBadge: false }));
  });
});
