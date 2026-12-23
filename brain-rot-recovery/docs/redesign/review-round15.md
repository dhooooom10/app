# MIND RESET: release UX review (round 15, web build captures)

Reviewer: independent senior product designer, premium-ux-reviewer method and rubric.
Profile: Showcase-grade consumer app. Gate: 85/100 or more, no open P0/P1, no dimension below 7.
Build: commit 6a4251a on release/1.0.0 (fixes 79277f0..6a4251a). The large-text copy `v4/dw` differs from `dist-web` only in the `Dimensions` patch of the entry bundle (byte diff checked); my own copy `ux15/dw` adds one line to `headlineFor` (`if (globalThis.__HL) return globalThis.__HL;`) so that every headline can be placed in the real headline element. One commit landed after the brief (c822223, web startup race); it is judged separately in section 4 and nothing else in this report uses it.

Evidence looked at (paths relative to `/tmp/claude-0/s/344122413877/scratchpad/`):
- All 225 screens in `r15/screens/` (8 variants: ar/en x dark/light x 360x640 / 430x932, plus `ar-light-large/08-checkin-results.png`), 0 page errors, as 4-up composites in `ux15/comp/`, and compared pixel by pixel with round 14 (`ux15/diff15.py`, list in `ux15/diff15.txt`: 99 changed images, every changed region looked at: data and time areas, the Notifications title, About and Privacy text, and the Arabic Today headline at 360 px). All 225 in `r15/screens-reduced/`.
- 64 game-state screens in `r15/games/ar|en/`, `checks.txt` 20/20 PASS per language, 0 page errors; changes against round 14 only in random trials and results (`ux15/cmp/games-ar.png`). `r15/a11y15.json` and `a11y.log`: 168 checks, 0 low contrast, 0 targets under 24 or 44 px, 0 unnamed controls, 0 horizontal overflow. `r15/fps15.log`: 5 animations at 60 fps, 0 frames over 33 ms, worst 17 ms. `r15/jest.txt` (120 suites, 746 tests pass), `tsc.txt` and `lint.txt` clean.
- Source of every claimed change (`git diff 79277f0^ 6a4251a`): `src/ui/fit.ts`, `advance.generated.ts`, `scripts/advance-widths.py`, `ui/Text.tsx`, `GameShell.tsx`, `CategoryArt.tsx`, `Header.tsx`, `Segmented.tsx`, `(tabs)/index.tsx`, `warmup.tsx`, `focus-session.tsx`, `critical-thinking/index.tsx`, `reminders.tsx`, `content/about.ts`, `privacy.ts`, i18n, and the new tests.
- My own checks, helpers in `ux15/` (nothing in the project was changed):
  - Simulation: as rounds 13 and 14 (`Dimensions.fontScale` = system size; every text not drawn with `allowFontScaling={false}` has font size and line height multiplied by min(size, 2); in-app size through the real setting). One correction: the team's `v5check/big14.js` and round 14's `ux14/big14.js` skip every `[role="tab"]`, which also matches the segmented controls and the Games skill chips (DIV role tab, they do scale on a phone); only the tab bar links are fixed size. My `ux15/big14.js` and `big15.js` skip `a[role="tab"]` only.
  - `headlines15.js`: all 24 Today headlines (12 per language) through the real headline element at 360 / 375 / 390 / 412 / 430 px and 20 sizes (system 1.0 to 2.0 including iOS 1.118 / 1.235 / 1.353 / 1.786, in-app 1.15 and 1.3, and combinations up to 2.6): 1968 renders, 164 configurations (`ux15/hl-part*.json`, summary `ux15/headlines15-summary.txt`, screens in `ux15/headlines/`). `realwidth.js` and `fitport.py` (a Python port of `fit.ts`) compare the app's width estimate with the browser's shaped width.
  - `intro15.js`: all 28 game intros, en and ar, 360 and 430 px, in-app 1.15 / 1.3 and system 1.12 / 1.24 / 1.35 / 1.64 / 2.0 / 2.6: 896 records (`ux15/intro/titles.jsonl`, summary `ux15/intro15-summary.txt`).
  - `big15.js`: 460 screens over 22 routes (Today, training, Games, Progress, Wellness, Profile, Settings, Notifications, Achievements, warm-up, focus, About, Privacy, Help, account, check-in, intros, play) at in-app 1.15 / 1.3, system 1.12 / 1.35 / 1.5 / 1.786 / 2.0 / 2.6, en and ar, 360 to 430 px, with a long name (`ux15/big/`, logs `ux15/big/log-*.txt`, every flagged screen in `ux15/big15-issues.txt`).
  - `warm15.js` and `focus15.js` (warm-up and running focus session at 360x640, 375x667, 360x800, 390x844, 430x932; `ux15/warm-focus-runs.txt`), `tiles15.js` (skill tiles, `ux15/tiles-log*.txt`), `ct15.js` (Critical Thinking example, `ux15/ct/`), and a copy of the team's `race.js` (`ux15/race/`).
  - Limits: web has no `adjustsFontSizeToFit` (used only in the Critical Thinking table), and this is a simulation, not a device.

## 1. Score

| # | Dimension | Score | Basis |
|---|---|---|---|
| 1 | Clarity & hierarchy | 9 | One primary action per screen; "plan" is gone from About, Privacy, the delete dialog and the premium list; the Settings row and the screen now both say "Notifications". |
| 2 | Layout & spacing | 9 | Default layouts unchanged and clean at 360 and 430 in both languages. The game intro hero puts the glyph above the name from 1.15x, skill tiles grow to 1.6x, the Today ring stays 108 px on short screens. The two non-scrolling screens are the gap (P2-2). |
| 3 | Typography | 8 | Both round-14 P1s are closed: 0 broken words in 1968 headline renders and 896 intro records. But the Arabic width estimate is 1.3x to 1.9x too wide, which brings lone last words back to three Arabic Today headlines at default size on 360 px and shrinks Arabic titles that fit (P2-3), and words still break in segmented controls and one header from about 1.8x (P2-1). |
| 4 | Color & contrast | 9 | Unchanged from round 14: every game colour 3:1 or more on every surface; 0 contrast failures in 168 checks. |
| 5 | Components & consistency | 9 | One kit, one fit helper now shared by headline, intro title and tiles. The helper is not used by `Segmented` or `Header`, the two components that still break words (P2-1). |
| 6 | States & feedback | 9 | Designed empty, countdown, pause, first-visit vs returning how-to (20/20 PASS per language), staged result. Level-up hint still missing (kept, P3-6). The web startup race is fixed after the brief (section 4). |
| 7 | Accessibility | 8 | The app's own Large and Extra large are now clean on every screen I ran, and system sizes up to 1.5x are clean too. From about 1.8x (iOS AX1, Android 1.8) segmented options break mid-word, and at 2x on short phones the warm-up and focus session draw text over text (P2-1, P2-2). |
| 8 | Responsive & mobile | 8 | No horizontal overflow anywhere (360 to 430 px, 1.0x to 2.6x). But the two `scroll={false}` screens overflow their space on 360x640 and 375x667 at 1.8x to 2x, and at 2.6x on 360x800 and 390x844 (P2-2); Today's Start button is still under the tab bar at 2x on 360x640 (P3-1). |
| 9 | RTL & localization | 9 | Mirroring, bidi, Arabic copy and the Latin vs Arabic comma all hold. Arabic game names and headlines never break. The Arabic-specific width problem is counted under Typography (P2-3). |
| 10 | Motion & performance | 9 | 5 measured animations at 60 fps, 0 long frames, worst 17 ms; one purposeful loop; reduce motion holds still. Web timing only. |
| | **Total** | **87 / 100** | |

**Verdict: PASS against the gate.** 87 is above 85, no dimension is below 7, and no P0 or P1 is open. Both round-14 P1s are fixed and the fixes hold under a much wider test than the team ran: 0 mid-word breaks in 1968 Today headline renders and 896 game intro records, with the widest real word at 94.2% of its column. Three P2s remain, and the team's own "11 screens at 2x clean" check does not hold: its simulation never scaled the segmented controls (P2-1), and its 2x set did not include Achievements, the warm-up or the focus session (P2-1, P2-2). P2-2 is the closest call: it is text drawn over text at the 200% mark, but only on 640 to 667 px tall phones and only in the two optional wellness screens, with every control still visible and working; on 360x800 and 390x844 it needs 2.6x (in-app Extra large on top of system 2x). I rate it P2 for that reason. If the team counts iPhone SE at AX2 as a release target, it should be fixed before 1.0, and it is a small change.

## 2. Top fixes that would raise the score most

1. **P2-2: let the warm-up and focus session scroll when they do not fit.** In `warmup.tsx` and `focus-session.tsx` use `Screen` with scrolling and `contentStyle={{ flexGrow: 1, justifyContent: 'center' }}` instead of `scroll={false}` + `flex: 1`, and size the orb (240) and ring (240) from the space left (for example `min(240, height - header - footer - text)`). Accessibility +0.5, Responsive +0.5. Effort S.
2. **P2-1: fit the two components that still break words.** In `Segmented.tsx`, size the label with `sizeForColumn` against the option width (about 79 px at 360), or switch to a vertical list of options when the longest label does not fit at the current size (better at AX sizes than three squeezed cells). In `Header.tsx`, run the title through `sizeForColumn` with the real title column (window minus 16 px padding minus two 48 px buttons). Add both to the fit test at 1.786 and 2.0 and 360 px. Fix the `[role="tab"]` skip in the team's simulation so the checks can see these. Typography +0.5, Accessibility +0.5. Effort S to M.
3. **P2-3: measure Arabic, do not take the widest form of every letter.** All the strings that are fitted are static (headlines, game names, skill names), so generate their shaped widths at build time with the same script (`scripts/advance-widths.py` already reads the font; add HarfBuzz shaping of each unbreakable piece per weight) and keep the per-letter estimate only for dynamic text. This restores the default-size no-widow rule in Arabic and stops unneeded shrinking. Typography +0.5. Effort M.
4. **P3-1: Start training above the fold at 2x on short phones.** When stacked and `height < 700`, drop "About 8 minutes left" or the greeting line, or place the button directly under the ring. Effort S.
5. **P3 sweep:** U+2011 in "warm‑up" (as done for "check‑in") so a centred header does not end on "warm-"; About EN "with a short training for each day" to "with a short training session for each day". Effort S.

## 3. Findings by severity

### P0
None.

### P1
None. Both round-14 P1s are fixed (section 4, claims 1 and 2).

### P2

**[P2-1] Words still break inside at about 1.8x to 2x where the fit helper is not used: segmented controls (Settings, Profile) and the Achievements header | 19-settings, 18-profile, 20-achievements, 360 to 390 px, en + ar**
Evidence:
- `ux15/big/s179-en-360-dark-19-settings.png` (system 1.786 = iOS AX1, close to Android 1.8): Theme "Syste / m", Text size "Norm / al". Same at 2x on 360 and 390 px (`ux15/big/s200c-en-360-dark-19-settings.png`, `s200c-en-390-light-19-settings.png`). Side by side: `ux15/cmp/seg-ax1.png`.
- `ux15/big/s179-en-360-dark-18-profile-scrolled.png`: Age group "Senior / s" from 1.786. Arabic at 2x: «مراهقون» broken (`ux15/big/s200c-ar-360-light-18-profile.png`).
- `ux15/big/log-D.txt`: all of these are clean at 1.5x; at 2.6x "Ligh / t", "Dar / k", "Larg / e", "Teen / s", "Adul / ts" and Arabic «حسب النظام» clipped (`ux15/cmp/s260.png`).
- Achievements header "Achievement / s" at 2x on 360 and 375 px (`ux15/big/s200-en-360-dark-20-achievements.png`, `ux15/warm/en-375x667-fs2-in1-achievements.png`); it fits at 390. Notifications header breaks at 2.6x.
- Why the team's check missed it: `ux15/cmp/team-vs-mine-settings.png` puts the team's 2x Settings capture (`v5check/big/z200-en-360-dark-19-settings.png`, segment labels still 15 px) next to mine. `v5check/big14.js:15` treats every `[role="tab"]` as fixed size; `Segmented` items are role tab and do scale on a phone (`Segmented.tsx:42`, `Text` with `maxFontSizeMultiplier` 2, no `allowFontScaling={false}`).
Cause in code: `Segmented` options are `flex: 1` with `paddingHorizontal: 6` and a 1.5 px border, about 79 px of text width at 360; "System" is 3.45 em and "Seniors" 3.49 em (Plex semibold), so the word needs 92 px at 15 px x 1.786. `Header` titles use the `heading` variant with two lines but no fit: "Achievements" is 6.6 em, 264 px at 2x, in a 248 px column at 360.
Why it matters: the Settings text-size control is exactly where a low-vision user lands, and it is the screen that looks broken at their size. Same failure class as round 14's P1s, but only from about 1.8x and off the main journey, so P2.
Fix: `sizeForColumn` on segmented labels and header titles, or a vertical option list from about 1.5x; extend the fit test to them; fix the simulation's skip list.
Effort: S to M

**[P2-2] Warm-up and focus session draw text over text at large sizes on short phones | 22-warmup (breath stage), focus session running, en**
Evidence (`ux15/warm-focus-runs.txt`, `ux15/cmp/warm.png`, `ux15/cmp/focus.png`):
- Warm-up, 375x667 (iPhone SE) at 2x: the header's second line "up" sits on "Sit comfortably. Follow", and "Breath 1 of 3" touches "Skip breathing" (`ux15/warm/en-375x667-fs2-in1-warmup.png`). Same at 1.786 on 360x640 (`ux15/warm/en-360x640-fs1.786-in1-warmup.png`) and at 2x on 360x640.
- Focus session running, 360x640 at 2x: "Focus / session" header under "Stay with one task", and "Breathe in… and out" hidden behind the Pause button (`ux15/focus/en-360x640-fs2-in1-focus-session.png`); worse at 2.6x (`en-360x640-fs2-in1.3-focus-session.png`).
- Not affected: 1.3x to 1.64x on 360x640; 2x on 360x800 and 390x844; Arabic at 2x (shorter lines). At 2.6x (in-app Extra large on top of system 2x) the warm-up overlaps on 360x800 and 390x844 too.
Cause in code: both screens use `Screen scroll={false}` with a `flex: 1, justifyContent: 'center'` body holding a 240 px orb or ring (`warmup.tsx:114-140`, `focus-session.tsx:128-160`). When the text grows, the centred body is taller than its box and overflows up into the header and down into the footer; nothing can scroll. Yoga centres overflowing content the same way, so this is not a web artefact.
Why it matters: losing text to overlap at 200% is a WCAG 1.4.4 failure on those phones, and the warm-up is offered from the Today screen. P2 and not P1 because it needs 1.8x to 2x on a 640 to 667 px tall phone (or 2.6x elsewhere), the screens are optional, and Skip, Pause and End stay visible and work.
Fix: scrollable `Screen` with `contentStyle={{ flexGrow: 1, justifyContent: 'center' }}`; orb and ring sized from the space left.
Effort: S

**[P2-3] The Arabic width estimate is 1.3x to 1.9x too wide: lone last words return on Today at default size, and Arabic titles shrink when they fit | 10-today and 05-today-empty at 360 px; game intros at 2x; Today at 1.35x and up, ar**
Evidence:
- Default size, 360 px: 3 of 12 Arabic headlines now end on one word: «خطوة صغيرة / اليوم.», «ابدأ من حيث تشعر / بالراحة.», «أنجزت تدريب / اليوم.» (`ux15/cmp/ar-widows.png`, `ux15/headlines/ar-360-fs1-in1-0.png`, `-4.png`, `-9.png`). The capture shows it too: `r15/screens/ar-light-small/10-today.png` and `ar-dark-small/05-today-empty.png` against round 14 (`ux15/cmp/today-ar.png`), where these were joined. English: 0 of 12 (`ux15/headlines15-summary.txt`).
- Why: `fit.ts` measures Arabic with the widest of the initial, medial, final and isolated forms of each letter. Shaped widths from the browser against the estimate at the 26 px default size, margin included (`ux15/ar-headline-widths.txt`, from `realwidth.js` and `fitport.py`): «تشعر بالراحة.» estimate 207 px, real 135 px, in a 196 px column; «صغيرة اليوم.» 197 vs 130; «تدريب اليوم.» 197 vs 132; «استمتع باستراحة.» 291 vs 177. Over 61 Arabic pieces the estimate is 1.01x to 1.93x the real width (median 1.35). English is 1.000x to 1.034x, as intended.
- Over-shrink: «انتهيت لليوم. استمتع باستراحة.» drawn at 55 px instead of 68 at 2.6x and 33 instead of 36 at 1.39x, while its widest word fills 62% of the column; game intro names «تحدي المشتتات» 45 px, «ذاكرة التسلسل» 47, «الانتباه الانتقائي» 50 instead of 52 at 2x on 360 px, although the real widest words are 153 to 198 px in a 296 px column (`ux15/intro15-summary.txt`, `ux15/ar-intro-widths.txt`).
Why it matters: "no lone last words" was one of round 14's default-size strengths; it is now lost on the home screen in the product's first language at the most common Android width. The over-shrink is mild but makes Arabic titles smaller than English ones for no reason.
Fix: shaped widths for the static fitted strings at build time (top fix 3), or for Arabic use a typical form (median) instead of the widest plus the 5% margin, and verify against shaped widths in a test.
Effort: M

### P3

**[P3-1] At 2x on a 360x640 phone the Today primary action is still under the tab bar | 10-today**
Evidence: `ux15/cmp/s200-a.png` (`ux15/big/s200-en-360-dark-10-today.png`): the ring now stays at 108 px (measured, claim 5), but greeting, three-line headline and minutes line still push "Start training" mostly under the tab bar. Fix: top fix 4. Effort S.

**[P3-2] Critical Thinking at 2x and above | 27-play, game intro, en**
Evidence: `ux15/cmp/ct.png`: the intro example keeps "Shop A / Shop B" whole up to 2x (claim 8 holds), but at 2.6x the cells read "Sho..." on web (the cells use `adjustsFontSizeToFit`, so a phone will shrink them instead; `ux15/ct/en-360-fs2-in1.3.png`), and the answer line wraps "Shop / A" at 2x. In play at 2x on 360x640, table headers read "We..." on web and the question sits below the fold of its scroll area (`ux15/cmp/s200-b.png`). Fix: U+00A0 in "Shop A" / «فصل ب»; let the question come before the table at large sizes. Effort S.

**[P3-3] Extremes at 2.6x (in-app Extra large on top of system 2x, beyond the 200% mark)**
Evidence (`ux15/big15-issues.txt`, `ux15/cmp/s260.png`): Notifications header broken, About header truncated, up-next names "Number" and "Memory" broken in the training list, "Team" in the Critical Thinking table, the profile name truncated, «English» broken in the Arabic language switch. These go away with P2-1's fit and a cap of the combined size at 2.0 (in-app x system), which would also make 2.6x unreachable. Effort S.

**[P3-4] Hyphen breaks in titles**
"Focus warm- / up" in the centred header at 1.786x to 2x, "short- / video" at 1.35x, "pop- / ups." in the Distraction how-to at 1.3x and up. These are legal break points, not mid-word splits, but a header ending on "warm-" looks unfinished. Use U+2011 in "warm‑up" titles as already done for "check‑in" (note the Arabic font has no U+2011 glyph, round 14 P3-6). Effort S.

**[P3-5] Copy and surface nits**
- About EN: "with a short training for each day" (`content/about.ts:12`) reads as a translation; "with a short training session each day". Arabic «مع تدريب قصير لكل يوم» is natural.
- The Notifications screen now has the default background (claim 7), but its card keeps the Wellness tint (`r15/screens/*/19a-settings-notifications.png`, `ux15/cmp/notif.png`); acceptable, slightly off from the other Settings cards.
Effort S.

**[P3-6] Kept on purpose: level-up hint, "up next" marker by hue only, «ملفي» / «ملفك الشخصي»**
Judgement: agree with all three for 1.0. The result's "Next time: level N" is a motivation gap, not a usability one. The marker is supplementary (the ring reads "0/4" and the button names the action), so hue alone is acceptable. «ملفي» on a tab and «ملفك الشخصي» as a card title are both natural Arabic for their place; the mix is the smallest naming seam left.

**[P3-7] Web-only startup race (resolved after the brief)**
`r15/screens-reduced/ar-light-small/18-profile.png` shows the startup error screen («حدث خطأ غير متوقع»), console "The SQLite web worker has not finished loading". Not counted: the stores ship iOS and Android, and c822223 fixes the web path (section 4).

## 4. Verification of the claimed changes

| # | Claim | Result | What I saw |
|---|---|---|---|
| 1 | P1-1: Today headline fitted to its column (`fit.ts`, generated advances, 5% margin, Arabic widest contextual form), last pair joined only when it fits (f2992b7) | **Holds, with a new Arabic side effect (P2-3)** | 1968 renders through the real headline element, 24 headlines, 5 widths, 20 sizes up to 2.6x: 0 words broken. Widest real piece 94.2% of its column (en 390 px, "That counts." at 1.3x; `ux15/headlines15-summary.txt`). Column in the DOM equals the code (196 px at 360 beside the ring). English estimate is never narrow (1.000x to 1.034x real). Arabic estimate is up to 1.93x wide: default-size lone last words on 3 of 12 Arabic headlines at 360 px and unneeded shrinking (P2-3). The new test compares the estimate with itself, so it cannot catch either. |
| 2 | P1-2: game intro glyph above the name from 1.15x; name fitted (5f5c456) | **Holds** | 896 intro records: glyph absolute at 1.12x, above the name from 1.15x for every game in both languages; 0 mid-word breaks; names shrink only at 2x and 2.6x (en "Shape Classification" 44 px, "Number Comparison" 49, "Pattern Recognition" 50 at 2x on 360). Screens: `ux15/cmp/intro-a115-en.png`, `intro-s200-en.png`, `ux15/intro/S-*.png`. Arabic names shrink without need (P2-3). |
| 3 | P2: second line from 1.15x for exercise labels, header titles, game names, Today greeting (8310cdc) | **Holds** | `SECOND_LINE_AT = 1.15` in `theme/index.ts`; at in-app 1.15 and 1.3 and system 1.12 every route clean (`ux15/big/log-A*.txt`, `log-E.txt`). In-app Extra large: "Exercise 4 · Deep / focus", "Good afternoon, / Alexandra" in full (`ux15/cmp/a130-en.png`); at system 1.118 the long greeting still fits on one line. Header titles are not fitted, only given a second line (P2-1). |
| 4 | P2: skill tiles grow to 1.6x, short name from 1.15x, full name for screen readers (8a46f7d) | **Holds** | `ux15/tiles-log.txt`, `tiles-log-ar.txt`, `ux15/cmp/tiles.png`: 112 px at 1.0, 123 at 1.1, 129 at 1.15 with "Speed" / «السرعة», 146 at 1.3, 179 from 1.6; labels 39 to 40 px at 2.6x, none broken or clipped in either language; `aria-label` keeps "Processing speed". |
| 5 | P3: Today ring keeps its normal size when the window is under 700 px (21dc2e4) | **Partly holds** | Ring measured at 108 px on 360x640 at every size I ran, 2x and 2.6x included (`ux15/big/log-*.txt`, ring field). But "Start training" is still mostly under the tab bar at 2x on 360x640 (P3-1). |
| 6 | P3: "plan" wording removed; privacy date 2026-12-23 (898a6bb) | **Holds** | No user-facing "plan" / «خطة» left in i18n or content; About, Privacy, delete dialog and premium list changed (`ux15/cmp/about.png`, `privacy.png`); `PRIVACY_UPDATED` 2026-12-23. Copy nit in P3-5. |
| 7 | P3: Notifications screen title; Settings background (3de74cc) | **Holds** | Row and screen both "Notifications" / «الإشعارات», default background (`r15/screens/*/19a-settings-notifications.png`, `ux15/cmp/notif.png`). Card tint note in P3-5. |
| 8 | P3: Critical Thinking example widens up to 1.3x (6a4251a) | **Holds up to 2x** | Example 240 x min(zoom, 1.3) = 312 px; "Shop A" / "Shop B" whole at 1.5x and 2x in both languages; "Sho..." at 2.6x on web only (P3-2, `ux15/cmp/ct.png`). |
| T1 | Team check: intros leave only "pop-ups." broken | **Holds** | Same result in my 896 records: only the hyphen break "pop- / ups." in the Distraction how-to (1.3x at 430, 1.35x, 1.64x, 2x, 2.6x). |
| T2 | Team check: 2142 browser renders, widest 97.2% | **Consistent** | My independent 1968 renders: 0 breaks, widest 94.2%. I did not rerun the team's set. |
| T3 | Team check: 11 screens at 2x clean | **Does not hold** | The team's simulation leaves segmented controls and skill chips at 1x (`v5check/big14.js:15`, `ux15/cmp/team-vs-mine-settings.png`), so its Settings and Profile at 2x looked clean; with them scaled they break from 1.786x (P2-1). Achievements, warm-up and focus session were not in the set (P2-1, P2-2). |
| K | Not done on purpose: next-level hint, marker by hue, ملفي / ملفك | **Agree** | See P3-6. |
| W | After the brief: c822223, web startup waits for the SQLite worker | **Holds** | My copy of the team's `race.js` (`ux15/race/old.txt`, `new.txt`), 12 cold loads each at 6x CPU slowdown: `dist-web` (6a4251a) 6 error screens, `dw-new` 0. `start()` calls `bootstrap()` at once when `Platform.OS !== 'web'`, so native start-up is unchanged by reading; `start.test.ts` 2 tests pass. On web a rejected async open still falls through to `bootstrap()`, which is the old behaviour, acceptable. |

Round-14 findings not in the claim list: P3-1 (greeting cut at 1.2x to 1.39x) fixed by claim 3; P3-6 notes on U+2011, colour-vision margins and Android tab labels unchanged.

## 5. What is already good (keep)

- **The fit approach is the right one, and it works where it is used.** One helper, generated from the real font, now sizes the Today headline, the game intro names and the skill tiles. 0 broken words in close to 2900 title renders across both languages, 5 widths and 1.0x to 2.6x, and the English estimate is never narrower than the real text. Extending it to `Segmented` and `Header` closes P2-1.
- **The app's own text sizes are now clean.** Large (1.15x) and Extra large (1.3x) show no broken, cut or overlapping text on any route I ran, in either language, with long names.
- **Large text that adapts, not just scales:** the intro glyph moves above the name, tiles grow and switch to short names with the full name kept for screen readers, the Today hero stacks and the ring stays small on short screens.
- **A real system, applied everywhere.** Matte navy and warm paper, flat category blocks, one teal action colour, amber for rewards; dark and light both designed; copy is calm and now consistent ("training", "Notifications").
- **Arabic is first-class.** Mirrored layout and icons, natural copy, Arabic names and headlines never break at any size.
- **Clean signals.** 0 page errors in the screen and game captures, 168 accessibility checks with 0 failures, 60 fps with no long frames, 746 tests, type check and lint clean, and a web start-up race found and fixed the same day with a reproduction.

## 6. NOT VERIFIED

- Physical iPhones and Android phones: 3x rendering, safe areas, 120 Hz motion, haptics, sounds.
- Real system text sizes. All large-text results are a web simulation; P2-1 and P2-2 need a device check at iOS AX1 and AX2 on an iPhone SE and a 6.1-inch phone, and Android 1.8 and 2.0 on a 360x640 / 360x800 phone, in both languages. Android `textBreakStrategy="balanced"` and iOS `push-out` were not exercised.
- `adjustsFontSizeToFit` in the Critical Thinking table on a phone (P3-2).
- Shaped Arabic widths on iOS and Android text engines (P2-3 uses the browser's shaping of the same font file).
- VoiceOver and TalkBack: reading order, the full skill names on tiles, the hidden ring figures, focus after navigation.
- Notification permission prompt and denied state, reminders firing, delete-data dialog, pause and quit dialogs, focus session finished, training complete, badge unlock animation (the focus session was checked running only).
- Native performance and cold start; fps figures are headless web only. The c822223 web build was used only for the race check.
