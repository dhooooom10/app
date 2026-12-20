/**
 * Records short videos of the redesigned experience on the web build (Playwright, 360×740):
 *  1. first run to Today (Arabic, dark)
 *  2. a memory game: intro, flips, result (English, light)
 *  3. a speed game to its staged result (Arabic, dark)
 *  4. Digital Wellness breathing (Arabic, dark)
 *
 *   npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/record-videos.js <outDir>
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/record-videos.js <outDir>');
fs.mkdirSync(OUT, { recursive: true });
const SIZE = { width: 360, height: 740 };

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();

  async function record(name, { lang, theme }, steps) {
    const ctx = await browser.newContext({ viewport: SIZE, colorScheme: theme, recordVideo: { dir: OUT, size: SIZE } });
    const page = await ctx.newPage();
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    const onboard = async (pace = 0) => {
      await page.goto(base + '/');
      await tid(`lang-${lang}`).click({ timeout: 20_000 });
      await page.waitForTimeout(pace);
      await tid('onboarding-language-next').click();
      for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(pace);
        await tid('onboarding-intro-next').click();
      }
      await page.waitForTimeout(pace);
      await tid('goal-focus').click();
      await page.waitForTimeout(pace / 2);
      await tid('onboarding-goal-next').click();
      await page.waitForTimeout(pace);
      await tid('age-adult').click();
      await tid('onboarding-age-next').click();
      await page.waitForTimeout(pace);
      await tid('onboarding-skip').click();
      await tid('screen-today').waitFor();
    };
    await steps({ page, tid, onboard });
    const video = page.video();
    await ctx.close();
    const src = await video.path();
    fs.renameSync(src, path.join(OUT, `${name}.webm`));
    console.log('recorded', name);
  }

  await record('01-first-run-ar-dark', { lang: 'ar', theme: 'dark' }, async ({ page, onboard }) => {
    await onboard(900);
    await page.waitForTimeout(1500);
    await page.mouse.move(180, 400);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(1500);
  });

  await record('02-memory-game-en-light', { lang: 'en', theme: 'light' }, async ({ page, tid, onboard }) => {
    await onboard();
    await page.goto(`${base}/game/memory-cards`);
    await tid('game-start').waitFor({ timeout: 10_000 });
    await page.waitForTimeout(2500);
    await tid('game-start').click();
    await tid('play-area').waitFor({ timeout: 6000 });
    await page.waitForTimeout(3500);
    for (let i = 0; i < 6; i++) {
      await tid(`card-${i}`).click().catch(() => {});
      await page.waitForTimeout(700);
    }
    await autoplay(page);
    await page.waitForTimeout(3000);
  });

  await record('03-speed-result-ar-dark', { lang: 'ar', theme: 'dark' }, async ({ page, tid, onboard }) => {
    await onboard();
    await page.goto(`${base}/game/number-compare`);
    await tid('game-start').click({ timeout: 10_000 });
    await tid('play-area').waitFor({ timeout: 6000 });
    await autoplay(page);
    await page.waitForTimeout(3500);
  });

  await record('04-breathing-ar-dark', { lang: 'ar', theme: 'dark' }, async ({ page, tid, onboard }) => {
    await onboard();
    await page.goto(`${base}/wellness`);
    await page.waitForTimeout(1500);
    await tid('wellness-warmup').click();
    await page.waitForTimeout(20_500);
  });

  await browser.close();
  server.close();
})();
