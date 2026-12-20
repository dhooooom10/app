/**
 * Captures Digital Wellness on the web build: the tab, the breathing warm-up (in and out
 * phases, checking the 4 s / 6 s rhythm) and a running focus session.
 *
 *   npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/capture-wellness.js <outDir> [ar|en] [--light] [--reduce-motion]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/capture-wellness.js <outDir> [ar|en] [--light] [--reduce-motion]');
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

  await page.goto(base + '/');
  await tid(`lang-${LANG}`).click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await tid('screen-today').waitFor();

  await page.goto(`${base}/wellness`);
  await tid('screen-wellness').waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
  await shot('01-wellness');
  await shot('02-wellness-full', true);

  // Breathing: record when the phase label changes, then check the 4 s in / 6 s out rhythm.
  await tid('wellness-warmup').click();
  await tid('warmup-phase').waitFor({ timeout: 10_000 });
  const changes = [];
  let last = await tid('warmup-phase').innerText();
  const t0 = Date.now();
  let shotIn = false;
  let shotOut = false;
  while (Date.now() - t0 < 21_000 && changes.length < 3) {
    const now = await tid('warmup-phase').innerText().catch(() => last);
    if (now !== last) {
      changes.push({ at: Date.now(), label: now });
      last = now;
    }
    if (!shotOut && changes.length === 1 && Date.now() - changes[0].at > 3000) {
      await shot('04-breath-out');
      shotOut = true;
    }
    if (!shotIn && changes.length === 2 && Date.now() - changes[1].at > 2000) {
      await shot('03-breath-in');
      shotIn = true;
    }
    await page.waitForTimeout(50);
  }
  const outMs = changes.length >= 2 ? changes[1].at - changes[0].at : -1;
  const inMs = changes.length >= 3 ? changes[2].at - changes[1].at : -1;
  check(`out-breath lasts ~6 s (measured ${outMs} ms)`, Math.abs(outMs - 6000) < 450);
  check(`in-breath lasts ~4 s (measured ${inMs} ms)`, Math.abs(inMs - 4000) < 450);
  await tid('warmup-skip').click();
  await page.waitForTimeout(500);
  await shot('05-warmup-exercise');

  await page.goto(`${base}/focus-session`);
  await tid('focus-start').waitFor({ timeout: 10_000 });
  await page.waitForTimeout(400);
  await shot('06-focus-choose');
  await tid('focus-start').click();
  await tid('focus-clock').waitFor();
  await page.waitForTimeout(2500);
  await shot('07-focus-running');
  check('focus session runs', (await tid('focus-clock').count()) === 1);

  fs.writeFileSync(path.join(dir, 'checks.txt'), checks.join('\n') + '\n');
  console.log(checks.join('\n'));
  console.log(`captured into ${dir}; ${errors.length} page errors`);
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
  await browser.close();
  server.close();
})();
