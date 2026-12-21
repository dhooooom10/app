// 15-minute memory soak on the web build: repeat a full in-app loop (tabs, one game to its result,
// back) without reloading. Rows lower in the virtualized library are scrolled into existence first, force GC after each loop and sample JS heap, DOM nodes and listeners.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require(process.env.E2E_SERVE || path.join(__dirname, '../../../../e2e/serve'));
const OUT = process.argv[2];
const MINUTES = Number(process.env.MINUTES || 15);
const GAMES = ['color-focus', 'odd-one', 'memory-cards', 'number-compare', 'sequence-memory', 'logic-puzzles', 'moving-target', 'mental-math'];
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const tab = (href) => page.locator(`a[href="${href}"]`).first().click();
  await page.goto(base + '/');
  await tid('lang-en').click({ timeout: 20000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await page.waitForTimeout(1000);
  const sample = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    await page.waitForTimeout(300);
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
    return { heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(2), nodes: m.Nodes, listeners: m.JSEventListeners, documents: m.Documents };
  };
  const rows = [];
  const t0 = Date.now();
  rows.push({ loop: 0, min: 0, ...(await sample()) });
  console.log('loop 0', JSON.stringify(rows[0]));
  let loop = 0;
  while (Date.now() - t0 < MINUTES * 60_000) {
    loop++;
    const game = GAMES[loop % GAMES.length];
    try {
      await tab('/games');
      await page.waitForTimeout(400);
      // The library is a virtualized list: scroll until the row is rendered.
      for (let i = 0; i < 20 && !(await page.locator(`[data-testid="game-row-${game}"]`).count()); i++) {
        await page.mouse.move(195, 600);
        await page.mouse.wheel(0, 700);
        await page.waitForTimeout(250);
      }
      await tid(`game-row-${game}`).scrollIntoViewIfNeeded();
      await tid(`game-row-${game}`).click();
      await tid('game-start').click({ timeout: 10000 });
      const done = await autoplay(page, { maxMs: 60_000 });
      if (done) await tid('result-done').click().catch(() => page.goBack());
      else await page.goBack();
      await page.waitForTimeout(400);
      for (const h of ['/progress', '/wellness', '/profile', '/']) {
        await tab(h);
        await page.waitForTimeout(350);
      }
    } catch (e) {
      errors.push(`loop ${loop} (${game}): ${e.message.split('\n')[0]}`);
      await tab('/').catch(() => {});
    }
    const s = { loop, min: +((Date.now() - t0) / 60000).toFixed(1), game, ...(await sample()) };
    rows.push(s);
    console.log('loop', loop, JSON.stringify(s));
  }
  const first = rows.slice(1, 4), last = rows.slice(-3);
  const med = (a, k) => a.map((r) => r[k]).sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const n = rows.length - 1, xs = rows.slice(1).map((r) => r.loop), ys = rows.slice(1).map((r) => r.heapMB);
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const summary = {
    minutes: MINUTES, loops: loop,
    heapMB: { start: rows[0].heapMB, earlyMedian: med(first, 'heapMB'), lateMedian: med(last, 'heapMB'), slopePerLoopKB: +(slope * 1024).toFixed(1) },
    nodes: { earlyMedian: med(first, 'nodes'), lateMedian: med(last, 'nodes') },
    listeners: { earlyMedian: med(first, 'listeners'), lateMedian: med(last, 'listeners') },
    errors,
  };
  fs.writeFileSync(path.join(OUT, 'soak.json'), JSON.stringify({ summary, rows }, null, 2));
  console.log('SUMMARY', JSON.stringify(summary));
  await browser.close();
  server.close();
})();
