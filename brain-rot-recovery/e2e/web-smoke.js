/**
 * End-to-end smoke test against the exported web build (QA only — the product
 * ships on iOS/Android). It plays the real app the way a person would:
 * onboarding → full 5-task check-in → four games → progress with real data,
 * and fails on any page error, console error or game that never finishes.
 *
 *   npx expo export --platform web --output-dir dist-web
 *   npm i --no-save playwright && npx playwright install chromium   (once)
 *   node e2e/web-smoke.js [ar|en] [light|dark] [screenshotDir]
 *
 * Games are played with random taps, so scores are low; that is expected.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [LANG = 'ar', SCHEME = 'light', SHOTS] = process.argv.slice(2);
const ROOT = path.resolve(__dirname, '..', 'dist-web');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.css': 'text/css' };

function serve() {
  if (!fs.existsSync(path.join(ROOT, 'index.html'))) throw new Error('Run `npx expo export --platform web --output-dir dist-web` first.');
  const server = http.createServer((req, res) => {
    let file = path.resolve(ROOT, '.' + decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
    // expo-sqlite on web needs cross-origin isolation (SharedArrayBuffer).
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

(async () => {
  const server = await serve();
  const BASE = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: SCHEME, locale: LANG === 'ar' ? 'ar-SA' : 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)));
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (name) => SHOTS && (await page.waitForTimeout(500), await page.screenshot({ path: path.join(SHOTS, `${LANG}-${SCHEME}-${name}.png`) }));
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const visible = async (id) => (await tid(id).count()) > 0 && (await tid(id).isVisible().catch(() => false));

  // Taps random controls in the play area until the game ends.
  async function autoplay(label, until) {
    const t0 = Date.now();
    while (Date.now() - t0 < 150_000) {
      if ((until && (await until())) || (await visible('game-result'))) return;
      const els = page.locator('[data-testid="play-area"] [role="button"]:not([aria-disabled="true"]), [data-testid="play-area"] [tabindex="0"]');
      const n = await els.count();
      if (n > 0) await els.nth(Math.floor(Math.random() * n)).click({ timeout: 500, force: true }).catch(() => {});
      await page.waitForTimeout(220);
    }
    errors.push(`game never finished: ${label}`);
    await shot('stuck-' + label);
  }

  try {
    await page.goto(BASE + '/');
    await tid(LANG === 'ar' ? 'lang-ar' : 'lang-en').click({ timeout: 15_000 });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await tid('onboarding-assess').click();

    for (let task = 0; task < 5; task++) {
      await tid('game-start').waitFor({ timeout: 10_000 });
      await shot(`checkin-${task + 1}`);
      await tid('game-start').click();
      await autoplay('checkin-' + task, async () => (await visible('assessment-results')) || (await visible('game-start')));
    }
    await tid('assessment-results').waitFor({ timeout: 10_000 });
    await shot('checkin-results');
    await tid('assessment-home').click();

    for (const id of ['color-focus', 'no-rush', 'read-remember', 'mental-math']) {
      await page.goto(`${BASE}/game/${id}`);
      await tid('game-start').click({ timeout: 10_000 });
      await autoplay(id);
      await shot('result-' + id);
    }
    for (const route of ['/', '/progress', '/games', '/training', '/wellness', '/profile', '/achievements', '/settings']) {
      await page.goto(BASE + route);
      await page.waitForTimeout(1500);
      // Progress must show real numbers now, not the empty state.
      if (route === '/progress' && !(await visible('progress-overall'))) errors.push('progress shows no score after 9 results');
      await shot(route === '/' ? 'today' : route.slice(1));
    }
  } catch (e) {
    errors.push('flow failed: ' + e.message.split('\n')[0]);
    await shot('failure');
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log(`web smoke (${LANG}, ${SCHEME}): passed`);
})();
