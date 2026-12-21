// Play one game N times in-app (no reloads); heap snapshots at game 5 and game N for a type-by-type diff.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require(path.join(__dirname, '../../../../e2e/serve'));
const OUT = process.argv[2];
const N = Number(process.env.N || 30);
const GAME = process.env.GAME || 'color-focus';
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch({ args: ['--js-flags=--expose-gc'] });
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.setDefaultTimeout(8000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  await page.goto(base + '/');
  await tid('lang-en').click({ timeout: 20000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await page.waitForTimeout(1000);
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    await page.waitForTimeout(300);
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    return +(metrics.find((m) => m.name === 'JSHeapUsedSize').value / 1048576).toFixed(2);
  };
  const snapshot = async (file) => {
    await cdp.send('HeapProfiler.collectGarbage');
    const chunks = [];
    const onChunk = (e) => chunks.push(e.chunk);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
    fs.writeFileSync(path.join(OUT, file), chunks.join(''));
  };
  const series = [];
  for (let i = 1; i <= N; i++) {
    await page.locator('a[href="/games"]').first().click();
    await page.waitForTimeout(300);
    await tid(`game-row-${GAME}`).click();
    await tid('game-start').click({ timeout: 10000 });
    const done = await autoplay(page, { maxMs: 60_000 });
    if (done) await tid('result-done').click().catch(() => page.goBack());
    else await page.goBack();
    await page.locator('a[href="/"]').first().click();
    await page.waitForTimeout(400);
    const h = await heap();
    series.push({ game: i, done, heapMB: h });
    console.log(i, done, h);
    if (i === 5) await snapshot('snap-5.heapsnapshot');
  }
  await snapshot(`snap-${N}.heapsnapshot`);
  fs.writeFileSync(path.join(OUT, 'leak.json'), JSON.stringify(series, null, 2));
  await browser.close();
  server.close();
})();
