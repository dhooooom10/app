/**
 * Screenshots each section of the design-system showcase (src/app/showcase.tsx) for
 * docs/DESIGN-SYSTEM.md. The page only exists in a build made with EXPO_PUBLIC_SHOWCASE=1:
 *
 *   EXPO_PUBLIC_SHOWCASE=1 npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/capture-design-system.js <outDir> [ar|en] [--light]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, splashGone } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/capture-design-system.js <outDir> [ar|en] [--light]');
const LANG = process.argv[3] === 'en' ? 'en' : 'ar';
const LIGHT = process.argv.includes('--light');
const SECTIONS = ['brand', 'colors', 'type', 'buttons', 'category', 'progress', 'medals', 'game-kit', 'wellness', 'controls'];

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 420, height: 900 }, deviceScaleFactor: 2, colorScheme: LIGHT ? 'light' : 'dark', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const tag = `${LANG}-${LIGHT ? 'light' : 'dark'}`;
  fs.mkdirSync(OUT, { recursive: true });

  await page.goto(base + '/');
  await splashGone(page);
  await tid(`lang-${LANG}`).click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await tid('screen-today').waitFor();

  await page.goto(`${base}/showcase`);
  await splashGone(page);
  await tid('screen-showcase').waitFor({ timeout: 10_000 });
  await page.waitForTimeout(800);
  let n = 0;
  for (const id of SECTIONS) {
    const el = tid(`ds-${id}`);
    if ((await el.count()) === 0) continue;
    await el.scrollIntoViewIfNeeded();
    await el.screenshot({ path: path.join(OUT, `${tag}-${id}.png`) });
    n++;
  }
  console.log(`captured ${n}/${SECTIONS.length} sections into ${OUT} (${tag}); ${errors.length} page errors`);
  if (errors.length) console.log(errors.slice(0, 5).join('\n'));
  await browser.close();
  server.close();
})();
