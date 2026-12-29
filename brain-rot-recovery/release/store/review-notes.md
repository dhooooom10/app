# Reviewer notes

Paste into App Store Connect, App Review Information, Notes; and into Play Console, App content, App access ("All functionality is available without special access").

Sign-in required: **No**. Demo account: not needed.

```
MIND RESET works offline. There is no sign-in, account or server, so no demo account is needed. There is no tracking and the app does not ask for tracking permission.

Free version and full version:
- Daily training (Today tab) is always free and not limited.
- Free play: 3 games a day (Games tab). After the third, the game opens a screen with three choices: watch an optional rewarded ad for one more game, see the full version, or go to today's training. The count resets at local midnight.
- 13 of the 28 games are in the full version only; they show a lock and open the same paywall.
- Ads (Google AdMob, non-personalized only): a full-screen ad may appear when leaving the result of every third free game, never during a game, never in the daily training, the breathing warm-up or the focus session, and never on the day the app is installed. In the EEA, UK and Switzerland, Google's consent form appears before any ad is requested; Settings has "Ad privacy choices" there.
- In-app purchases: "mindreset.pro.yearly" (auto-renewable subscription, 1 year) and "mindreset.pro.lifetime" (non-consumable). Either removes ads, opens all games and lifts the daily limit. The paywall is at Profile > Full version, shows the price from the store, the renewal terms, Restore purchases, Terms of use and the privacy policy. Settings also has Restore purchases.
- To see the paywall quickly: Games tab, tap any game with a lock.

How to reach each feature:
1. First launch: choose a language, read three short intro screens, pick a goal and an age group, then take the 6-minute starting check-in or tap "Skip for now".
2. Today tab: today's training and the daily challenge.
3. Games tab: all 28 games (13 with a lock in the free version), filtered by skill and difficulty. Its header says how many free games are left today. Each game opens with "How to play"; pausing stops the timer.
4. Progress tab: charts built only from games played on this device. It is empty until you play a game.
5. Wellness tab: daily goal, a focus-session timer, a breathing warm-up and two optional reminders.
6. Profile tab: badges, the starting check-in, Full version, Settings, and the privacy policy. Settings has language, theme, text size, sound, vibration, reduce motion, Full version and Restore purchases, "Need help?", About, and "Delete all my data".

Notifications: optional and off by default. The permission is requested only when a reminder is switched on in the Wellness tab.

Health: the app does not diagnose or treat anything and makes no medical claims. The notice "not a medical, diagnostic or treatment tool" appears in onboarding, on the Today and Profile screens, in Settings, in About, and in the store description. "Need help?" points people to local emergency numbers and professionals without listing specific numbers.

Audience: ages 13 and up. The app's own code collects no personal data; Google's ad software sends Google the technical data described in the privacy policy, for non-personalized ads only.
```

Notes on the text above, checked against the code on this branch:

| Claim | Where |
|---|---|
| Offline, no account or server | `cloudConfig()` returns null in 1.0 (`src/features/cloud/__tests__/config.test.ts`) |
| Free version, limit, ads, purchases | `EXPO_PUBLIC_PREMIUM_ENABLED: "true"` in every `eas.json` profile (`release-config.test.ts`); rules in `src/core/monetization.ts` (`monetization.test.ts`); screens and flows in `free-version.test.tsx`; ad timing in `after-result.test.ts` |
| Non-personalized ads, no tracking prompt | `requestNonPersonalizedAdsOnly: true` on every request (`src/features/monetization/ads.ts`); no `NSUserTrackingUsageDescription` and the advertising ID permission blocked (`release-config.test.ts`) |
| Disclaimer locations | `common.disclaimer` in `onboarding/intro.tsx`, `(tabs)/index.tsx`, `(tabs)/profile.tsx`, `settings.tsx`, `assessment.tsx`; About in `src/content/about.ts` |
| Notifications off by default, asked on enable | Wellness reminders (`remindersBody`), Maestro flow `e2e/maestro/13-notifications.yaml` |
| Delete all data | Settings, `deleteData`; Maestro flow `e2e/maestro/14-delete-data.yaml`, and `save-failure.test.ts` for a failed wipe |
