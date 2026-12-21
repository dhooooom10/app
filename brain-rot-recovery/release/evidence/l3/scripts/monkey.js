// 20-minute monkey test on the web build: seeded random taps, back presses, scrolls and Escape across
// the whole app (both languages over time). Records page errors, console errors and any error screen.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require(process.env.E2E_SERVE || path.join(__dirname, '../../../../e2e/serve'));
const OUT = process.argv[2];
const MINUTES = Number(process.env.MINUTES || 20);
let seed = Number(process.env.SEED || 20261221);
const JUMPS = ['/', '/games', '/progress', '/wellness', '/profile', '/settings', '/training', '/focus-session', '/achievements', '/help', '/game/memory-cards', '/game/math-sprint'];
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(1500);
  ctx.on('page', (p) => p !== page && p.close().catch(() => {}));
  const issues = [];
  page.on('pageerror', (e) => issues.push({ t: Date.now(), kind: 'pageerror', msg: e.message.slice(0, 300), url: page.url() }));
  page.on('console', (m) => m.type() === 'error' && issues.push({ t: Date.now(), kind: 'console', msg: m.text().slice(0, 300), url: page.url() }));
  await page.goto(base + '/');
  const t0 = Date.now();
  let actions = 0, errorScreens = 0, blanks = 0, offsite = 0;
  const routes = new Set();
  let lastLog = t0;
  while (Date.now() - t0 < MINUTES * 60_000) {
    actions++;
    const r = rnd();
    try {
      if (!page.url().startsWith(base)) { offsite++; await page.goto(base + '/'); continue; }
      if (r < 0.06) await page.goBack();
      else if (r < 0.09) await page.keyboard.press('Escape');
      else if (r < 0.14) await page.mouse.wheel(0, (rnd() - 0.3) * 1200);
      else {
        const els = page.locator('[role="button"]:not([aria-disabled="true"]), [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], a[href], [tabindex="0"]');
        const n = await els.count();
        if (n) await els.nth(Math.floor(rnd() * n)).click({ timeout: 800, force: true }).catch(() => {});
      }
    } catch {}
    await page.waitForTimeout(120 + Math.floor(rnd() * 200));
    if (!page.url().startsWith(base)) continue;
    try { routes.add(new URL(page.url()).pathname.replace(/\/game\/.*/, '/game/*')); } catch {}
    // Now and then open a screen directly, as a notification or link would, to widen coverage.
    if (actions % 150 === 0) await page.goto(base + JUMPS[Math.floor(rnd() * JUMPS.length)]).catch(() => {});
    if (actions % 25 === 0) {
      const state = await page.evaluate(() => ({ err: !!document.querySelector('[data-testid="error-screen"]'), text: (document.body.innerText || '').trim().length })).catch(() => ({ err: false, text: 1 }));
      if (state.err) { errorScreens++; issues.push({ t: Date.now(), kind: 'error-screen', url: page.url() }); await page.locator('[data-testid="error-retry"]').click().catch(() => {}); }
      if (state.text === 0) {
        await page.waitForTimeout(1000);
        const again = await page.evaluate(() => (document.body.innerText || '').trim().length).catch(() => 1);
        const shot = `blank-${blanks}.png`;
        await page.screenshot({ path: path.join(OUT, shot) }).catch(() => {});
        const dom = await page.evaluate(() => ({ html: document.body.innerHTML.length, hiddenRoots: [...document.querySelectorAll('[aria-hidden="true"]')].length, textContent: (document.body.textContent || '').trim().slice(0, 120) })).catch(() => ({}));
        blanks++; issues.push({ t: Date.now(), kind: again === 0 ? 'blank' : 'blank-transient', url: page.url(), shot, dom });
        if (again === 0) await page.goto(base + '/');
      }
    }
    if (Date.now() - lastLog > 60_000) { lastLog = Date.now(); console.log(`${((Date.now() - t0) / 60000).toFixed(0)} min, ${actions} actions, ${issues.length} issues, ${routes.size} routes`); }
  }
  const summary = { minutes: MINUTES, seed: Number(process.env.SEED || 20261221), actions, routes: [...routes].sort(), offsite, errorScreens, blanks, pageErrors: issues.filter((i) => i.kind === 'pageerror').length, consoleErrors: issues.filter((i) => i.kind === 'console').length };
  fs.writeFileSync(path.join(OUT, 'monkey.json'), JSON.stringify({ summary, issues }, null, 2));
  console.log('SUMMARY', JSON.stringify(summary));
  await browser.close();
  server.close();
})();
