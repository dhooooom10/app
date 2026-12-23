// Cold loads of a web build with the CPU slowed down: how many land on the startup error screen?
// Usage: node race.js <webRoot> <loads> <cpuRate>
const { chromium } = require('playwright');
const root = process.argv[2];
const LOADS = Number(process.argv[3] || 40);
const RATE = Number(process.argv[4] || 6);
process.env.WEB_ROOT = root;
const { serve } = require('/home/user/app/brain-rot-recovery/e2e/serve');
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  let errors = 0, ok = 0, other = 0;
  const msgs = new Set();
  for (let i = 0; i < LOADS; i++) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error' && /SQLite/.test(m.text())) msgs.add(m.text().slice(0, 60)); });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    await page.goto(base + '/settings');
    const r = await Promise.race([
      page.locator('[data-testid="error-screen"]').waitFor({ timeout: 60000 }).then(() => 'error'),
      page.locator('[data-testid^="screen-"]').first().waitFor({ timeout: 60000 }).then(() => 'ok'),
    ]).catch(() => 'timeout');
    if (r === 'error') errors++; else if (r === 'ok') ok++; else other++;
    await ctx.close();
  }
  console.log(`${root.split('/').pop()}: ${LOADS} cold loads at ${RATE}x CPU slowdown: ${ok} started, ${errors} startup error screen, ${other} neither in 60 s. SQLite console errors: ${[...msgs].join(' | ') || 'none'}`);
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
