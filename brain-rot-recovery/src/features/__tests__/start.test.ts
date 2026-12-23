/**
 * On the web, expo-sqlite's synchronous calls fail until its worker has loaded, which showed the startup error
 * screen once in the evidence capture. start() waits for one async open there; Android and iOS start at once.
 */
// A database whose reads fail: startup then shows its error screen, which is all these tests need.
const mockOpenSync = jest.fn(() => ({
  execSync: () => {},
  runSync: () => {},
  getAllSync: () => {
    throw new Error('not a real database');
  },
  withTransactionSync: (fn: () => void) => fn(),
  closeSync: () => {},
}));
let mockResolveOpen: () => void = () => {};
const mockOpenAsync = jest.fn(() => new Promise<void>((r) => (mockResolveOpen = r)));
jest.mock('expo-sqlite', () => ({ openDatabaseSync: mockOpenSync, openDatabaseAsync: mockOpenAsync }));

function load(os: 'web' | 'ios') {
  jest.resetModules();
  const { Platform } = require('react-native');
  Platform.OS = os;
  const { start } = require('../bootstrap');
  const { useApp } = require('@/state/store');
  return { start, useApp };
}

describe('start', () => {
  const os = require('react-native').Platform.OS;
  afterEach(() => {
    require('react-native').Platform.OS = os;
    mockOpenSync.mockClear();
    mockOpenAsync.mockClear();
  });

  it('on the web, opens the database only after the worker has loaded', async () => {
    const { start, useApp } = load('web');
    start();
    expect(mockOpenAsync).toHaveBeenCalledTimes(1);
    expect(mockOpenSync).not.toHaveBeenCalled();
    expect(useApp.getState().status).toBe('loading');
    mockResolveOpen();
    await Promise.resolve();
    await Promise.resolve();
    expect(mockOpenSync).toHaveBeenCalledTimes(1);
  });

  it('on a phone, opens the database at once, with no async open', () => {
    const { start } = load('ios');
    start();
    expect(mockOpenSync).toHaveBeenCalledTimes(1);
    expect(mockOpenAsync).not.toHaveBeenCalled();
  });
});
