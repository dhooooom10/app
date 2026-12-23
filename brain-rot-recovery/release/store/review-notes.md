# Reviewer notes

Paste into App Store Connect, App Review Information, Notes; and into Play Console, App content, App access ("All functionality is available without special access").

Sign-in required: **No**. Demo account: not needed.

```
MIND RESET works fully offline. There is no sign-in, account or server, so no demo account is needed. Everything is free; there are no in-app purchases, ads or tracking.

How to reach each feature:
1. First launch: choose a language, read three short intro screens, pick a goal and an age group, then take the 6-minute starting check-in or tap "Skip for now".
2. Today tab: today's training and the daily challenge.
3. Games tab: all 28 games, filtered by skill and difficulty. Each game opens with "How to play"; pausing stops the timer.
4. Progress tab: charts built only from games played on this device. It is empty until you play a game.
5. Wellness tab: daily goal, a focus-session timer, a breathing warm-up and two optional reminders.
6. Profile tab: badges, the starting check-in, Settings, and the privacy policy. Settings has language, theme, text size, sound, vibration, reduce motion, "Need help?", About, and "Delete all my data".

Notifications: optional and off by default. The permission is requested only when a reminder is switched on in the Wellness tab.

Health: the app does not diagnose or treat anything and makes no medical claims. The notice "not a medical, diagnostic or treatment tool" appears in onboarding, on the Today and Profile screens, in Settings, in About, and in the store description. "Need help?" points people to local emergency numbers and professionals without listing specific numbers.

Audience: ages 13 and up. The app collects no personal data.
```

Notes on the text above, checked against the code on this branch:

| Claim | Where |
|---|---|
| Offline, no account or server | `cloudConfig()` returns null in 1.0 (`src/features/cloud/__tests__/config.test.ts`) |
| No purchases | `EXPO_PUBLIC_PREMIUM_ENABLED: "false"` in every `eas.json` profile; `/premium` redirects home (`app-flow.test.tsx`) |
| Disclaimer locations | `common.disclaimer` in `onboarding/intro.tsx`, `(tabs)/index.tsx`, `(tabs)/profile.tsx`, `settings.tsx`, `assessment.tsx`; About in `src/content/about.ts` |
| Notifications off by default, asked on enable | Wellness reminders (`remindersBody`), Maestro flow `e2e/maestro/13-notifications.yaml` |
| Delete all data | Settings, `deleteData`; Maestro flow `e2e/maestro/14-delete-data.yaml`, and `save-failure.test.ts` for a failed wipe |
