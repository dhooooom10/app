# MIND RESET design system

Direction B, "Geometric Calm" (chosen at the R2 stop; boards in `docs/redesign/directions/B-*.jpg`).

Matte navy (dark is the primary theme), flat saturated category blocks with dark ink on top, no glow, one
typeface. The audience may be tired, anxious or recovering, so the system stays calm: one accent per screen,
amber only for rewards, mistakes in dusty rose instead of red, and slow, quiet motion in Digital Wellness.

Every screenshot below comes from the showcase page (`src/app/showcase.tsx`), captured on the web build in
Arabic dark (left) and English light (right) with reduce motion on. To regenerate them:

```bash
EXPO_PUBLIC_SHOWCASE=1 npx expo export --platform web --output-dir dist-web
NODE_PATH=/opt/node-tools/node_modules node e2e/capture-design-system.js <out> ar
NODE_PATH=/opt/node-tools/node_modules node e2e/capture-design-system.js <out> en --light
```

The showcase is only built in development or with `EXPO_PUBLIC_SHOWCASE=1`; in a normal build `/showcase`
redirects to Today.

## Sources of truth

| What | File | Notes |
|---|---|---|
| Name and tagline | `src/constants/brand.ts` | `APP_NAME = 'MIND RESET'`, tagline «أعد تشغيل عقلك». Bundle and package ids are frozen there (`STABLE_IDS`) and never change. |
| Colours | `scripts/palette.mjs` → `src/theme/palette.generated.ts` | Written in OKLCH, exported as HEX ramps 50-900 plus semantic roles. Re-run `node scripts/palette.mjs` after any change; it fails if a contrast pair fails. |
| Contrast table | `docs/design/CONTRAST.md` | Generated with the palette. Every pair passes (4.5:1 text, 3:1 UI). |
| Tokens | `src/theme/tokens.ts` | The one file every colour and font is read from: the palette (re-exported), `markColors` (the logo's colours), `fixedColors`, font families, type scale, spacing, radius, elevation, `HIT` (48 dp). No other file writes a colour or a font name (`src/theme/__tests__/single-source.test.ts`). |
| Motion | `src/theme/motion.ts` | Durations, curves (and their `bezier` control points), springs, press scale. |
| Logo | `src/ui/brandMark.json` | The mark, the small mark (40 px and below), the logo animation's geometry and timings, and the outlined wordmark and tagline. Made by `tools-mindreset/brand_app.py` from the brand files (`mind-reset-brand/`); do not edit by hand. |
| App icon, splash image, favicon, notification icon | `scripts/gen-icons.py` | Draws them from `brandMark.json` in the palette's colours. Re-run after a change to either. |
| Flash safety | `src/theme/flashSafety.ts` | Limits every blink to fewer than 3 per second (tested). |
| Theme hook | `useTheme()` in `src/theme/index.ts` | `{ c, space, radius, motion, reduceMotion, type(), dur(), scheme, textScale }`. |

## Colour

![Colour roles](design/components/ar-dark-colors.jpg) ![Colour roles](design/components/en-light-colors.jpg)

| Role | Use | Never |
|---|---|---|
| `bg`, `surface`, `surfaceAlt` | Deep Navy (dark) or warm paper (light). Surfaces separate by tone and hairlines, not shadows. | `#000` / `#fff` |
| `track` | The empty part of a progress bar (about 1.6:1 on `bg` and `surface`), so a bar at 0 still reads as a bar. The value is always written beside it. | Controls and boundaries that must reach 3:1 (use `trackStrong`). |
| `trackStrong` | Non-text marks that must read at 3:1 (WCAG 1.4.11): the pending segments of Today's plan ring and the outline of an unselected radio. | Hairlines (they keep `border`). |
| `primary` | Neural Teal: brand actions outside games. No category shares this hue, so a category tile never reads as a button. | Inside a game (the category colour takes over). |
| `accent` | Energy Amber: XP, personal bests, badges, gold tier. | Selection, highlights, game feedback. |
| `success` / `miss` | Correct / not quite. `miss` is a dusty rose, always paired with an icon. | Harsh red, colour alone. |
| `wellness`, `wellnessSoft`, `wellnessBg` | Digital Wellness only: cooler and slower. | Rewards, games. |
| `skill`, `skillSoft`, `skillBlock` | Category colour for text, tints and flat blocks. `onSkillBlock` is the ink on a block. | More than one category colour as the accent of a screen. |
| `skillAction`, `onSkillAction` | A filled button in a category screen. Dark: the bright block with ink, like the primary button. Light: the deep category tone with light text, like the primary and wellness buttons, so every filled button in a theme has one treatment. | Tiles and headers (they use `skillBlock`). |
| `tier`, `tierSoft` | Bronze / silver / gold badges. Bronze is a dark copper, kept at least 0.1 (OKLab) from the Speed colour and from gold (tested). | Anything that is not an achievement. |
| `game` | Stimuli in every other game (red, blue, green, orange, purple, teal, pink, gray). Telling two of them apart is often the task, so each pair stays at least 20 apart in CIELAB for normal vision and under simulated protanopia, deuteranopia and tritanopia (`game-colours.test.ts`); lightness separates what hue cannot (dark: light green and teal, mid purple; light: deep green and purple). 3:1 on `surface`. | Brand or category roles. |
| `figure` | Pattern Recognition figures (blue, orange, purple, teal, red). Each pair stays at least 20 apart in CIELAB for normal vision and under simulated protanopia, deuteranopia and tritanopia (`figure-colours.test.tsx`); blue is the Logic colour, so colour-free puzzles stay in the category. | Any other game (they use `game`). |

One accent per screen: brand primary on Today and Library, the category colour inside a game and on its
result, wellness inside Digital Wellness. Electric Purple is the Memory category colour.

Inside a game the rule is enforced by the theme, not by each game: `GameShell` (and each library preview) provides
`AccentSkillContext`, and under it `useTheme()` returns `primary`, `primarySoft` and `onPrimary` as the category's
`skillAction`, `skillSoft` and `onSkillAction`. Game code may keep writing `c.primary`; it draws in the category colour.

Outside games, cards that point at a category (the daily challenge, "next in today's plan") are neutral surfaces with
the category colour only in a small glyph tile on `skillSoft`. The bright `skillBlock` is for the category tiles and
game headers. The plan ring shows exercises not done yet on a neutral track.

## Category identity

![Category identity](design/components/ar-dark-category.jpg) ![Category identity](design/components/en-light-category.jpg)

| Category | Colour | Shape and pattern | Glyph | Sound (`assets/sounds`, generated by `scripts/gen-sounds.mjs`) |
|---|---|---|---|---|
| Focus | lime (Signal Lime) | concentric rings | target | one long, pure high note |
| Memory | purple | 2×2 dot grid | four squares | an interval, then its echo |
| Logic | azure | triangles | nested triangle | two steady rising notes |
| Speed | peach | diagonal lines | double chevron | two short, bright clicks |
| Deep focus | pearl | moon and waves | moon over waves | a slow, soft open fifth |

Components: `CategoryTile`, `CategoryGlyph`, `CategoryPattern`, `SegmentRing` (`src/ui/CategoryArt.tsx`).
Every visual is drawn in code with `react-native-svg`; no emoji, no bitmap art.

## Typography

![Type scale](design/components/ar-dark-type.jpg) ![Type scale](design/components/en-light-type.jpg)

IBM Plex Sans Arabic is the only family, for Arabic and Latin (SIL Open Font License). The scale steps by
about 1.25. Arabic lines are tall (1.5-1.6×). Numbers use `number` / `numberXL` or
`fontVariant: ['tabular-nums']`, so scores and timers do not jitter. Never letter-spacing, uppercase or
italics on Arabic. Text scales with the system font size and the in-app size, and layouts are checked at 130%.
Arabic captions are one step larger (14 / 22, `arabicType` in `src/theme/tokens.ts`): Arabic letterforms read
smaller than Latin at the same size.

| Variant | Size / line | Weight |
|---|---|---|
| display | 34 / 48 | bold |
| title | 26 / 38 | bold |
| heading | 20 / 30 | semibold |
| body, bodyStrong | 16 / 26 | regular, semibold |
| label | 15 / 22 | medium |
| caption | 13 / 20 (Arabic 14 / 22) | regular |
| axis (chart labels, mostly digits) | 13 / 20 in both languages | regular, tabular |
| number, numberXL | 28 / 36, 48 / 58 | bold, tabular |

## Spacing, radius, elevation

- Space: 2, 4, 8, 12, 16, 24, 32, 48 (`xxs` to `xxxl`). Screens use 16 padding and vary gaps for rhythm.
- Radius: 12, 16, 22, 28, pill. Blocks are generous, controls one step smaller.
- Elevation: flat. `raised` is only for floating things (sheets, the flipped card in light mode).
- Touch targets: at least 48 dp (`HIT`); game choices are 56-64 dp.

## Buttons

![Buttons](design/components/ar-dark-buttons.jpg) ![Buttons](design/components/en-light-buttons.jpg)

`Button` (`src/ui/Button.tsx`): primary, primary with `skill` (inside a game or category), primary with
`wellness`, secondary, ghost, disabled (45% opacity, still dimmed with reduce motion), and `onBlock` (ink pill
on a category block). The press is a 0.97 scale on the UI thread (`PressableScale`); with reduce motion it
only dims. Labels are verbs. The play icon is not mirrored in Arabic.

## Progress and numbers

![Progress](design/components/ar-dark-progress.jpg) ![Progress](design/components/en-light-progress.jpg)

`SegmentRing` (one segment per exercise of today's plan; the cut is widened by the cap angle so gaps stay
visible), `ProgressRing`, `ProgressBar` (fills from the reading start, so from the right in Arabic) and
`StatStrip` (figures in equal columns between hairlines, with a hairline between columns; a word value such as the latest badge sits on its own row under the figures, so nothing is squeezed at 360 px; no hero-metric cards).

## Badge tiers

![Medals](design/components/ar-dark-medals.jpg) ![Medals](design/components/en-light-medals.jpg)

`Medal` (`src/ui/Medal.tsx`): a hexagon in the tier colour when earned. When not, a dashed outline with the
badge's own icon muted and a small lock at the corner, so each locked badge is still recognisable. On the result screen a new badge scales in once (600 ms, ease-out expo), and with reduce motion it
simply appears. Tiers are in `src/features/badges.ts`; they only group badges and change no rule.

## Game kit

![Game kit](design/components/ar-dark-game-kit.jpg) ![Game kit](design/components/en-light-game-kit.jpg)

`ChoiceButton` states: idle, selected (category accent), correct (green with a check), not quite (dusty
rose with a cross; never colour alone), dim. `FlipCard`: a 3D turn over 250 ms with a hidden back face, and
an instant change with reduce motion. Each game screen takes its category colour through
`GameSkillContext` / `useGameAccent()`.

## Digital Wellness

![Wellness](design/components/ar-dark-wellness.jpg) ![Wellness](design/components/en-light-wellness.jpg)

`BreathOrb` grows over 4 s on the in-breath and settles over 6 s on the out-breath (`duration.breatheIn` /
`breatheOut`, sine ease). It stays still with reduce motion, and the words carry the rhythm. `WellnessMark`
draws breath, focus and rest. This section plays no sounds and uses no haptics.

## Controls and surfaces

![Controls](design/components/ar-dark-controls.jpg) ![Controls](design/components/en-light-controls.jpg)

`Segmented`, `ToggleRow`, `OptionCard`, `Pill`, `Card` (tones: surface, alt, primary, accent, wellness) and
`EmptyState`. The last row shows the mirroring rule: chevrons and arrows mirror in Arabic; play and clock
icons do not.

- `ToggleRow`: the whole row (at least 48 dp) is one control with the `switch` role and its checked state.
  The switch is drawn, not native, so it matches the tokens on every platform: off is an outlined track with a
  muted thumb, on is a filled track with a thumb in the surface colour (light in the light theme, dark in the
  dark theme, as in Material 3), and the thumb travels toward the inline end, so it mirrors in Arabic. `wellness` uses the Digital Wellness colour.
- `OptionCard` selects in the primary tone; `wellness` gives the cool tone, used for choices inside Digital
  Wellness (the focus session length).
- `Segmented` items are 48 dp tall (`wellness` gives the cool track). The selected item is not only a lighter
  fill: it has a 1.5 px outline in `primary` (or `wellness`), at least 3:1 against the track (WCAG 1.4.11),
  and a semibold label. In the Library, selected chips are filled (the level chips in the text colour, the
  skill chips in their category colour); the drawn chips sit inside a 48 dp pressable, like the profile button.
- `OptionCard` takes `meta` for a short detail on the title line (the age range on the age step).
- `ScrollFade`: every scrolling screen with a sticky footer (and the result actions) fades content out over
  40 px above the footer instead of cutting through a line, which also says there is more to scroll.
- `EmptyState` takes `art` (a drawn visual) in place of an icon; Progress uses five empty skill columns.
- `TabIcon`: the tab bar does not use the stock icon set. Its five icons are drawn in the app's geometry
  (Today is the five-arc plan ring, Games the category shapes, Progress a rising line with nodes, Wellness a
  sprout, Profile a figure). The selected tab fills its inner shapes as well as taking the accent colour, so the
  selection is not shown by colour alone.
- `Icon` (`src/ui/iconData.ts`): every small glyph in rows, buttons and badges is drawn for this app on a 24 grid
  in the same hand (2 px stroke, round caps, the category primitives where they fit). No stock icon set remains.

## Brand

![Brand](design/components/ar-dark-brand.jpg) ![Brand](design/components/en-light-brand.jpg)

`BrandMark` and `BrandWordmark` (`src/ui/Brand.tsx`): the MIND RESET mark, the former ring of skill strokes
redrawn as a brain seen from above, in four strokes (Focus in the primary teal, Memory, Speed and Deep in their
skill colours), and the wordmark as outlines (MIND in Medium, RESET in Light; always Latin). At 40 px and below the
simplified mark is drawn. The full brand (lockups, colourways, misuse, motion, sound) is in the brand guide,
`mind-reset-brand/guide/mind-reset-brand-guidelines.pdf`.

**Opening (`src/ui/BrandSplash.tsx`).** The native splash shows the background only; the app then draws the animated
logo over itself while it loads, so nothing waits on the animation.

| Version | When | What | Length |
|---|---|---|---|
| reveal | first launch, until it has played to the end or been skipped once (`settings.revealSeen`; a reload to apply Arabic's direction does not replay it) | the former five-segment ring folds into the brain, the blue segment fades, the wordmark arrives; the sound logo plays (Sounds on, silent switch respected) | 1.45 s |
| short | every later launch | the brain draws itself on, stroke after stroke | 0.48 s |
| reduced | reduce motion (device or in-app) | the finished logo fades in (0.15 s) and holds still | 0.48 s |

A tap skips to the end. The splash leaves when its animation is over and the app is ready; if the app needs longer, the
finished logo stays. It follows the device's light or dark appearance, as the native splash does.

## Motion

| Token | ms | Use |
|---|---|---|
| fast | 150 | press, toggles, small colour changes |
| normal | 250 | most transitions, card flip, new game round |
| appear | 450 | things arriving (staged reveals) |
| appearSlow | 600 | larger reveals, badge unlock |
| calm | 900 | wellness |
| breatheIn / breatheOut | 4000 / 6000 | breathing |

- Curves: ease-out quart by default, ease-out expo for decisive arrivals, ease-in-out only for A-to-B moves.
  No bounce, no elastic; springs are near critically damped.
- Staged results reveal in 130 ms steps (`Reveal`): title, accuracy, rewards (XP, a new best, a new badge), figures, level, next game. Rewards come second so a new badge is seen above the actions without scrolling. Speed is shown as the average response time only, never as a bar: a bar filled fastest for quick tapping even when accuracy was low.
- Screen transitions: pushed screens enter from the reading end (from the left in Arabic); games and the
  check-in cross-fade; tabs cross-fade.
- Reduce motion (device setting or the in-app switch): no slides, scales or flips, no screen transitions;
  presses only dim and reveals just appear.
- Flashing: never more than 3 flashes per second and no black/white strobing (`flashSafety.ts`, tested).

## Sound and haptics

| Event | Haptic (`src/ui/haptics.ts`) | Sound (`src/ui/sound.ts`) |
|---|---|---|
| choice, toggle | selection tick | none |
| correct | light impact | two short rising notes |
| not quite | soft impact (not the error buzz) | one low, rounded note that slides down a little |
| round finished | light impact if accuracy ≥ 60% | three-note completion chime |
| badge or personal best | success notification (the strongest) | a longer four-note chime |
| starting a game | none | the category sound |
| first launch of the app | none | the sound logo, with the logo animation |

Sounds can be turned off in Settings, respect the phone's silent switch, and mix with other audio instead of
pausing it. Haptics can be turned off too. Neither ever plays in Digital Wellness.

## Right-to-left

- The root view carries `dir` and `lang` on web, so logical start/end styles resolve correctly; native uses
  React Native's RTL with `swapLeftAndRightInRTL`.
- Areas that use physical coordinates (the moving-target arena) set `direction: 'ltr'` so nothing drifts out.
- Number ranges and signed numbers inside Arabic copy are wrapped in an isolate (U+2066 … U+2069), for
  example `'سهل · \u20661-3\u2069'` and `'\u2066+{n}\u2069 نقطة خبرة'`. Without it the bidi algorithm reorders
  "4-6" to "6-4" and moves the plus sign. Use an ASCII hyphen, never an en dash.
- A sentence must not end on a Latin run in Arabic copy (it lands on the wrong side).

## Accessibility

- AA contrast for every pair (`docs/design/CONTRAST.md`).
- 48 dp minimum touch targets, and every pressable has a role and a label.
- Never colour alone: correct and not quite carry icons, locked badges a lock, progress a number.
- Text scaling to 130% without clipping; the results screen scrolls with fixed actions.
- Cognitive load: one primary action per screen (training shows one up-next card; the other exercises are
  compact rows, and the footer button starts the next one), a short how-to the first time (one tap away after), a
  relaxed timer mode, and no countdown pressure in Digital Wellness.

## Dependencies added for the redesign

| Package | Why | Licence |
|---|---|---|
| react-native-reanimated 4.7.1 + react-native-worklets 0.13.3 | UI-thread motion: press, flips, reveals, breathing, medal unlock | MIT |
| react-native-gesture-handler ~3.3.0 | Requested in the brief for off-thread gestures. No screen needs a drag or swipe yet, so it is installed but not wired (no `GestureHandlerRootView`). It can be removed if no gesture is planned. | MIT |
| expo-audio ~58.0.12 | Short event sounds with mute and silent-mode respect | MIT |

No Skia, Lottie, chart suite or UI kit was added.
