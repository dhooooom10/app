/**
 * Plays every game in the catalog to its result screen on the exported web build and
 * records, per game: whether a result appeared, how long it took, the accuracy line,
 * a screenshot of the result, and any page or console errors.
 *
 *   npx expo export --platform web --output-dir dist-web
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/every-game.js <outDir> [ar|en]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/every-game.js <outDir> [ar|en]');
const LANG = process.argv[3] === 'en' ? 'en' : 'ar';

const types = fs.readFileSync(path.join(__dirname, '..', 'src', 'core', 'types.ts'), 'utf8');
const ALL = [...types.match(/GAME_IDS = \[([\s\S]*?)\]/)[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
// ONLY=a,b plays just those games.
const GAMES = process.env.ONLY ? ALL.filter((g) => process.env.ONLY.split(',').includes(g)) : ALL;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', locale: LANG === 'ar' ? 'ar-SA' : 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();

  // First run in the chosen language, skipping the check-in.
  await page.goto(base + '/');
  await tid(`lang-${LANG}`).click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await tid('screen-today').waitFor({ timeout: 10_000 });

  const rows = [];
  for (const id of GAMES) {
    const before = errors.length;
    const t0 = Date.now();
    await page.goto(`${base}/game/${id}`);
    let ok = false;
    let accuracy = '';
    try {
      await tid('game-start').click({ timeout: 15_000 });
      ok = await autoplay(page, { maxMs: 240_000 });
      // Random taps can miss multiple-choice games; answer their numbered options in turn instead.
      for (let i = 0; !ok && i < 40 && (await page.locator('[data-testid^="option-"]').count()) > 0; i++) {
        await page
          .locator('[data-testid="option-0"]')
          .first()
          .click({ force: true, timeout: 2000 })
          .catch(() => {});
        await page.waitForTimeout(1300);
        ok = (await tid('game-result').count()) > 0;
      }
      if (ok) {
        await page.waitForTimeout(1200);
        accuracy = (
          (await tid('result-accuracy')
            .innerText()
            .catch(() => '')) || ''
        )
          .replace(/\s+/g, ' ')
          .trim();
        await page.screenshot({ path: path.join(OUT, `${id}.png`) });
      }
    } catch (e) {
      errors.push(`${id}: ${e.message.split('\n')[0]}`);
    }
    const row = { id, result: ok, seconds: Math.round((Date.now() - t0) / 1000), accuracy, errors: errors.slice(before) };
    rows.push(row);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${row.seconds}s ${accuracy}${row.errors.length ? ' errors=' + row.errors.length : ''}`);
  }

  fs.writeFileSync(path.join(OUT, 'every-game.json'), JSON.stringify({ lang: LANG, date: new Date().toISOString(), rows }, null, 2));
  const passed = rows.filter((r) => r.result).length;
  console.log(`\n${passed}/${rows.length} games reached a result; ${errors.length} errors`);
  await browser.close();
  server.close();
  process.exit(passed === rows.length && errors.length === 0 ? 0 : 1);
})();
