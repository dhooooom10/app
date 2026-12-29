/**
 * Screenshots of the free version on the exported web build (QA only; the product ships on phones).
 * The web build has no store and no ads: the paywall shows example prices and the daily-limit screen
 * has no "watch an ad" button there. Everything else is the real screen.
 *
 *   EXPO_PUBLIC_PREMIUM_ENABLED=true npx expo export --platform web --output-dir <dir>
 *   WEB_ROOT=<dir> SHOTS=<out> LANG_UI=ar SCHEME=light NODE_PATH=<playwright> node e2e/free-version-shots.js
 *
 * Flow: onboarding (check-in skipped), the Games tab with the count of free games left, a locked game,
 * the paywall, three free games played to their results, then the daily limit and today's training.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay, splashGone } = require('./serve');

const LANG = process.env.LANG_UI === 'en' ? 'en' : 'ar';
const SCHEME = process.env.SCHEME === 'dark' ? 'dark' : 'light';
const OUT = process.env.SHOTS || path.join(__dirname, '..', 'release', 'evidence', 'm5');
const GAMES = ['reaction', 'number-compare', 'quick-decisions'];

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: SCHEME, locale: LANG === 'ar' ? 'ar-SA' : 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  const checks = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)));
  fs.mkdirSync(OUT, { recursive: true });
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const shot = async (name, fullPage = false) => {
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `${LANG}-${SCHEME}-${name}.png`), fullPage });
  };
  const check = async (label, id) => {
    const ok = await tid(id)
      .waitFor({ timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    checks.push(`${ok ? 'PASS' : 'FAIL'} ${label}`);
    return ok;
  };
  const open = async (route) => {
    await page.goto(base + route);
    await splashGone(page);
  };

  try {
    await open('/');
    await tid(LANG === 'ar' ? 'lang-ar' : 'lang-en').click({ timeout: 15_000 });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('goal-focus').click();
    await tid('onboarding-goal-next').click();
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await tid('onboarding-skip').click();
    await check('Today after onboarding', 'screen-today');

    await open('/games');
    await check('Games tab shows free games left', 'games-free-left');
    checks.push(`     text: ${await tid('games-free-left').innerText()}`);
    await shot('01-games-free-left');

    await open('/game/spot-difference');
    await check('a full-version game opens the locked screen', 'gate-locked');
    await shot('02-locked');
    await tid('gate-see-full').click();
    await check('the paywall opens from it', 'screen-premium');
    await check('prices appear (web: example prices)', 'premium-buy');
    await shot('03-paywall', true);
    await tid('premium-lifetime').click();
    await shot('04-paywall-lifetime', true);

    for (const [i, game] of GAMES.entries()) {
      await open(`/game/${game}`);
      await tid('game-start').click({ timeout: 15_000 });
      const done = await autoplay(page);
      checks.push(`${done ? 'PASS' : 'FAIL'} free game ${i + 1} (${game}) played to its result`);
      await page.waitForTimeout(1500);
      if (i === GAMES.length - 1) await shot('05-third-result', true);
    }

    await open('/games');
    checks.push(`     text after three games: ${await tid('games-free-left').innerText()}`);
    await shot('06-games-none-left');
    await open('/game/color-focus');
    await check('a fourth free game opens the daily limit', 'gate-limit');
    await shot('07-daily-limit');
    await tid('gate-training').click();
    await check("the limit screen leads to today's training", 'screen-training');
    await open('/game/color-focus?context=training&slot=0');
    await check('training still opens a game after the limit', 'game-start');
  } catch (e) {
    errors.push('script: ' + e.message.split('\n')[0]);
    await shot('error').catch(() => {});
  } finally {
    const report = [`free-version-shots ${LANG}/${SCHEME}`, ...checks, `errors: ${errors.length}`, ...errors].join('\n');
    fs.writeFileSync(path.join(OUT, `${LANG}-${SCHEME}-checks.txt`), report + '\n');
    console.log(report);
    await browser.close();
    server.close();
    process.exit(errors.length || checks.some((c) => c.startsWith('FAIL')) ? 1 : 0);
  }
})();
