// Tablet sizes (Android 16 ignores the portrait lock on screens >= 600dp): overflow and clipped text per screen.
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require(path.join(__dirname, '../../../../e2e/serve'));
const OUT = process.argv[2];
const ROUTES = ['/', '/games', '/progress', '/wellness', '/profile', '/settings', '/training', '/focus-session', '/game/memory-cards', '/game/moving-target', '/game/spot-difference', '/game/logic-puzzles'];
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  for (const [w, h] of [[1280, 800], [800, 1280]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    await page.goto(base + '/');
    await tid('lang-ar').click({ timeout: 20000 });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('onboarding-goal-skip').click();
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await tid('onboarding-skip').click();
    await page.waitForTimeout(600);
    for (const r of ROUTES) {
      await page.goto(base + r);
      await page.waitForTimeout(1200);
      if (r.startsWith('/game/')) {
        await tid('game-start').click().catch(() => {});
        await page.waitForTimeout(1800);
      }
      const res = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
        const out = { overflowX: document.documentElement.scrollWidth - vw, ellipsis: 0, offscreen: 0, widest: 0 };
        for (const el of document.querySelectorAll('div, span')) {
          const cs = getComputedStyle(el);
          if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && !el.children.length) out.ellipsis++;
          const b = el.getBoundingClientRect();
          if (!el.children.length && b.width > 0 && (b.right > vw + 1 || b.left < -1)) out.offscreen++;
        }
        const play = document.querySelector('[data-testid="play-area"]');
        if (play) { const b = play.getBoundingClientRect(); out.playArea = `${Math.round(b.width)}x${Math.round(b.height)}`; out.playFits = b.bottom <= vh + 1; }
        return out;
      });
      const name = `${w}x${h}${r.replace(/\//g, '_')}.png`;
      await page.screenshot({ path: path.join(OUT, name) });
      console.log(`${w}x${h} ${r} ${JSON.stringify(res)}`);
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
})();
