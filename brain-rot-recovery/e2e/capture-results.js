/**
 * Captures the results screen (first game with its badge, a speed game with the separate
 * speed meter, the plan suggestion) and the tiered achievements screen on the web build.
 *
 *   npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/capture-results.js <outDir> [ar|en] [--light] [--reduce-motion]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/capture-results.js <outDir> [ar|en] [--light] [--reduce-motion]');
const LANG = process.argv[3] === 'en' ? 'en' : 'ar';
const LIGHT = process.argv.includes('--light');
const REDUCE = process.argv.includes('--reduce-motion');

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 1,
    colorScheme: LIGHT ? 'light' : 'dark',
    reducedMotion: REDUCE ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const dir = path.join(OUT, `${LANG}-${LIGHT ? 'light' : 'dark'}${REDUCE ? '-reduce' : ''}`);
  fs.mkdirSync(dir, { recursive: true });
  const shot = (name, fullPage = false) => page.screenshot({ path: path.join(dir, name + '.png'), fullPage });
  const checks = [];
  const check = (name, ok) => checks.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  const has = async (id) => (await tid(id).count()) > 0;

  await page.goto(base + '/');
  await tid(`lang-${LANG}`).click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await tid('screen-today').waitFor();

  const play = async (id) => {
    await page.goto(`${base}/game/${id}`);
    await tid('game-start').click({ timeout: 10_000 });
    await tid('play-area').waitFor({ timeout: 6000 });
    await autoplay(page);
  };

  // First ever game: the first badge is unlocked on the result. Speed never counts in memory games.
  await play('memory-cards');
  await page.waitForTimeout(260);
  await shot('01-result-staging');
  await page.waitForTimeout(1600);
  await shot('02-result-first-badge');
  check('first game shows the unlocked badge', await has('result-badge-first-session'));
  check('memory game has no speed meter', !(await has('result-speed')));

  // A speed game: accuracy and speed shown apart.
  await play('number-compare');
  await page.waitForTimeout(1600);
  await shot('03-result-speed');
  check('speed game shows the speed meter', await has('result-speed'));
  check('free play offers the next plan game', await has('result-suggestion'));

  await page.goto(`${base}/achievements`);
  await tid('screen-achievements').waitFor({ timeout: 10_000 });
  await page.waitForTimeout(900);
  await shot('04-achievements');
  await shot('05-achievements-full', true);
  check('achievements shows three tiers', (await has('tier-bronze')) && (await has('tier-silver')) && (await has('tier-gold')));

  fs.writeFileSync(path.join(dir, 'checks.txt'), checks.join('\n') + '\n');
  console.log(checks.join('\n'));
  console.log(`captured into ${dir}; ${errors.length} page errors`);
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
  await browser.close();
  server.close();
})();
