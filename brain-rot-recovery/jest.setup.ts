// Global test setup. Native Expo modules are mocked by the jest-expo preset.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Error: 'error', Warning: 'warning' },
}));

// Network must never be needed for the core app (offline-first). Any accidental
// fetch in a test fails loudly.
const blockedFetch = jest.fn(() => Promise.reject(new Error('Network access is not allowed in tests')));
(globalThis as { fetch: unknown }).fetch = blockedFetch;
