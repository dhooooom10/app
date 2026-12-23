# MIND RESET: release UX review (round 13, web build captures)

Reviewer: independent senior product designer, premium-ux-reviewer method and rubric.
Profile: Modern consumer app. Gate: 85/100 or more, no open P0/P1, no dimension below 5.
Build: commit 1735fad on release/1.0.0 (web export `dist-web`, 11:02; the later commits change only store images and design sheets).

Evidence looked at (paths relative to `/tmp/claude-0/s/344122413877/scratchpad/`):
- All 225 screens in `r13/screens/` (8 variants: ar/en x dark/light x 360x640 / 430x932, plus `ar-light-large/08-checkin-results.png`), compared screen by screen with `after12/`; all 225 in `r13/screens-reduced/` (84 pixel differences, all data or orb phase, none layout).
- 66 game-state screens in `r13/games/ar|en/` and `r13/chain.log` (20/20 PASS per language).
- `r13/a11y13.json` and `a11y.log` (168 checks, 0 failures), `r13/fps13.log`, `r13/jest.txt` (117 suites, 718 tests pass), `r13/tsc.txt` and `r13/lint.txt` (both empty: clean).
- `release/store/framed/` (28 images), `docs/DESIGN-SYSTEM.md`, `docs/design/CONTRAST.md`, the component sheets in `r13/ds/`, the round-12 review, and source for every claimed change (`git diff 58dd53a 1735fad`).
- My own checks, helpers in `ux13/`:
  - `cvd.py`: independent colour-vision simulation (Machado 2009, full severity) with CIE76 and CIEDE2000 distances and WCAG contrast for the old and new game palettes.
  - `px.py`, `comp.py`, `sheet.py`: pixel sampling and 4-up composites (`ux13/comp/`).
  - `extra.js`: a11y inspection of the new `/reminders` screen in 4 variants, where Back leads, and the Today greeting with a name set (`ux13/extra/`).
  - `orange-ink.js`: plays Colour Focus perfectly twice to reach level 3 and captures an orange-ink trial in light theme (`ux13/extra/colour-focus-orange-ink-light.png`).
  - `bigtext.js`: a **system text size simulation**. It serves a copy of the web build (`ux13/dw/`) whose `Dimensions` report `fontScale` = 1.6 or 2.0 (so `useTextZoom`, the stacked StatStrip and the growing result ring react as on a phone) and multiplies every text element's size and line height by the same factor, as React Native does under `maxFontSizeMultiplier` 2. Screens in `ux13/big/` (`z130` = in-app 130% only, `z160` = system 160%, `z200` = system 200%, `z208` = in-app 130% x system 160%). Limits: web has no `adjustsFontSizeToFit`, the 1.2 cap on chart axes is not applied, and iOS tab labels do not scale on a phone (Large Content Viewer). This is strong evidence of layout behaviour, not a device test.

## 1. Score

| # | Dimension | Score | Basis |
|---|---|---|---|
| 1 | Clarity & hierarchy | 8 | One primary action per screen; Today at 0/4 now has a focal cue (thin line of the next exercise's colour); "View training" matches the screen it opens. Still: "plan" remains on results and check-in, Settings "Notifications" opens "Reminders", and the goal step offers "Focus" and "Deep focus" side by side. |
| 2 | Layout & spacing | 9 | Both round-12 inset mismatches are fixed and measured (up-next tagline starts at the title edge, x 94; Wellness tip and checklist text share x 68 with icons centred in one 40 px column). Ring 108 px under 380 px, Today buttons wrap cleanly. Only nit at default size: training row eyebrow truncated at 360 px English. |
| 3 | Typography | 8 | Default sizes are now very clean: no lone last words on Today or results, Arabic axis labels 14 px, one family, tabular figures. But the new last-two-words rule ignores text size and forces broken lines at large text (P1-2), and "one line" for training labels was reached by truncating the category name. |
| 4 | Color & contrast | 8 | Game colours are now genuinely colour-blind safe (independently confirmed, worst pair 21.5 CIE76 against 0.7 before). The same change pushed the light-theme orange ink to 2.90:1, below the 3:1 large-text minimum, in Colour Focus from level 3 (P1-1). 0 failures in 168 automated checks; page dots now 3.90:1 / 3.39:1. |
| 5 | Components & consistency | 9 | One kit and icon set throughout; Settings > Notifications is now a real drill-in with Back to Settings (4/4 runs). Small seams: row label vs screen title (Notifications / Reminders), "Deep Focus" vs "Deep focus" casing on one card. |
| 6 | States & feedback | 9 | Designed empty states, countdown, pause, first-visit vs returning how-to (20/20 PASS), staged result with stacked figures at large text. With 2-up / 2-down a level-up and a hold read the same ("Next time: level N"). |
| 7 | Accessibility | 7 | 0 failing automated checks (my run on `/reminders` too), 48 dp targets, reduce motion honoured, CVD-safe stimuli. System text now goes to 2x and the result screen adapts, but in simulation the Today hero breaks words from about 160% system text and Android tab labels clip (P1-2, P2-1). |
| 8 | Responsive & mobile | 9 | No horizontal overflow at 360/430, at in-app 130%, or in any simulated large-text run; bottom-anchored thumb actions; sticky filters and fades. Large-text layout problems are scored under Accessibility. |
| 9 | RTL & localization | 9 | Intro art, Sustained Attention letters and Arabic axis size are fixed; mirroring, bidi isolation and plurals stay correct. New find: the English greeting uses an Arabic comma when a name is set (P2-2). |
| 10 | Motion & performance | 9 | 5 measured animations at 60 fps, 0 frames over 33 ms, worst 17 ms; one purposeful loop (breathing orb), stills with reduce motion. Web timing only. |
| | **Total** | **85 / 100** | |

**Verdict: FAIL against the gate.** The total (85) meets the score bar exactly and no dimension is below 7, but two P1 findings are open: a WCAG 1.4.3 contrast miss introduced by the new game palette (P1-1, one value to change) and the Today hero breaking at large system text (P1-2, a layout change). Most round-12 findings are genuinely fixed; the score did not rise because the round introduced one regression and the large-text claim does not hold on the home screen.

## 2. Top fixes that would raise the score most

1. **P1-1: light orange ink to 3:1.** Change light `game.orange` from oklch(0.67 0.15 64) `#D37E07` to about oklch(0.66 0.16 64) `#D47800`: 3.02:1 on `bg`, and in my simulation every game-colour pair still stays at least 21.5 apart for normal vision, protanopia, deuteranopia and tritanopia. Add a test that Colour Focus inks reach 3:1 on `bg` in both schemes. Color +1, clears a P1. Effort S.
2. **P1-2: give the Today hero a large-text layout.** When `useTextZoom()` is 1.4 or more, put the ring above the greeting and headline (full width), and only join the last two words when the pair fits the column at the current size (or not at all above 1.2x). Accessibility +1, Typography +0.5, clears a P1. Effort M.
3. **P2-1: the rest of large text.** Android tab labels (fixed 70 px bar), training eyebrows and game header titles that truncate, the result figure that overlaps its ring stroke at 2x. Then confirm on a phone at iOS AX1/AX2 and Android 200%. Accessibility +0.5. Effort M.
4. **P2-2: greeting comma.** One string per language. RTL +0.5. Effort S.
5. **P3 naming sweep:** "plan" vs "training", Notifications vs Reminders, Deep focus casing, goal step labels. Clarity +0.5. Effort S.

## 3. Findings by severity

### P0
None.

### P1

**[P1-1] Colour Focus orange ink is 2.90:1 in light theme (below 3:1 for large text) | Colour Focus play, light theme, level 3 and up, ar + en**
Evidence: `ux13/extra/colour-focus-orange-ink-light.png` (reached level 3 after two 100% rounds; trial "Green" in orange ink). Pixel sample: ink `#D37E07` on `#F9F7F1` = **2.90:1**. The word is 52 px Plex Bold (`ColorFocusGame.tsx:108`), so the WCAG 1.4.3 minimum is 3:1. Orange enters the ink set at level 3 (`color-focus/engine.ts`: `COLOR_KEYS.slice(0, n)`, n = 4 for levels 3-6). Round 12's orange `#D27306` was 3.16:1; the new palette (`palette.generated.ts`, light `game.orange`) lowered it. Other inks pass: light red 4.08, blue 5.30, green 6.87, purple 10.32; all dark inks 3.56 or more. The automated audit cannot see this because it only captures a level-2 trial (red, blue, green). From level 8 a quarter of trials ask what the word says, so the word must also be read.
Why it matters: a strict failure of WCAG AA text contrast on a stimulus in the daily training rotation; the margin is small but the rule has no exception for game words.
Fix: light `game.orange` to oklch(0.66 0.16 64) (`#D47800`, 3.02:1; my CVD check keeps the closest pair at 21.5) or a slightly deeper amber if more margin is wanted, re-run `game-colours.test.ts`, and add a contrast assertion for `COLOR_KEYS` against `bg`.
Effort: S

**[P1-2] Today hero breaks mid-word at large system text, in both languages | 10-today, also 04-onboarding-start, from about 160% system text (simulated)**
Evidence (simulation, see header):
- `ux13/big/z160-en-360-10-today.png`: system 160%, in-app 100%: "Begin / wherever / feels easy / ." (the full stop alone on a line).
- `ux13/big/z200-en-360-10-today.png`: system 200%: "Begin / wherev / er / feels ea / sy."; the "0/4" figure spills outside the 108 px ring.
- `ux13/big/z200-en-430-10-today.png`: even on a 430 px phone, "feels easy / ." with the figure over the ring.
- `ux13/big/z200-ar-360-10-today.png`: "ابدأ من / حيث / تشعر بالرا / حة." (the word بالراحة split).
- `ux13/big/z200-en-360-04-start.png`: "A quick / starting poin / t".
Cause in code: the hero is a fixed-width ring beside a flex text column with no large-text variant (`(tabs)/index.tsx:90-121`); the new `keepLastWordsTogether` joins any pair up to 16 characters with a no-break space whatever the text size (`ui/Text.tsx`, `MAX_JOINED = 16`), so a pair wider than the column has to be broken inside a word. Arithmetic agrees without the simulation: at 2x the title is 52 px and the text column is 196 px at 360 (213 px at 393), while "wherever" needs about 230 px. The test `large-text.test.tsx` checks props on the result screen only, not this layout. At in-app 130% alone (visible in the build, `ux13/big/z130-en-360-10-today.png`) the hero is fine.
Why it matters: the home screen headline looks broken every day for people who use iOS accessibility text sizes (AX1 is about 1.65x, AX2 about 1.94x) or Android's largest sizes; the app invites seniors and this round explicitly claims 2x support. iPhone and Android device checks are NOT VERIFIED, but the mechanism does not depend on the platform.
Fix: at `useTextZoom() >= 1.4`, stack the ring above the text (ring 96-108 px, headline full width) or move the ring below the buttons; apply `keepLastWordsTogether` only when zoom is 1.2 or less (or when the measured pair width fits); keep the ring figure inside the ring (`adjustsFontSizeToFit` only shrinks text that is wider than the whole ring, so it will not prevent overlap with the stroke).
Effort: M

### P2

**[P2-1] Other large-text losses: tab labels, eyebrows, header titles, result ring | simulated at 160%-208%**
Evidence:
- Android tab labels scale inside a fixed 70 px bar (`(tabs)/_layout.tsx:33`): "To / Ga / Pro / We / Pro", clipped at the bottom (`ux13/big/z200-en-360-15-progress.png`, also Arabic). On iOS 13+ the library turns label scaling off and uses Large Content Viewer, so this is Android only.
- Training eyebrows truncate at every large size: "Up next · Me...", "Exercise 3 · Pr..." (`ux13/big/z200-en-360-12-training.png`, 4 of 4 rows), and at in-app 130% "Exercise 3 · Processi..." (`ux13/big/z130-en-360-12-training.png`).
- Screen and game header titles truncate at 2.08x: "Daily traini...", "Pattern Recogn..." (`ux13/big/z208-en-360-12-training.png`, `ux13/big/z208-en-360-27-play-pattern.png`).
- Result ring: the ring grows 1.5x and the figures stack as claimed, but "40%" and "Accuracy" overlap the ring stroke at 2x (`ux13/zoom-ring2x.png` from `ux13/big/z200-en-360-28-result-scrolled.png`).
- Tab labels ignore the in-app text size (13 px at "Extra large"); "check- / in" splits at the hyphen on the Today check-in card at in-app 130%.
Why it matters: these are the screens a large-text user meets first; truncated labels lose content (WCAG 1.4.4 asks for 200% without loss).
Fix: let the Android tab bar grow (or cap labels with `tabBarAllowFontScaling` plus a long-press label), give eyebrows and header titles two lines above zoom 1.3, size the ring figure from the ring's inner diameter, use a non-breaking hyphen in "check‑in".
Effort: M

**[P2-2] English greeting uses an Arabic comma when a name is set | 10-today @ en, all themes and sizes**
Evidence: `ux13/extra/en-light-today-name.png`: "Good afternoon، Sam". `(tabs)/index.tsx:111` builds `` `${greeting}، ${name}` `` for both languages (present since R4; screenshots never set a name, so earlier rounds missed it). Arabic is correct ("مساء الخير، سارة").
Why it matters: wrong punctuation on the first line of the home screen for every English user who gives a name.
Fix: `t('home.greetingNamed', { greeting, name })` with "{greeting}, {name}" in `en.ts` and "{greeting}، {name}" in `ar.ts`.
Effort: S

### P3

**[P3-1] Training row labels are on one line by truncating the category | 12-training @ en 360 (all themes)**
Evidence: "Exercise 3 · Processing spe..." (`r13/screens/en-dark-small/12-training.png`); `training.tsx` adds `numberOfLines={1}`. Round 12 suggested the short category name instead.
Fix: use the short skill name in the eyebrow ("Speed", "Focus") or allow two lines. Effort S.

**[P3-2] Naming seams left after the rename | 28-game-result, 08-checkin-results, 19-settings -> 19a**
Evidence: Today says "View training" and opens "Daily training", but results still say "Next in today's plan" and check-in results "Go to today's plan" / "Your daily plan is ready" (`r13/screens/ar-light-large/08-checkin-results.png`). Settings row "Notifications" opens a screen titled "Reminders" and switches to the Wellness background. Arabic profile mixes voices: tab and title "ملفي" (my), card "ملفك الشخصي" (your).
Fix: pick "training" everywhere (or "plan" everywhere); label the row "Reminders"; keep the Settings background on the pushed screen; use "ملفك" or "الملف الشخصي" consistently. Effort S.

**[P3-3] Onboarding goal step: "Focus" and "Deep focus" side by side | 03a-onboarding-goal (all variants)**
Evidence: the three options are Focus, Memory and Deep focus, drawn with the skill colours and glyphs, so they read as three of the five skills, not as outcomes; "Deep focus" uses the exact name of a skill. The slide before promises "focus, memory, logic and speed".
Judgement on the kept decision: I agree with three choices, but not with these labels. Fix: name them as outcomes ("Concentrate longer", "Remember more", "Feel calmer") with their own art, or offer all five skills. Effort S.

**[P3-4] 2-up / 2-down gives no sign of progress | 28-game-result**
Evidence: `levelUp` and `levelSame` are the same string ("Next time: level {n}", `en.ts:224,226`). After one strong round nothing tells the player that one more will move them up.
Fix: "One more like this to reach level {n+1}" after the first strong result; a short "Level up" line when it moves. Effort S.

**[P3-5] "Deep Focus" vs "Deep focus" on one card | 10-today, 11-today-scrolled**
Evidence: daily challenge "Complete a Deep Focus exercise..." above "Deep focus · 3 min · Level 2"; weekly "Finish 3 Deep Focus exercises" (`en.ts:302,316,321`). Fix: sentence case everywhere. Effort S.

**[P3-6] Game colours: thin margins on some surfaces | Sequence Memory, Selective Attention (not captured), 14-games-scrolled**
Evidence (computed): dark `game.purple` `#894ED6` is 3.20:1 on `surface` and 2.78:1 on `surfaceAlt`; light orange 2.61:1 and light teal 2.79:1 on `surfaceAlt` (Sequence Memory pads at rest, Selective Attention rule swatch). By CIEDE2000, a stricter metric than the CIE76 test, dark purple/pink under protanopia is 6.5 and light red/green under protanopia 9.0. The colour is the stimulus (WCAG 1.4.11 allows that) and the rule text names it, so this is polish.
Fix: draw stimuli on `surface`, not `surfaceAlt`; add a 3:1 floor against the surfaces actually used to `game-colours.test.ts`. Effort S.

**[P3-7] Next-exercise marker is distinguished by hue only | 05-today-empty, 10-today**
Evidence: marker `#BF9BFE` on the `#6B7587` segment = 2.07:1 (dark), `#7444B4` on `#89867E` = 1.79:1 (light). It is clearly visible to me by hue and is supplementary (the ring is labelled "0 of 4" for screen readers and "Start training" names the action), so no fix is required; a white 1 px gap either side would make it work in greyscale. Effort S.

## 4. Verification of the claimed changes

| # | Claim | Result | What I saw |
|---|---|---|---|
| 1 | Colour-blind safe game colours, every pair at least 20 apart | **Holds**, with a regression | Independent simulation (`ux13/cvd.py`): closest pairs now dark 22.3 (deutan pink/gray), light 21.5 (protan red/green), against 0.7 / 0.6 (deutan blue/purple) in round 12. Library previews show the new values (`r13/screens/*/14-games-scrolled.png`). The test checks distances only, not contrast: light orange ink fell to 2.90:1 (P1-1); see P3-6. |
| 2 | 2-up / 2-down level rule; 10 min (4 exercises) default | **Holds** | `adaptive.ts` implements runs of two at 0.85 / 0.55. In the built app two 100% Colour Focus rounds moved level 2 to 3 (the third round offered four colours). Today shows 0/4; Wellness has 10 min selected. Level-down not observed. Feedback gap: P3-4. |
| 3 | Sustained Attention shows Arabic letters | **Holds** | Intro example ق ا س ل with «س» highlighted, rule "اضغط عندما ترى الحرف «س»" (`r13/games/ar/05-*`); fillers never ش or غ (engine test). The running stream itself was not captured ("استعد…"). |
| 4 | Settings > Notifications opens its own Reminders screen with Back | **Holds** | `19a` in all 8 variants shows a header with a mirrored back arrow; in my runs Back returned to Settings 4/4; `/reminders` audit: 0 contrast failures, 0 targets under 44 px, 0 unnamed. Naming seam: P3-2. |
| 5 | System text to 2x; figures stack at 1.6; result ring grows | **Partly holds** | Code: `MAX_FONT_SCALE = 2`, `useTextZoom`, StatStrip column at 1.6 or more, ring x1.5. In simulation the result screen adapts as claimed (stacked figures). The Today hero, Android tab labels, eyebrows and titles do not (P1-2, P2-1). The test checks props only. **NOT VERIFIED on devices.** |
| 6 | Today ring marks the next exercise; 108 px under 380 px; buttons wrap | **Holds** | Ring measured 106-108 px at 360, 122-124 px at 430; marker visible in all variants (contrast note P3-7). English 360 stacks Start / View training full width; Arabic 360 and all 430 stay side by side with "Start training" wider. |
| 7 | Headlines keep the last two words together; training labels on one line | **Partly holds** | At default sizes: "Every session builds / the habit." and "Begin wherever / feels easy." are right. At large text the same rule forces mid-word breaks (P1-2). Training labels are on one line only by truncation (P3-1). |
| 8 | Up-next tagline under its title; Wellness tip icons in a 40 px column | **Holds** | Tagline starts at x 94 like the title (en 360); Arabic aligns under the title too. Wellness tip and checklist text both start at x 68, icons centred at about x 36 (`r13/screens/en-light-small/18-wellness-scrolled.png`). |
| 9 | "View training", "Your profile", comma splice; "Rank" kept | **Holds** | All three strings changed in both languages. I agree with keeping "Rank": it always appears with XP and "XP to next rank", so it does not suggest a leaderboard. Remaining "plan" wording: P3-2. |
| 10 | Arabic axis labels 14 px; intro art RTL; round dashes on track | **Holds** | `arabicType.axis` 14 / 22 (test `arabic-type.test.tsx`); Arabic Daily chart now shows every other weekday (4 of 7) because the larger labels do not all fit, an acceptable fallback. Intro art starts with Focus at the right in Arabic, Speed glyph mirrored. Dashes measured `#3A4353` 1.82:1 (dark) and `#CDCAC2` 1.53:1 (light), up from 1.28 / 1.11; the "0 / 20" count carries the information. |
| 11 | Kept: chip heights; three goals | Chips: **agree**. Goals: **partly disagree** | Skill chips 48 px and level chips 36 px drawn (48 px target), measured; the difference reads as primary vs secondary filter. Goals: see P3-3. |

## 5. What is already good (keep)

- **The round-12 polish landed.** Up-next tagline and Wellness tips share edges, the hero ring shrinks at 360, titles no longer end on one word at default sizes, the onboarding art follows reading direction, page dots are 3.90:1 / 3.39:1, the Settings drill-in is real.
- **Colour-blind safety is now measured, not hoped for.** Game stimuli and Pattern Recognition figures both have CVD tests, and my independent check agrees. A deuteranope can now tell blue from purple ink in Colour Focus (0.7 apart before, 30 or more now).
- **A real system, applied everywhere.** Matte navy and warm paper, flat category blocks with ink, one teal action colour, amber only for rewards, rose plus icon for misses; dark mode designed, light mode equal.
- **Never colour alone.** Category = colour + glyph + pattern; correct / not quite carry icons; locked badges carry a lock; Colour Focus answers carry names; the Selective Attention rule names its colour.
- **Arabic is first-class.** Mirrored layout, icons, toggles, progress and charts; isolated ranges and signed numbers; correct plurals; natural copy; Arabic letters in the letter game.
- **States and honesty.** Designed empty states, first-visit vs returning how-to, countdown, pause, staged result with encouragement tied to accuracy, "Accuracy and speed are measured separately."
- **Large text is taken seriously on the result screen.** Figures stack and the ring grows exactly as designed when the zoom passes 1.6.
- **Clean engineering signals.** 718 tests pass, type check and lint clean, 0 page errors in all capture runs, 60 fps with no long frames.

## 6. NOT VERIFIED

- Physical iPhones and Android phones: rendering at 3x, safe areas and home indicator, 120 Hz motion, haptics, sounds and the silent switch.
- Real system text sizes. My `bigtext.js` simulation is close but not a device: on a phone `adjustsFontSizeToFit` runs (web ignores it), chart axes are capped at 1.2x, and iOS tab labels do not scale. P1-2 and P2-1 need a check at iOS AX1 and AX2 and Android 200%, both languages, 360-393 px wide.
- Arabic chart axis labels on device: `adjustsFontSizeToFit` with `minimumFontScale 0.7` could shrink the new 14 px labels in narrow slots.
- VoiceOver and TalkBack: reading order, spoken chart summaries, focus after navigation (including after Back from Reminders), the ring's "0 of 4" label.
- Notification permission prompt, the denied state on the Reminders screen, the reminder time picker, reminders actually firing.
- Sustained Attention's running Arabic stream (only the intro and rule were captured); Colour Focus levels 7+ (purple ink) and 8+ (word trials); the level-down step; the other 23 games, including Sequence Memory and Selective Attention where P3-6 applies.
- Help, delete-data dialog, pause overlay, quit dialog, focus session running and finished, training complete, badge unlock animation.
- Native performance (library scrolling with 28 previews, cold start); fps figures are from headless web only.
- Maestro end-to-end flows.
