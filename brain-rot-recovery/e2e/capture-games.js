/**
 * Captures the play experience of one free game per category on the exported web build:
 * first-time intro, countdown, play, result, then the returning-player intro (collapsed
 * how-to, opened, hidden again). Also catches the memory card mid-flip.
 *
 *   npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/capture-games.js <outDir> [ar|en] [--reduce-motion]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/capture-games.js <outDir> [ar|en] [--reduce-motion]');
const LANG = process.argv[3] === 'en' ? 'en' : 'ar';
const REDUCE = process.argv.includes('--reduce-motion');
const GAMES = ['color-focus', 'memory-cards', 'pattern-recognition', 'reaction', 'sustained-attention'];

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, colorScheme: 'dark', reducedMotion: REDUCE ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const dir = path.join(OUT, `${LANG}${REDUCE ? '-reduce' : ''}`);
  fs.mkdirSync(dir, { recursive: true });
  const shot = (name) => page.screenshot({ path: path.join(dir, name + '.png') });
  const checks = [];
  const check = (name, ok) => checks.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);

  await page.goto(base + '/');
  await tid(`lang-${LANG}`).click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await tid('screen-today').waitFor();

  for (const [i, id] of GAMES.entries()) {
    const n = String(i + 1).padStart(2, '0');
    await page.goto(`${base}/game/${id}`);
    await tid('game-start').waitFor({ timeout: 10_000 });
    await page.waitForTimeout(900);
    await shot(`${n}-${id}-a-intro-first`);
    check(`${id}: first visit shows the rule`, (await tid('game-howto').count()) === 0);
    await tid('game-start').click();
    await page.waitForTimeout(500);
    await shot(`${n}-${id}-b-start`);
    await tid('play-area').waitFor({ timeout: 6000 });
    await page.waitForTimeout(1200);
    await shot(`${n}-${id}-c-play`);
    if (id === 'memory-cards') {
      // Wait for the preview to close, then turn one card and catch it mid-flip.
      await page.waitForTimeout(2600);
      await tid('card-0').click();
      await page.waitForTimeout(110);
      await shot(`${n}-${id}-d-flip-mid`);
      await page.waitForTimeout(400);
      await shot(`${n}-${id}-e-flip-done`);
    }
    await autoplay(page);
    await page.waitForTimeout(800);
    await shot(`${n}-${id}-f-result`);

    // Returning player: identity and Start first, the rule one tap away.
    await page.goto(`${base}/game/${id}`);
    await tid('game-start').waitFor({ timeout: 10_000 });
    await page.waitForTimeout(700);
    await shot(`${n}-${id}-g-intro-returning`);
    const collapsed = (await tid('game-howto').count()) === 1;
    check(`${id}: returning visit collapses the rule`, collapsed);
    if (collapsed) {
      await tid('game-howto').click();
      await page.waitForTimeout(700);
      await shot(`${n}-${id}-h-intro-opened`);
      check(`${id}: how-to opens`, (await tid('game-howto-hide').count()) === 1);
      await tid('game-howto-hide').click();
      await page.waitForTimeout(300);
      check(`${id}: how-to hides again`, (await tid('game-howto').count()) === 1);
    }
  }

  fs.writeFileSync(path.join(dir, 'checks.txt'), checks.join('\n') + '\n');
  console.log(checks.join('\n'));
  console.log(`captured into ${dir}; ${errors.length} page errors`);
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
  await browser.close();
  server.close();
})();
