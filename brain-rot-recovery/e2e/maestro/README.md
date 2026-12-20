# Device flows (Maestro)

These flows drive a development or preview build on a real phone or emulator. They were written
alongside the redesign but could not be run in the cloud workspace (no Android emulator or iOS
simulator there), so treat them as ready to run, not as passed.

```bash
npx expo run:android            # or: eas build --profile preview, then install
maestro test e2e/maestro        # all flows
maestro record e2e/maestro/03-play-and-result.yaml   # a video of one flow
```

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
