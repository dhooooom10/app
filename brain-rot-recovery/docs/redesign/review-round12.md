# MIND RESET: release UX review (round 12, web build captures)

Reviewer: independent senior product designer, premium-ux-reviewer method and rubric.
Profile: Modern consumer app. Gate: 85/100 or more, no open P0/P1, no dimension below 5.
Evidence looked at: all 225 screens in `after12/` (8 variants: ar/en x dark/light x 360x640/430x932, incl. 08-checkin-results), 57 reduced-motion screens in `after12-reduce/`, 64 game-state screens in `games12/ar|en` (+ checks.txt, 20/20 PASS each), `a11y12.json` (168 checks), `fps12.log`, DESIGN-SYSTEM.md, CONTRAST.md, the game-kit component sheets, and source where behaviour had to be confirmed. Helpers (composites, pixel sampler, CVD simulation) are in `/tmp/claude-0/s/344122413877/scratchpad/ux12/`.

## 1. Score

| # | Dimension | Score | Basis |
|---|---|---|---|
| 1 | Clarity & hierarchy | 8 | One clear primary action on every screen (Start training, Continue, Start, Play again). Today and Progress are long but well sectioned. Today's focal point at 0/5 is a large grey ring; "View plan" opens a screen called "Daily training". |
| 2 | Layout & spacing | 8 | 16 px margins, 4 px rhythm and pinned footers are consistent across 225 screens. Small misses at 360 px: two inset mismatches (62 px and 19 px), one meta line that wraps, a hero text column that forces early wraps. |
| 3 | Typography | 8 | One family (IBM Plex Sans Arabic), clear scale, tabular figures, tall Arabic lines, no tracking or caps on Arabic. Orphans on two titles at 360 px; Arabic weekday labels stay at 13 px although Arabic captions are 14 px everywhere else. |
| 4 | Color & contrast | 9 | 0 text-contrast failures in 168 checks; my samples agree. Semantic and restrained (teal action, amber reward only, rose miss with icon). Dark mode is designed, light is equal quality. Only miss: onboarding page dots at 1.34:1 / 1.66:1. |
| 5 | Components & consistency | 9 | One kit, one hand-drawn icon set (2 px stroke, round caps), consistent radii, mirrored toggles, same footer pattern everywhere. Settings > Notifications breaks the drill-in pattern by switching tabs. |
| 6 | States & feedback | 9 | Designed empty states (Today, Progress, charts, Most improved, badges), disabled Continue with a reason, first-visit vs returning how-to, countdown, pause and auto-pause, quit and delete confirmations, staged result with encouragement tied to accuracy. |
| 7 | Accessibility | 8 | 0 failing automated checks (names, targets under 44 px, overflow, lang/dir), 48 dp targets, reduce motion honoured, correct/miss/lock/selection never colour-only, CVD-safe Pattern Recognition palette, figure descriptions for screen readers. Large text only verified to 130%; system Dynamic Type capped at 160%. VoiceOver not run. |
| 8 | Responsive & mobile | 9 | No horizontal overflow at 360 or 430 (or at 130%), bottom-anchored thumb actions, sticky filters, scroll fades instead of hard cuts, FlatList for the 28-game library. |
| 9 | RTL & localization | 9 | Real mirroring (chevrons, toggles, bars filling from the right, chart time axis right to left, game sequence rows reversed, game header X at inline start), bidi isolates on ranges and signed numbers, correct Arabic plurals, natural copy. Onboarding art half-mirrored; Arabic axis words small. |
| 10 | Motion & performance | 9 | 5 measured animations at 60 fps, 0 frames over 33 ms, worst 17 ms. One purposeful loop (breathing orb), stills with reduce motion; result reveal and medal unlock just appear. |
| | **Total** | **86 / 100** | |

**Verdict: PASS against the gate (86 >= 85, no P0 or P1 open, lowest dimension 8).** The margin is one point. The NOT VERIFIED items (VoiceOver, devices, large text beyond 130%) are the main remaining risk; a defect found there could pull Accessibility to 7 and the total under 85.

## 2. Top fixes that would raise the score most

1. **Large-text pass (P2-1).** Capture result, game play, onboarding and check-in results at in-app 1.3 x system 1.6 (about 2.1x), fix what breaks, and raise the body/heading cap from 1.6 to 2.0. Accessibility +1, Responsive +0.5.
2. **360 px typography and alignment sweep (P3-2, P3-3).** Orphan control on titles, a wider hero text column, one-line training meta, align the up-next description and the Wellness break tip with their neighbours. Layout +1, Typography +0.5.
3. **Keep Settings > Notifications inside Settings and unify "plan / training" naming (P2-2, P3-6).** Components +0.5, Clarity +0.5.
4. **Give the Today hero at 0/5 a focal point that is not a grey ring (P3-1).** Clarity +0.5.
5. **Three one-line fixes (P2-3, P3-4, P3-5):** page dots to `trackStrong`, Arabic axis labels to 14 px, intro art follows layout direction. Accessibility and RTL +0.5.

## 3. Findings by severity

### P0
None.

### P1
None. I looked specifically for WCAG AA failures (text and non-text contrast from pixels, target size, names, colour-only meaning, timing, flashing) and for broken main journeys (onboarding, Today, daily training, free play, result, progress, wellness, settings); none found.

### P2

**[P2-1] Large text verified only to 130%, and system Dynamic Type is capped at 160% | all screens; most exposed: 28-game-result.png, 27-game-playing.png, games12 f-result, 08-checkin-results.png, onboarding 01-04 @ 360x640, both themes, ar+en**
Evidence: `src/ui/Text.tsx:18` sets `maxFontSizeMultiplier={1.6}` on every Text; chart axes are capped at 1.2 (`src/ui/Charts.tsx:25,59`). `a11y12.json` runs 1.3 scale on 16 routes only (no `/game (result)`, no play states, no onboarding, no check-in results). Seniors start at in-app 1.15 (`src/app/onboarding/age.tsx:23`, `src/core/catalog.ts:105`), so a senior with iOS Larger Text gets 1.15 x 1.6 = 1.84x, a combination never captured. The result ring puts `display` (34 px) text inside a 112 px ring (`src/games/GameResultView.tsx`, ProgressRing size `compact ? 112 : 132`).
Why it matters: iOS accessibility text sizes go well past 160%; users who rely on them (the 60+ group the app explicitly invites) get capped text, and the combined in-app x system size is untested on the screens with the tightest layouts (ring numbers, 2-column StatStrip, 2x2 choice grids).
Fix: add a capture/a11y pass at in-app 1.3 with a simulated system scale of 1.6 for result, play, onboarding and check-in; make ring numbers `adjustsFontSizeToFit` with `numberOfLines={1}`; let `StatStrip` stack its columns above about 1.6x; then raise the cap in `Text.tsx` to 2.0 for body and headings (keep 1.6 for in-game stimuli if needed).
Effort: M

**[P2-2] Settings > Notifications leaves Settings and switches to the Wellness tab | 19-settings.png -> 19a-settings-notifications.png @ all sizes, themes, languages**
Evidence: `src/app/settings.tsx:79` `router.push({ pathname: '/(tabs)/wellness', params: { section: 'reminders', ... } })`. The row is a `ListItem` with a drill-in chevron like every other Settings row, but 19a shows the Wellness tab selected, no header and no back control.
Why it matters: the same control does a different thing; on iPhone there is no hardware back, so the user has to go Profile > Settings again to finish what they were doing. Cross-tab jumps from a pushed screen break the navigation model people rely on.
Fix: show the two reminder `ToggleRow`s (and the time picker) inline in the Settings "Feedback" card, sharing state with Wellness; or push a `/reminders` stack screen with a back arrow. If the jump stays, change the row to an explicit link ("Reminders are in Digital wellness") without the chevron.
Effort: S to M

**[P2-3] Onboarding page dots below 3:1 | 02-onboarding-intro.png @ all sizes, both themes, ar+en**
Evidence: `src/app/onboarding/intro.tsx:91` paints inactive dots with `c.border`. Measured: #353D4D on #0E1624 = 1.66:1 (dark), #DAD7CF on #F9F7F1 = 1.34:1 (light). The active pill passes (#37D8C9 10.21:1, #02736E 5.33:1) and differs by shape, so the current position is readable; only "how many slides are left" is faint. The row is hidden from screen readers, so nothing else gives the count.
Why it matters: low-vision users cannot see that the intro has three slides (WCAG 1.4.11 territory for the supplementary part; not a blocker because Next and Skip work).
Fix: `backgroundColor: k === i ? c.primary : c.trackStrong` (3.90:1 dark, 3.39:1 light per CONTRAST.md). Optionally expose "1 of 3" to VoiceOver.
Effort: S

### P3

**[P3-1] Today at 0/5: the focal point is a 124 px grey ring | 05-today-empty.png, 10-today.png @ all variants**
Evidence: ring measured 124 px wide with about 12 px stroke (en-dark-large 10-today x 16-139); all five segments are `trackStrong` until an exercise is done (`src/app/(tabs)/index.tsx:93`). In light theme it is a heavy #89867E donut on warm paper.
Why it matters: the first thing a returning user sees each morning reads as "empty/disabled" rather than "ready"; it competes with the teal Start training button for attention.
Fix: thinner pending strokes (6 to 8 px) in `trackStrong`, or draw pending segments as category-coloured outlines (keep 3:1), and show the next exercise's glyph in the centre with "0/5" below it.
Effort: S

**[P3-2] Orphans and early wraps at 360 px | 28-game-result.png en-light-small, games12/en *-f-result; 10-today.png ar-*-small; 12-training.png en-*-small**
Evidence: result title wraps "Every session builds the / habit."; Arabic hero wraps "خطوة / صغيرة اليوم." (one word on line 1) because the text column beside the ring is about 130 px; training meta "Exercise 4 · Processing speed" wraps to two lines and makes that row taller than the others.
Why it matters: small but visible polish loss on the most-seen screens at the smallest supported width.
Fix: `lineBreakStrategyIOS="push-out"` on `title`/`display` Text (iOS avoids orphans), shrink the hero ring to 112 px under 380 px width, and give the training meta `numberOfLines={1}` with the short category name ("Speed") in that line.
Effort: S

**[P3-3] Two inset mismatches | 12-training.png (all variants); 18-wellness-scrolled.png (all variants)**
Evidence: up-next card title starts at x = 96 but its description at x = 34 (en-dark-small), so the description slides under the glyph tile. Wellness "Take a break" tip text starts at x = 68 while the checklist rows directly below start at x = 49 (en-light-small), with icons at x = 24 vs 19.
Why it matters: adjacent blocks on one screen do not share an edge; reads as unfinished at close inspection.
Fix: put the up-next description inside the title column (same start as the title), and render the break tip with the same inline-icon row as the checklist (icon 20, gap 12).
Effort: S

**[P3-4] Onboarding intro art is half-mirrored in Arabic | 02-onboarding-intro.png ar-* (all)**
Evidence: `src/app/onboarding/intro.tsx:36` forces `direction: 'ltr'`, so Focus (lime) sits leftmost in Arabic too, while the Today carousel (10-today ar) and the Progress empty art (06-progress-empty ar) put Focus at the inline start (right). The Speed glyph inside the same row does mirror («).
Why it matters: the category order is part of the identity system; the first screen after language choice shows it backwards in Arabic, with one mirrored glyph.
Fix: remove `direction: 'ltr'` from the art row (the layout is symmetric, so only the order flips).
Effort: S

**[P3-5] Arabic weekday labels on charts stay at 13 px | 16-progress-scrolled.png ar-* (Daily view)**
Evidence: `src/theme/tokens.ts:132` `axis: { size: 13 }` in both languages; `arabicType` only enlarges `caption`. The Daily view labels are words (ثلاثاء، اثنين، أحد ...), not digits, and render visibly smaller than the 14 px Arabic captions around them.
Why it matters: the design system's own rule says Arabic reads smaller at the same size; these are the only Arabic words left at 13 px.
Fix: add `axis: { size: 14, line: 22 }` to `arabicType`; the existing measured "every other label" fallback in `Charts.tsx` already handles crowding.
Effort: S

**[P3-6] Naming and microcopy nits | 10-today.png, 12-training.png, 11-today-scrolled.png, 18-profile.png (en and ar)**
Evidence: Today button "View plan" (`i18n/en.ts:127`) opens a screen titled "Daily training" (`:151`), while results say "Next in today's plan". "Rank" (`:133, :138, :406`) suggests a leaderboard in an app with no other players. With no name set, the profile card's name slot shows "On this device" (`:394`) as if it were a name. Training subtitle has a comma splice: "Pause anytime, your progress is saved after each one." (`:152`).
Why it matters: one concept, one word; small wording seams add cognitive load for a tired audience.
Fix: title the training screen "Today's plan" (or label the button "View training"); consider "Stage" or "Tier" instead of "Rank" (Arabic: المرحلة); show "Your profile" with "Saved on this device" as the caption; "Pause anytime; your progress is saved after each one."
Effort: S

## 4. Noted, out of scope (not scored)

- **Game stimulus colours under colour-vision deficiency (pending the owner decision on Colour Focus, Odd One, Selective Attention, Spot the Difference, Visual Memory, Focus Timer).** Simulated (Machado 2009, full severity, CIELAB delta E 1976) on the `game` palette: deuteranopia blue vs purple 0.7 (dark) / 0.6 (light), pink vs gray 4.3, teal vs pink 8.3, red vs green 11.4; protanopia blue vs purple 11.6, green vs orange 12.8; tritanopia green vs teal 9.0 (dark) / 6.3 (light). Colour Focus draws ink from red, blue, green (levels 1-2), plus orange (3-6), plus purple (7+) (`src/games/color-focus/engine.ts:3,25`): red vs green is already weak for deuteranopes from level 1, and from level 7 a deuteranope cannot tell blue ink from purple ink. Its answer buttons are fine because they carry names. Selective Attention also mixes blue and purple. If the owner keeps these hues, a "colour-safe stimuli" option in Settings would protect difficulty for everyone else.
- Skill scores swing hard after one weak session (en-dark-small 15-progress: Focus 29 vs starting point 225). The screen already explains day-to-day variation; whether to smooth the score is a scoring decision.
- Also out of scope as instructed: the 2-up/2-down rule, default daily goal, keeping Gesture Handler, safety text wording, onboarding goal skills.

## 5. What is already good (keep)

- **A real system, applied everywhere.** "Geometric Calm" reads the same on all 225 screens: matte navy and warm paper, flat category blocks with ink, one teal action colour, amber only for rewards, dusty rose plus icon for misses. Dark mode is designed, not inverted; the light theme is equal quality (e.g. category buttons switch to the deep tone with light text, `skillAction`).
- **Contrast is measured, not hoped for.** 168 automated checks with 0 failures; my pixel samples match CONTRAST.md. Inactive states are deliberate: the goal step's disabled Continue measures 3.0:1 fill (dark) / 1.99:1 (light) with the reason under it ("Choose one to continue, or skip."). Off toggles are outlined in `textMuted` (8.14:1 dark, 7.05:1 light on surface), on toggles filled, thumb mirrored in Arabic.
- **Never colour alone.** Category = colour + glyph + pattern (+ sound); correct and not quite carry check and cross icons (game-kit sheet); locked badges keep their own icon plus a lock (glyph at 9.05:1 dark, 6.79:1 light); the selected tab fills its shapes; chart bars carry their values.
- **Pattern Recognition is genuinely CVD-safe.** Minimum simulated delta E between figure colours: dark 23.6 (protan), 28.9 (deutan), 22.6 (tritan); light 31.7, 26.6, 23.1. Every figure and option has a spoken description (`PatternRecognitionGame.tsx:45,60`).
- **Arabic is first-class.** Layout, icons and progress mirror correctly; sequences in games reverse so the "?" lands at the reading end; ranges and signed numbers are isolated ("سهل · 1-3", "+50 نقطة خبرة"); plurals are right (دقيقتين، 3 مرات، مرة واحدة، 10 دقائق، 15 دقيقة); copy is natural MSA, calm and second-person.
- **States are designed.** Progress empty art (five dashed skill columns), "A line needs at least two points", "No score has risen yet...", Today "None yet" badge, first-visit how-to vs collapsed "How to play" for returning players (20/20 PASS), countdown, pause with auto-pause on background, quit and delete confirmations with a failure message.
- **Honest, kind results.** Accuracy first in the category colour, speed only as a time, encouragement tied to accuracy (85% / 60% thresholds), rewards above the fold, "Next in today's plan" as the bridge, "a bit easier" when the level drops.
- **Motion with purpose.** 60 fps on idle Today, breathing orb, moving targets, card flip and staged reveal (0 long frames); a single loop (the breathing orb); reduce motion stills the orb at a fixed size and lets the words carry the rhythm (22-warmup in after12-reduce).
- **Mobile ergonomics.** Every primary action is bottom-anchored and full width; targets are at least 44 px in every audited screen (48 dp token); scroll fades signal more content instead of cutting a line.

## 6. NOT VERIFIED

- Physical iPhones: font rendering at 3x, safe areas and the home indicator, 120 Hz motion, haptics, sounds and the silent switch, notification permission prompt.
- VoiceOver (and TalkBack), reading order, spoken chart summaries, focus after navigation; Full Keyboard Access focus rings.
- Maestro end-to-end flows.
- System Dynamic Type at any size, and the in-app x system combination; 130% on result, game play, onboarding steps and check-in results.
- Screens and states not captured: Help, delete-data dialog, pause overlay, quit dialog, focus session running and finished, warm-up exercise phase, training complete / day done, reminder time picker, check-in tasks, level-up/level-down moments, badge unlock animation, in-game correct and not-quite feedback (seen only on the component sheet), the other 23 games.
- Where Back leads after Settings > Notifications.
- Performance on device (library scrolling with 28 live previews, cold start); fps figures are from headless web only.
