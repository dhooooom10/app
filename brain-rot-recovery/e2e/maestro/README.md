# Device flows (Maestro)

These flows drive a development or preview build on a real phone or emulator. They were written
alongside the redesign but could not be run in the cloud workspace (no Android emulator or iOS
simulator there), so treat them as ready to run, not as passed.

```bash
npx expo run:android            # or: eas build --profile preview, then install
maestro test e2e/maestro        # all flows
maestro record e2e/maestro/03-play-and-result.yaml   # a video of one flow
```

**Free version.** Every `eas.json` profile builds with the free version on (3 free games a day, 13 locked
games, ads, purchases). A local `npx expo run:android` build has it off unless `EXPO_PUBLIC_PREMIUM_ENABLED=true`
is set. All flows run on either build. Each flow starts from a fresh install, so it runs on the install day (no
full-screen ad) and plays at most two free games. `10-every-game` opens games as part of training, which the daily
limit does not count: with the free version on and nothing bought, its 13 full-version games show their locked
screen instead of being played. To play those 13 on a store build, buy the full version once with a store test
account (Sandbox on iPhone, license testing on Google Play: no money is taken), then run it again.
`16-free-version` needs the free version on.

Every `id:` is a React Native `testID` from the app. `_onboard-en.yaml` and `_onboard-ar.yaml`
are shared sub-flows.

| Flow | Checks |
|---|---|
| 01-first-run | language, intro, goal, age, skip the check-in, Today with the daily plan, challenge and stats |
| 02-library-filters | skill and level filters, the designed empty state and its reset |
| 03-play-and-result | how-to on first visit, countdown, play, staged result with accuracy, rewards and actions |
| 04-memory-flip | the 3D card turn (screenshots mid-turn and after) |
| 05-auto-pause | the game pauses when the app goes to the background and resumes |
| 06-achievements | tiers, "closest to unlocking" and "how to earn it" |
| 07-wellness-breathing | wellness tab, breathing phases change after about 4 s and 6 s, focus session runs |
| 08-arabic-reduce-motion | Arabic layout with reduce motion and relaxed timers switched on in Settings |
| 09-assessment | first run with the five-task check-in, baseline results, then Today |
| 10-every-game | all 28 games played to a result; with the free version on and nothing bought, 15 played and 13 locked (long: about 30 to 60 minutes) |
| 11-personal-best | the same game twice: first-session badge, then a new best or the best to beat |
| 12-language-theme | Dark and Light themes, then English → Arabic (the app reloads right-to-left) and back |
| 13-notifications | reminders off by default, on (system permission prompt), off again |
| 14-delete-data | delete all data: cancel keeps everything, confirm returns to first run |
| 15-help | Settings → Need help? in Arabic, emergency guidance first |
| 16-free-version | free games left on Games, a locked game opens the paywall, the daily limit after three free games, training still opens |

`_play-game.yaml` opens and plays the game named in `env.GAME`; `_play-open-game.yaml` plays the game already on screen; `_play-or-locked.yaml` (flow 10) opens a game in training and plays it, or checks its locked screen. `src/__tests__/maestro-flows.test.ts` checks
every flow statically on each test run: element ids exist in the app, sub-flows exist, deep links
open real routes, and `10-every-game` lists every game in the catalog.

## Checks Maestro cannot automate

Do these by hand on one Android phone and one iPhone, and note the result in `release/READINESS.md`.

| Check | Steps | Expected |
|---|---|---|
| Streak continues | Train today. Set the phone date to tomorrow (Settings → Date & time, automatic off), open the app, train. | Streak 2 days |
| Rest day | From a 2-day streak, skip one day (date +2), train. | Streak continues (one rest day is allowed) |
| Streak breaks | From a streak, skip two days (date +3), open the app. | Streak resets quietly, no message about losing it |
| Midnight | Leave the app open on Today at 23:59. | Within a minute after midnight, Today shows a new plan |
| Open from a reminder | Turn on the training reminder, set it to the next quarter hour (the time moves in 15-minute steps), lock the phone, wait, tap it. | It arrives on time with no sound, and tapping it opens the app |
| Largest text | System font size at maximum, then Settings → Text size → Largest. | No clipped buttons or overlapping text on Today, a game, results, Settings |
| Rotation | Rotate while on Today and in a game. | Stays portrait (the app is locked to portrait) |
| Tablet or foldable (Android 16) | On a tablet or an unfolded phone, rotate to landscape on Today, Games and in a game. | Android 16 ignores the portrait lock on screens 600dp and wider: content stays a centred column (at most 720 wide) and the game fits |
| Upgrade | Install the previous build, play a game, install the new build over it. | Results, streak and settings are kept |

Set the date back to automatic after the streak checks.
