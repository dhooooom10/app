/**
 * Captures every screen of the exported web build for before/after design review:
 * Arabic and English × light and dark × small (360×640) and large (430×932) phones,
 * plus a reduced-motion pass. Progress, results and achievements use real data
 * produced by playing the check-in and a few games through the UI.
 *
 *   node e2e/capture-screens.js <outDir> [--reduce-motion]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

const OUT = process.argv[2];
const REDUCE = process.argv.includes('--reduce-motion');
if (!OUT) throw new Error('usage: node e2e/capture-screens.js <outDir> [--reduce-motion]');

const SIZES = { small: { width: 360, height: 640 }, large: { width: 430, height: 932 } };
const COMBOS = [];
for (const lang of ['ar', 'en']) for (const theme of ['light', 'dark']) for (const size of Object.keys(SIZES)) COMBOS.push({ lang, theme, size });
// ONLY=ar-dark-small,en-light-large limits the run to those combinations.
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
if (ONLY) COMBOS.splice(0, COMBOS.length, ...COMBOS.filter((c) => ONLY.includes(`${c.lang}-${c.theme}-${c.size}`)));

const ROUTES = [
  ['10-today', '/'],
  ['12-training', '/training'],
  ['13-games', '/games'],
  ['15-progress', '/progress'],
  ['17-wellness', '/wellness'],
  ['18-profile', '/profile'],
  ['19-settings', '/settings'],
  ['20-achievements', '/achievements'],
  ['21-focus-session', '/focus-session'],
  ['22-warmup', '/warmup'],
  ['23-privacy', '/privacy'],
  ['24-account', '/account'],
  ['25-about', '/about'],
  ['26-breathing', '/breathing'],
];

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const errors = [];
  const watch = (page) => {
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 160)));
  };
  const helpers = (page, dir) => {
    fs.mkdirSync(dir, { recursive: true });
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    const shot = async (name, full = false) => {
      await page.waitForTimeout(REDUCE ? 400 : 900);
      await page.screenshot({ path: path.join(dir, name + '.png'), fullPage: full });
    };
    return { tid, shot };
  };
  // Every load opens with the animated logo (src/ui/BrandSplash.tsx); screens are captured once it has left.
  const splashGone = (page) => page.locator('[data-testid="brand-splash"]').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
  const contextFor = (c) =>
    browser.newContext({ viewport: SIZES[c.size], colorScheme: c.theme, reducedMotion: REDUCE ? 'reduce' : 'no-preference', locale: c.lang === 'ar' ? 'ar-SA' : 'en-US' });

  // 1. First run, fresh for every combination.
  for (const c of COMBOS) {
    const ctx = await contextFor(c);
    const page = await ctx.newPage();
    watch(page);
    const { tid, shot } = helpers(page, path.join(OUT, `${c.lang}-${c.theme}-${c.size}`));
    await page.goto(base + '/');
    await splashGone(page);
    await tid(c.lang === 'ar' ? 'lang-ar' : 'lang-en').waitFor({ timeout: 20_000 });
    await shot('01-onboarding-language');
    await tid(c.lang === 'ar' ? 'lang-ar' : 'lang-en').click();
    await tid('onboarding-language-next').click();
    await shot('02-onboarding-intro');
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    // Optional steps of a redesigned onboarding are captured when present.
    await page.locator('[data-testid="goal-focus"], [data-testid="age-adult"]').first().waitFor();
    if (await tid('goal-focus').count()) {
      await shot('03a-onboarding-goal');
      await tid('goal-focus').click();
      await tid('onboarding-goal-next').click();
    }
    await tid('age-adult').click();
    await shot('03-onboarding-age');
    await tid('onboarding-age-next').click();
    await shot('04-onboarding-start');
    await tid('onboarding-skip').click();
    await page.waitForTimeout(800);
    await shot('05-today-empty');
    await page.goto(base + '/progress');
    await splashGone(page);
    // A full reload re-hydrates the store first; wait for the screen, not a fixed delay.
    await tid('screen-progress').waitFor({ timeout: 10_000 });
    await shot('06-progress-empty');
    await page.goto(base + '/game/memory-cards');
    await splashGone(page);
    await tid('game-start').waitFor({ timeout: 10_000 });
    await shot('07-game-intro');
    await ctx.close();
  }

  // 2. Real data: one person does the check-in and a few games, then every screen
  //    is captured in each language, theme and size.
  const ctx = await contextFor({ lang: 'ar', theme: 'light', size: 'large' });
  const page = await ctx.newPage();
  watch(page);
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const visible = async (id) => (await tid(id).count()) > 0 && (await tid(id).isVisible().catch(() => false));
  await page.goto(base + '/');
  await splashGone(page);
  await tid('lang-ar').click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await page.locator('[data-testid="goal-focus"], [data-testid="age-adult"]').first().waitFor();
  if (await tid('goal-focus').count()) {
    await tid('goal-focus').click();
    await tid('onboarding-goal-next').click();
  }
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-assess').click();
  for (let task = 0; task < 5; task++) {
    if (await visible('assessment-results')) break;
    await tid('game-start').waitFor({ timeout: 10_000 });
    await tid('game-start').click();
    await autoplay(page, { until: async () => (await visible('assessment-results')) || (await visible('game-start')) });
  }
  await tid('assessment-results').waitFor({ timeout: 10_000 });
  await helpers(page, path.join(OUT, 'ar-light-large')).shot('08-checkin-results');
  for (const id of ['memory-cards', 'number-compare']) {
    await page.goto(`${base}/game/${id}`);
    await splashGone(page);
    await tid('game-start').click({ timeout: 10_000 });
    await autoplay(page);
  }

  for (const c of COMBOS) {
    await page.setViewportSize(SIZES[c.size]);
    await page.emulateMedia({ colorScheme: c.theme, reducedMotion: REDUCE ? 'reduce' : 'no-preference' });
    await page.goto(base + '/settings');
    await splashGone(page);
    await page.waitForTimeout(800);
    await page.locator(`[data-testid="settings-language"] >> text=${c.lang === 'ar' ? 'العربية' : 'English'}`).first().click();
    await page.waitForTimeout(800);
    const { shot } = helpers(page, path.join(OUT, `${c.lang}-${c.theme}-${c.size}`));
    for (const [name, route] of ROUTES) {
      await page.goto(base + route);
      await splashGone(page);
      // A cold load renders nothing until fonts and data are ready (the native splash covers this), so wait for the screen.
      await page.locator('[data-testid^="screen-"]').first().waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(600);
      // Routes added by a later version simply don't exist in an older build.
      if (await page.locator('text=/Unmatched Route|doesn.t exist/i').count()) continue;
      await page.mouse.move(SIZES[c.size].width / 2, SIZES[c.size].height / 2);
      await shot(name);
      if (name === '10-today' || name === '13-games' || name === '15-progress' || name === '17-wellness') {
        await page.mouse.wheel(0, SIZES[c.size].height * 0.8);
        await shot(name.replace(/^(\d+)/, (n) => String(Number(n) + 1)) + '-scrolled');
      }
      // Settings > Notifications opens the reminders screen (older builds have no such row).
      if (name === '19-settings' && (await page.locator('[data-testid="settings-notifications"]').count())) {
        await page.locator('[data-testid="settings-notifications"]').first().click();
        await page.waitForTimeout(800);
        await shot('19a-settings-notifications');
      }
    }
    await page.goto(`${base}/game/color-focus`);
    await splashGone(page);
    await tid('game-start').click({ timeout: 10_000 });
    await page.waitForTimeout(3200);
    await shot('27-game-playing');
    await autoplay(page);
    await shot('28-game-result');
  }

  await browser.close();
  server.close();
  // Unknown routes fall back to the app's not-found screen; that is not an error.
  const real = errors.filter((e) => !/favicon/.test(e));
  fs.writeFileSync(path.join(OUT, 'errors.txt'), real.join('\n'));
  console.log(`captured into ${OUT}; ${real.length} page errors`);
})();
