// Global test setup. Native Expo modules are mocked by the jest-expo preset.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Error: 'error', Warning: 'warning' },
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft', Rigid: 'rigid' },
}));

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(() => Promise.resolve()), remove: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));

// Network must never be needed for the core app (offline-first). Any accidental
// fetch in a test fails loudly.
const blockedFetch = jest.fn(() => Promise.reject(new Error('Network access is not allowed in tests')));
(globalThis as { fetch: unknown }).fetch = blockedFetch;

// React Native's test window reports a system text size of 2×; a phone at its default size reports 1×. Tests of large
// text set their own size (src/ui/__tests__/large-text.test.tsx).
{
  const { Dimensions } = jest.requireActual<typeof import('react-native')>('react-native');
  const w = Dimensions.get('window');
  const s = Dimensions.get('screen');
  Dimensions.set({ window: { ...w, fontScale: 1 }, screen: { ...s, fontScale: 1 } });
}

// Store purchases and ads are native: tests get stand-ins that record calls. Each test sets what the store returns.
jest.mock('expo-iap', () => ({
  ErrorCode: { UserCancelled: 'user-cancelled', Pending: 'pending', AlreadyOwned: 'already-owned' },
  initConnection: jest.fn(() => Promise.resolve(true)),
  purchaseUpdatedListener: jest.fn(() => ({ remove: jest.fn() })),
  purchaseErrorListener: jest.fn(() => ({ remove: jest.fn() })),
  fetchProducts: jest.fn(() => Promise.resolve([])),
  getAvailablePurchases: jest.fn(() => Promise.resolve([])),
  requestPurchase: jest.fn(() => Promise.resolve(null)),
  finishTransaction: jest.fn(() => Promise.resolve()),
  restorePurchases: jest.fn(() => Promise.resolve()),
  deepLinkToSubscriptions: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-google-mobile-ads', () => {
  const ad = () => ({
    loaded: false,
    load: jest.fn(),
    show: jest.fn(() => Promise.resolve()),
    addAdEventListener: jest.fn(() => jest.fn()),
    removeAllListeners: jest.fn(),
  });
  const sdk = { setRequestConfiguration: jest.fn(() => Promise.resolve()), initialize: jest.fn(() => Promise.resolve([])) };
  return {
    __esModule: true,
    default: () => sdk,
    AdEventType: { LOADED: 'loaded', ERROR: 'error', CLOSED: 'closed' },
    RewardedAdEventType: { LOADED: 'rewarded_loaded', EARNED_REWARD: 'rewarded_earned_reward' },
    AdsConsent: {
      gatherConsent: jest.fn(() => Promise.resolve({ canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' })),
      showPrivacyOptionsForm: jest.fn(() => Promise.resolve({})),
    },
    AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED', NOT_REQUIRED: 'NOT_REQUIRED', UNKNOWN: 'UNKNOWN' },
    MaxAdContentRating: { G: 'G', PG: 'PG', T: 'T', MA: 'MA' },
    TestIds: { INTERSTITIAL: 'test-interstitial', REWARDED: 'test-rewarded' },
    InterstitialAd: { createForAdRequest: jest.fn(ad) },
    RewardedAd: { createForAdRequest: jest.fn(ad) },
  };
});
