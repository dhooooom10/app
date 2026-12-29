/**
 * Store screenshots from the real app (exported web build), with real data: a fresh install
 * goes through onboarding, plays the first two items of today's plan, Colour Focus twice
 * (answering by reading the screen) and Memory Cards once, then each screen is captured. Nothing is drawn or edited afterwards.
 * Every load opens with the animated logo (src/ui/BrandSplash.tsx), so each page.goto() is followed by splashGone().
 *
 *   npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=<playwright> node release/store/capture-store.js
 *
 * Sizes: iPhone 6.9" (1320×2868) for the App Store, and 1080×1920 (9:16) for Google Play,
 * whose screenshots may not be more than twice as long as they are wide.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay, splashGone } = require('../../e2e/serve');

const OUT = path.join(__dirname, 'screenshots');
const DEVICES = {
  'ios-6.9': { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 },
  'android-phone': { viewport: { width: 405, height: 720 }, deviceScaleFactor: 1080 / 405 },
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

async function playColorFocus(page, { shotAfter, onShot } = {}) {
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  await page.goto(page.base + '/game/color-focus');
  await splashGone(page);
  await tid('game-start').click({ timeout: 15_000 });
  let answered = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 120_000) {
    if (
      await tid('game-result')
        .isVisible()
        .catch(() => false)
    )
      return true;
    const pick = await page.evaluate(() => {
      const word = document.querySelector('[data-testid="stroop-word"]');
      if (!word) return null;
      const askWord = /What does the word say|ماذا تقول الكلمة/.test(document.body.innerText);
      const ink = getComputedStyle(word).color;
      const label = word.getAttribute('aria-label');
      const options = [...document.querySelectorAll('[data-testid^="color-"]')];
      const hit = options.find((o) =>
        askWord ? o.getAttribute('aria-label') === label : [...o.querySelectorAll('div')].some((d) => getComputedStyle(d).backgroundColor === ink),
      );
      return hit && hit.getAttribute('aria-disabled') !== 'true' ? hit.getAttribute('data-testid') : null;
    });
    if (pick) {
      if (shotAfter && answered === shotAfter) await onShot();
      await tid(pick)
        .click({ timeout: 1000 })
        .catch(() => {});
      answered++;
      await page.waitForTimeout(450);
    } else await page.waitForTimeout(150);
  }
  return false;
}

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const errors = [];
  for (const lang of ['ar', 'en']) {
    for (const [device, opts] of Object.entries(DEVICES)) {
      if (ONLY && !ONLY.includes(`${lang}-${device}`)) continue;
      const dir = path.join(OUT, device, lang);
      fs.mkdirSync(dir, { recursive: true });
      const ctx = await browser.newContext({ ...opts, colorScheme: 'light', locale: lang === 'ar' ? 'ar-SA' : 'en-US' });
      const page = await ctx.newPage();
      page.base = base;
      page.on('pageerror', (e) => errors.push(`${lang}/${device} pageerror: ${e.message}`));
      page.on('console', (m) => m.type() === 'error' && errors.push(`${lang}/${device} console: ${m.text().slice(0, 160)}`));
      const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
      const shot = async (name) => {
        await page.mouse.move(0, 0);
        await page.waitForTimeout(900);
        await page.screenshot({ path: path.join(dir, `${name}.jpg`), type: 'jpeg', quality: 92 });
      };

      await page.goto(base + '/');
      await splashGone(page);
      await tid(`lang-${lang}`).click({ timeout: 20_000 });
      await tid('onboarding-language-next').click();
      for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
      await page.locator('[data-testid="goal-focus"], [data-testid="age-adult"]').first().waitFor();
      if (await tid('goal-focus').count()) {
        await tid('goal-focus').click();
        await tid('onboarding-goal-next').click();
      }
      await tid('age-adult').click();
      await tid('onboarding-age-next').click();
      await tid('onboarding-skip').click();
      await page.waitForTimeout(800);

      // Two items of today's plan, so Today shows a plan in progress, as on a real second day.
      for (let i = 0; i < 2; i++) {
        await page.goto(base + '/');
        await splashGone(page);
        await tid('today-start').click({ timeout: 15_000 });
        await tid('game-start').click({ timeout: 15_000 });
        await autoplay(page);
      }
      await playColorFocus(page);
      await page.goto(base + '/game/memory-cards');
      await splashGone(page);
      await tid('game-start').click({ timeout: 15_000 });
      await autoplay(page);
      await playColorFocus(page, { shotAfter: 4, onShot: () => shot('02-game-playing') });
      await shot('03-game-result');

      for (const [name, route, ready] of [
        ['01-today', '/', 'screen-today'],
        ['04-games', '/games', 'screen-games'],
        ['05-progress', '/progress', 'screen-progress'],
        ['06-wellness', '/wellness', 'screen-wellness'],
        ['07-achievements', '/achievements', null],
      ]) {
        await page.goto(base + route);
        await splashGone(page);
        if (ready) await tid(ready).waitFor({ timeout: 15_000 });
        await shot(name);
      }
      await ctx.close();
      console.log('captured', lang, device);
    }
  }
  await browser.close();
  server.close();
  fs.writeFileSync(path.join(OUT, 'errors.txt'), errors.join('\n'));
  console.log(`${errors.length} page errors`);
})();
