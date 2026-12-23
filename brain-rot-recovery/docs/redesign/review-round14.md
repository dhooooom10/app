# MIND RESET: release UX review (round 14, web build captures)

Reviewer: independent senior product designer, premium-ux-reviewer method and rubric.
Profile: Showcase-grade consumer app. Gate: 85/100 or more, no open P0/P1, no dimension below 7.
Build: commit 67d2988 on release/1.0.0 (web export `dist-web`, 13:09; the commit is 13:08). The large-text copy `v4/dw` is byte-identical to `dist-web` except the `Dimensions` patch in the entry bundle (checked file by file), and it contains the new game colours (`#C57107`, `#9257E0`, ...; the old `#D37E07` is gone).

Evidence looked at (paths relative to `/tmp/claude-0/s/344122413877/scratchpad/`):
- All 225 screens in `r14/screens/` (8 variants: ar/en x dark/light x 360x640 / 430x932, plus `ar-light-large/08-checkin-results.png`), as 4-up composites in `ux14/comp/` and compared with round 13 (`r13/screens/`, every changed region listed and looked at). All 225 in `r14/screens-reduced/`: 78 differ from the normal captures, all data, random trials or an animation phase on the Continue button, none layout.
- 64 game-state screens in `r14/games/ar|en/` and `checks.txt` (20/20 PASS per language), `r14/a11y14.json` and `a11y.log` (168 checks, 0 failures), `r14/fps14.log` (5 animations, 60 fps, 0 frames over 33 ms), `r14/chain.log`, `screens.log`, `reduced.log` (0 page errors).
- Source for every claimed change (`git diff 1735fad 67d2988`, 21 files), `docs/design/CONTRAST.md`, `scripts/palette.mjs`, the new tests. I ran the seven new or changed suites (game-colours, large-text-today, large-text-labels, tab-labels, greeting, wording, headline-break): 35 tests pass.
- My own checks, helpers in `ux14/` (nothing in the project was changed):
  - `cvd14.py`: WCAG contrast of every game colour on `bg`, `surface` and `surfaceAlt`, and colour-vision simulation (Machado 2009, full severity) with CIE76 and CIEDE2000 distances, reusing round 13's `ux13/cvd.py`.
  - `big14.js`: my own large-text run on the `v4/dw` copy (same simulation as round 13: `Dimensions.fontScale` = system size, every text not drawn with `allowFontScaling={false}` multiplied by min(size, 2)). It also sets a long name ("Alexandra" / "عبدالرحمن") and measures automatically: words broken across two lines (per-word `Range` rects), truncated text, text outside the viewport, and whether ring figures sit inside the ring hole. 141 screens in `ux14/big/` (`z120`/`z130s`/`z140` = system 1.2 / 1.3 / 1.4, `z130` = in-app Extra large alone, `z160`, `z200`, `z208` = in-app 1.3 x system 1.6), logs `ux14/log-p1..p4.txt`.
  - `intro14.js`: opens all 28 game intros at a given size and lists broken or truncated words (`ux14/intro-*.txt`, screens of every failing intro in `ux14/intro/`).
  - `headlines14.js`, `headlines14b.js`: put each of the 24 Today headlines, exactly as `headlineFor` returns them, into the real headline element at 1.0 to 2.0 and 360 / 375 / 390 px (`ux14/headlines14*.txt`, screens in `ux14/headlines/`).
  - `tiles14.js` (Train by skill tiles), `tabs14.js` (tab label size, bar height, clipping), `extra14.js` (in-app 130% training list and carousel, greeting with a name), font check with fontTools (glyph coverage and advance widths of IBM Plex Sans Arabic).
  - Limits: web has no `adjustsFontSizeToFit` (the hero title and tiles do not use it, so this does not change the findings), and this is a simulation, not a device.

## 1. Score

| # | Dimension | Score | Basis |
|---|---|---|---|
| 1 | Clarity & hierarchy | 9 | One primary action per screen; the main journey now says "training" throughout (Today, training list, results, check-in results, badges, challenges); onboarding goals read as outcomes. Left: "plan" on About, Privacy, the delete dialog and the premium list; Settings "Notifications" opens "Reminders". |
| 2 | Layout & spacing | 9 | Default layouts unchanged and clean at 360 and 430. At 1.4x and up the Today hero stacks with the headline full width, measured (ring 151 px at 1.4, 162 px from 1.5). The game intro hero still reserves 84 px for its glyph beside the title at every size (see P1-2). |
| 3 | Typography | 8 | Default sizes are excellent: one family, tabular figures, no lone last words, Arabic axis 14 px. Large text is better (headers, labels and game names take a second line) but words are still broken mid-word in titles: the Today headline between 1.15x and 1.39x (P1-1), game intro titles from 1.15x to 2x (P1-2), the "Processing speed" tile from 1.2x (P2-1). |
| 4 | Color & contrast | 9 | Round 13's P1 is fixed: every game colour is 3:1 or more on `bg`, `surface` and `surfaceAlt` in both themes (independently computed, lowest 3.06 light teal on `surfaceAlt`), light orange ink 3.42:1. Colour-blind separation still at least 21.5 (CIE76). 0 failures in 168 automated checks. |
| 5 | Components & consistency | 9 | One kit and icon set; ring figures share one sizing helper; tab bar grows with its labels. Seams kept: Notifications vs Reminders, the Settings background switching to the Wellness tint on the pushed screen. |
| 6 | States & feedback | 9 | Designed empty states, countdown, pause, first-visit vs returning how-to (20/20 PASS per language), staged result. Level-up hint still missing (kept, P3-3). |
| 7 | Accessibility | 7 | Real progress: Today stacks at 1.4x, ring figures stay inside their rings at 2x, headers and labels take a second line, tab labels grow to 1.1x with the bar, `check‑in` no longer splits. But mid-word breaks remain on Today and on most game intros at large text, several of them at the app's own "Large" and "Extra large" settings (P1-1, P1-2). |
| 8 | Responsive & mobile | 9 | No horizontal overflow in any capture or in any of my large-text runs (360, 390, 430 px, 1.0x to 2.08x). At 2x on a 360x640 phone the Start button on Today falls below the fold (P3-5). |
| 9 | RTL & localization | 9 | English greeting now uses a Latin comma, Arabic keeps «،»; Arabic outcomes (تركيز أطول / تذكّر أكثر / تمهّل) are natural; mirroring and bidi stay correct. Arabic game titles never broke in my runs. The one Arabic headline break is counted under P1-1. |
| 10 | Motion & performance | 9 | 5 measured animations at 60 fps, 0 frames over 33 ms, worst 17 ms; one purposeful loop (breathing orb); reduce motion holds still. Web timing only. |
| | **Total** | **87 / 100** | |

**Verdict: FAIL against the gate.** The total (87) passes and no dimension is below 7, but two P1 findings are open. Both are the same mechanism round 13 called P1-2 (a title word wider than its column is broken inside the word), and both appear at sizes people really use: P1-1 is the Today headline itself, because a second, unconditional "keep the last two words together" step in `headlineFor` survived the fix; P1-2 is the game intro title, which was already broken in round 13's own and the team's large-text captures but was not reported. Round 13's P1-1 (orange contrast) and all four P2s are fixed or largely fixed.

## 2. Top fixes that would raise the score most

1. **P1-1: stop pre-joining the Today headline.** Remove `noWidow` from `headlineFor` (`src/content/messages.ts:26`) so only the zoom-gated rule in `ui/Text.tsx` applies, and make that rule width-aware: join the last pair only when it fits the column at the current size (estimate: characters x 0.62 em x font size against the column width, or measure with `onTextLayout`). Add a test that runs every `HEADLINES` entry at 1.15, 1.3 and 1.39 in a 196 px column. Accessibility +0.5, Typography +0.5, clears a P1. Effort S.
2. **P1-2: fit the game intro title to its longest word.** In `GameShell.tsx:208`, from about 1.15x drop the 84 px `marginEnd` (put the glyph above the title or shrink it), and cap the title's font size so the longest word fits the column (the same idea as `fitRingLines`: size = min(wanted, column / longest-word em)). Do not join the last two words of game names in this hero. Accessibility +0.5, clears a P1. Effort M.
3. **P2-1: the 1.3x edge and the skill tiles.** Use `>= 1.3` (or `> 1.25`) for the second-line rule in `training.tsx`, `Header.tsx`, `GameShell.tsx` and `games.tsx`, so the app's own "Extra large" gets it; let `CategoryTile` labels shrink to their longest word or use the short skill names ("Speed") from 1.2x. Effort S.
4. **One guard for all of this:** a test helper that, for every title-like string (Today headlines, game names, skill names, screen titles) at 1.15 / 1.3 / 1.5 / 2.0 and 360 px, checks that no unbreakable unit (word, or words joined by U+00A0) is wider than its column. Then confirm on an iPhone at xxxLarge, AX1 and AX2 and on Android at 1.3, 1.5 and 2.0. Effort M.
5. **P3 naming sweep:** "plan" on About, Privacy, the delete dialog and the premium list; "Notifications" row to "Reminders". Clarity polish. Effort S.

## 3. Findings by severity

### P0
None.

### P1

**[P1-1] The Today headline still breaks inside a word at large text, from the app's own "Large" setting | 10-today, 360-390 px, en + ar, about 1.15x to 1.39x**
Evidence:
- `ux14/headlines/en-360-fs1.3.png`: "Your pace. / Your minute / s." at 1.3x (the same size as Settings > Text size > Extra large with the phone at 100%).
- `ux14/headlines/ar-360-fs1.3.png`: «انتهيت لليوم. / استمتع باسترا / حة.», an Arabic word split in the middle of its joined letters.
- `ux14/headlines/en-390-fs1.39.png`: the same at 390 px.
- `ux14/headlines14.txt` and `headlines14b.txt` (all 24 headlines through the real headline element): at 360 px, 1 English and 1 Arabic headline break at 1.15x (the size onboarding sets for seniors), 2 + 1 at 1.2x, 2 to 3 of 12 English ("Your minutes.", "That counts.", "you tomorrow.") and 1 of 12 Arabic («استمتع باستراحة.») at 1.25x to 1.39x; at 375 px from 1.2x, at 390 px from 1.25x (the lowest size I ran there). From 1.4x (stacked, full width) and at 1.0x to 1.1x: none.
Cause in code: `headlineFor` returns `noWidow(...)`, which joins the last two words with U+00A0 at every size and with no length limit (`src/content/messages.ts:26,33-36`). The new zoom gate only controls the second join inside `ui/Text.tsx` (`JOIN_MAX_ZOOM = 1.2`), so above 1.2x the headline is still joined, and in the 196 px (360) / 210 px (390) column beside the ring a joined pair such as "Your minutes." (about 223 px at 1.3x) can only be broken inside a word. At 1.15x to 1.2x the gated rule itself is not safe either: `MAX_JOINED = 16` lets 13 to 16 character pairs through. The new test (`large-text-today.test.tsx`) checks the stacked layout at 1.6 x 1.3 only, and `headline-break.test.tsx` tests `keepLastWordsTogether`, not `headlineFor`, so neither sees this. Round 13's sample headline ("Begin wherever feels easy.") happens to have a short last pair, which is why the screenshots look fixed.
Why it matters: the home screen headline looks broken on some days of every week for anyone who picks Large or Extra large in Settings, including the senior default, in both languages; this is the exact failure round 13 raised as P1-2, now only moved to a lower band of sizes.
Fix: delete `noWidow` from `headlineFor` (the `Text` rule already covers headlines); in `keepLastWordsTogether`, join only when the pair fits the column at the current size, or keep `MAX_JOINED` but scale it down with zoom; test every `HEADLINES` line at 1.15, 1.3, 1.39 in a 196 px column.
Effort: S

**[P1-2] Game intro titles break inside long words at large text (14 of 28 English intros at 2x, from 1.15x for some) | 07-game-intro, every game's first screen, en**
Evidence (`ux14/intro-*.txt`, screens in `ux14/intro/`):
- 1.15x, the senior default: "No / Rush Challeng / e" (`ux14/intro/z115-en-360-no-rush.png`), caused by the gated last-two-words join inside a narrow column.
- 1.3x, the size of in-app Extra large (run as system 1.3), and iOS xxxLarge (1.353): "Shape / Classificatio / n" (`ux14/intro/z130-en-360-shape-sort.png`, `z135-en-360-shape-sort.png`).
- 1.5x to 1.56x: Pattern Recognition, Number Comparison, Shape Classification (`ux14/intro/z150-*.png`, `z156-*.png`).
- 2x at 360 px: 14 of 28, for example "Sustain / ed / Attentio / n", "Reactio / n Test", "Quick / Decision / s", "Pattern / Recogni / tion" (`ux14/intro/z200-en-360-sustained-attention.png`, `-reaction.png`, `-quick-decisions.png`, `-pattern-recognition.png`); 3 of 28 even at 430 px (`ux14/intro/z200-en-430-*.png`).
- Arabic: 0 of 28 at 1.2x, 1.6x and 2x (shorter words).
- Not new: the same break is in round 13's own capture `ux13/big/z160-en-360-07-game-intro.png` ("Recognitio / n") and in the team's `v4/big/z160-en-360-07-game-intro.png`; round 13 did not report it.
Cause in code: the hero title (`GameShell.tsx:208`, variant `title`, 26 px) keeps `marginEnd: 84` for the 72 px glyph at every size, so its column is about 200 px at 360; "Classification" needs 6.5 em, "Recognition" 5.6 em (Plex Bold advance widths), so they cannot fit from about 1.3x and 1.4x. Nothing shrinks the title (no `adjustsFontSizeToFit`, no size cap), and React Native on iOS and Android breaks an over-long word at character level, as the web build does.
Why it matters: every exercise, in daily training and free play, starts on this screen; half the game names look broken at 2x, and some already at the sizes the app itself offers. Same failure class as round 13's P1-2.
Fix: from about 1.15x give the title the full width (glyph above it, or 40 px and inline), size the title so its longest word fits (min of the wanted size and column / longest-word em), and leave game names out of the last-two-words join in this hero.
Effort: M

### P2

**[P2-1] At the app's own "Extra large", one label still truncates and the skill tiles break words | 12-training, 10-today (Train by skill), in-app 130%**
Evidence:
- `ux14/extra/en-light-fs1-in1.3-training-scrolled.png`: "Exercise 4 · Deep fo..." at in-app 130% with the phone at 100%. The second-line rule is `useTextZoom() > 1.3` (`training.tsx`, also `Header.tsx`, `GameShell.tsx`, `games.tsx`), so exactly 1.3, the app's largest setting, stays on one line. The short skill names fixed the round-13 case ("Exercise 3 · Speed" now fits); "Deep focus" is the one that does not.
- `ux14/extra/en-light-fs1-in1.3-today-carousel.png`: "Processi / ng speed" in the fixed 112 px `CategoryTile`. `ux14/tiles14.txt`: English breaks from 1.2x; at 2x "Memo / ry", "Processing speed" clipped and Arabic «المعالجة» broken.
- In-play game headers were fine at 1.3x (`ux14/big/z130play-*`), and all library game names fit at 1.3x.
Why it matters: these are what a user sees right after choosing Extra large in Settings; a cut category name and a split word make the setting look unfinished.
Fix: `>= 1.3` (or `> 1.25`) for the second line; tile labels sized to their longest word or the short skill names from 1.2x (or tiles that widen with zoom).
Effort: S

### P3

**[P3-1] Greeting with a name is cut at 1.2x to 1.39x | 10-today**
Evidence: `ux14/big/z130-en-360-light-10-today.png`: "Good afternoon, Alexan..." (the greeting keeps `numberOfLines={1}` while the hero is in a row; from 1.4x it has two lines and shows in full, `z200-en-360-dark-10-today.png`). Fix: 2 lines from 1.2x, or drop the greeting word before the name. Effort S.

**[P3-2] Naming seams left (kept on purpose, partly) | 25-about, 23-privacy, delete dialog, premium list, 19 -> 19a, profile**
Evidence: About "Short games ... with a small plan for each day" / «مع خطة صغيرة لكل يوم» (`r14/screens/*/25-about.png`, `content/about.ts:12,40`); Privacy "your daily plans" / «خططك اليومية» (`23-privacy.png`, `content/privacy.ts:31`); `en.ts:437` "results, plans and settings", `en.ts:476` "More training plans". Settings row "Notifications" opens "Reminders" on the Wellness tint (`19a-settings-notifications.png`); Arabic tab «ملفي» with card «ملفك الشخصي».
Judgement on the kept decision: fine to ship, but the row label is one string and the About sentence is the product's own description; I would change both. The ملفي / ملفك mix is the smallest of these. Effort S.

**[P3-3] Level-up progress is still silent (kept on purpose) | 28-game-result**
Evidence: "Next time: level 1" whether one more strong round would move the player up or not (`r14/screens/*-large/28-game-result.png`). Judgement: I agree it can wait for 1.0.1; it is a motivation gap, not a usability one. Effort S.

**[P3-4] Next-exercise marker by hue only (kept on purpose) | 05-today-empty, 10-today**
Judgement: agree. The marker is supplementary; the ring is read as "0 of 4" and "Start training" names the action. Effort S if a 1 px gap either side is wanted.

**[P3-5] At 2x on a 360x640 phone the Today primary action is below the fold | 10-today**
Evidence: `ux14/big/z200-en-360-dark-10-today.png`: ring 162 px, greeting, three-line headline and "About 8 minutes left" fill the screen; Start training starts under the tab bar. At 430x932 it is visible (`z200-en-430-light-10-today.png`). Fix: when stacked on a short screen (height under 700), keep the ring at 108 px instead of growing it 1.5x. Effort S.

**[P3-6] Smaller notes**
- The app font (IBM Plex Sans Arabic, all four weights) has no glyph for U+2011, so `check‑in` takes its hyphen from a fallback font. On web it matches (`ux14/crop-hyphen-r13-r14.png`); confirm on iOS and Android. U+00A0 is in the font.
- Critical Thinking intro example cuts "Shop A" / "Shop B" to "Sho..." at 2x (`ux14/intro/z200-en-430-critical-thinking.png`).
- Colour-vision margins by CIEDE2000 (stricter than the CIE76 test): light red / orange under deuteranopia 7.2 (both inks from Colour Focus level 3), dark purple / pink under protanopia 6.5. Still clearly distinct; the CIE76 floor (21.5) holds.
- Android tab labels stop at 1.1x with no large-content alternative (iOS gets Large Content Viewer from the tab library). Acceptable trade-off; screen readers read full names.

## 4. Verification of the claimed changes

| # | Claim | Result | What I saw |
|---|---|---|---|
| 1 | Every game colour 3:1 on bg, surface, surfaceAlt in both themes; light orange `#C57107` 3.42:1; colour-blind separation at least 20 (21.5 light, 22.3 dark) | **Holds** | Independent computation (`ux14/cvd14.py`): lowest light 3.06 (teal on `surfaceAlt`), 3.07 (orange on `surfaceAlt`), orange on `bg` 3.42; lowest dark 3.15 (purple on `surfaceAlt`), purple on `bg` 4.02. Closest CIE76 pairs: light 21.5 (protan red/teal), dark 22.3 (deutan pink/gray), as claimed. New values are in the build bundle; the test now asserts 3:1 on all three surfaces. CIEDE2000 note in P3-6. |
| 2 | From 1.4x the Today ring sits above a full-width headline and grows up to 1.5x; last two words joined only up to 1.2x | **Partly holds** | Stacking and growth hold: row at 1.39x, stacked at 1.4x with ring 151 px, 162 px at 1.6x and 2x, headline 328 px wide, no break at 1.4x to 2x in any of 24 headlines (`ux14/big/z140-*`, `z200-*`, `headlines14.txt`). The join does not stop at 1.2x on Today: `headlineFor` pre-joins with `noWidow` at every size, and the gated rule itself breaks words at 1.15x to 1.2x (P1-1). It also breaks a game intro title at 1.15x (P1-2). |
| 3 | Ring figures sized from the ring hole (`fitRingLines`), `allowFontScaling={false}` | **Holds** | Code as described for Today "0/4" and result figure + label. Measured glyph boxes: Today at 2x 51 px from centre in a 69 px hole; result at 2x 74 px in a 74 px hole (touching on paper, a visible gap in `ux14/zoom-ring-z200.png` because the box includes side bearings); Arabic result at 1.6x 67 in 74. The `em` guess for "%" figures (0.68) is about 6% under the real Plex Bold width (0.725 for "40%"), so the margin at 2x is thin but held. |
| 4 | Tab labels follow text size up to 1.1x; bar grows | **Holds** | `ux14/tabs14.js`: English 13 to 14 px, Arabic 14 to 15 px, bar +2 px, from 1.1x on; no clipping at 360 px in either language, also at 2x x 1.3. Label size is fixed past 1.1x by design (P3-6). |
| 5 | Exercise labels, screen headers, game headers, library names take a second line from 1.3x; short skill names | **Partly holds** | Short names in place in both languages ("Exercise 3 · Speed", «التمرين 3 · السرعة»). Second lines work at 1.56x to 2x (`ux14/big/z200-en-360-dark-12-training.png`, `-27-play-pattern.png`). But the code says `> 1.3`, so at exactly 1.3x (in-app Extra large) "Exercise 4 · Deep fo..." still truncates (P2-1). |
| 6 | "check‑in" uses U+2011 in English | **Holds** | 7 strings use `\u2011`, no ASCII "check-in" left in `en.ts`; "Take the starting / check-in" keeps the word whole at 1.3x and 2x (`ux14/s-skilltiles.png`). The glyph comes from a fallback font (P3-6). |
| 7 | English greeting with a name uses a Latin comma | **Holds** | `home.greetingNamed` per language: "Good afternoon, Alexandra" and «مساء الخير، عبدالرحمن» (`ux14/extra/en-dark-fs1-in1-today.png`, `ar-light-fs1-in1.3-today.png`). |
| 8 | "training" instead of "plan" everywhere; "Deep focus" sentence case; onboarding goals as outcomes | **Mostly holds** | Main journey strings all changed (results "Next in today's training", check-in "Your daily training is ready", badge "Training complete", ring label). "Deep focus" sentence case on the daily and weekly challenges (`r14/screens/*/10-today.png`, `11-today-scrolled.png`). Goals "Stay focused / Remember more / Slow down" and «تركيز أطول / تذكّر أكثر / تمهّل» (`03a-onboarding-goal.png`). Not everywhere: About, Privacy, delete dialog, premium list (P3-2). The goal tiles still use the skill colours and glyphs; with outcome names this now reads fine. |
| 9 | Not done on purpose: P3-4 next-level hint, P3-2 Notifications / Reminders and ملفي / ملفك, P3-7 marker by hue | Hint: **agree**. Marker: **agree**. Naming: **partly agree** | See P3-3, P3-4, P3-2. |

Round-13 findings not in the claim list: P2-1 (large-text losses) is mostly fixed (tab labels, headers, eyebrows, result ring), with the 1.3x edge and tiles left (P2-1 here); P3-1 (truncated training category) fixed by short names; P3-5 (Deep Focus casing) fixed; P3-6 (thin contrast on surfaces) fixed by the 3:1 rule on all three surfaces.

## 5. What is already good (keep)

- **Both round-13 P1 fixes are real where they were aimed.** Light orange ink is 3.42:1 and every game colour now clears 3:1 on every surface it is drawn on, with a test; the Today hero stacks cleanly from 1.4x in both languages, at 360 and 430 px, with the figure inside the ring.
- **A measured approach to large text.** Ring figures are sized from the ring hole by one helper, tab labels and the bar grow together, header and game titles take a second line, and the team's own test suite now covers these. The failures left are all one pattern (an unbreakable unit wider than its column), which one helper and one test can close.
- **Colour-blind safety still measured, not hoped for.** CIE76 floor 21.5 / 22.3 independently confirmed after the contrast change.
- **Copy got calmer and more consistent.** One name for the daily session in the main journey, outcomes instead of skill names in onboarding, sentence case, correct comma per language, a non-breaking "check‑in".
- **A real system, applied everywhere.** Matte navy and warm paper, flat category blocks with ink, one teal action colour, amber for rewards; dark and light both designed.
- **Arabic is first-class.** Mirrored layout, icons, toggles, progress and charts; natural copy; Arabic game titles survive 2x.
- **Clean signals.** 0 page errors across all capture runs, 168 automated accessibility checks with 0 failures, 60 fps with no long frames, reduce motion honoured.

## 6. NOT VERIFIED

- Physical iPhones and Android phones: rendering at 3x, safe areas, 120 Hz motion, haptics, sounds.
- Real system text sizes. My runs simulate `fontScale` on web; P1-1, P1-2 and P2-1 rest on the same line-breaking behaviour as round 13's P1-2 (React Native breaks an unbreakable unit at character level on both platforms) and need a device check at iOS xLarge, xxxLarge, AX1, AX2 and Android 1.15, 1.3, 1.5, 2.0, in both languages, 360 to 393 px wide.
- The U+2011 fallback glyph on iOS and Android (P3-6).
- VoiceOver and TalkBack: reading order, the hidden ring figures, focus after navigation, spoken tab names when labels stop growing.
- Colour Focus at level 3 and up in light theme with the new orange ink on screen (contrast computed, not captured); levels 7+ and 8+; the level-down step.
- Game-intro and play screens of the 23 games not in the capture chain at default size (their intros were checked only for broken words at 1.15x to 2x).
- Notification permission prompt and denied state, reminders firing, help, delete-data dialog, pause and quit dialogs, focus session running and finished, training complete, badge unlock animation.
- Native performance and cold start; fps figures are headless web only. The full jest suite, type check and lint for 67d2988 (I ran only the seven suites this round touched).
