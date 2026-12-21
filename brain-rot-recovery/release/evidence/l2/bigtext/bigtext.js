// Largest in-app text (1.3×) at 360×640: horizontal overflow, clipped boxes and ellipsized text per screen.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve, autoplay } = require(path.join(__dirname, '../../../../e2e/serve'));
const OUT = process.argv[2];
const ROUTES = ['/', '/training', '/games', '/progress', '/wellness', '/profile', '/settings', '/achievements', '/focus-session', '/warmup', '/privacy', '/about', '/help', '/game/memory-cards', '/game/logic-puzzles', '/game/read-remember', '/onboarding'];
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const report = [];
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, colorScheme: 'light', locale: lang === 'ar' ? 'ar-SA' : 'en-US' });
    const page = await ctx.newPage();
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    await page.goto(base + '/');
    await tid(`lang-${lang}`).click({ timeout: 20000 });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('onboarding-goal-skip').click();
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await tid('onboarding-skip').click();
    await page.waitForTimeout(600);
    // Play one game so progress, results and achievements have real content.
    await page.goto(base + '/game/number-compare');
    await tid('game-start').click({ timeout: 10000 });
    await autoplay(page);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, `${lang}-result.png`), fullPage: true });
    await page.goto(base + '/settings');
    await page.waitForTimeout(800);
    const largest = lang === 'ar' ? 'كبير جداً' : 'Largest';
    await page.locator(`[data-testid="settings-text"] [role="tab"]`).nth(2).click();
    await page.waitForTimeout(500);
    for (const r of ROUTES) {
      await page.goto(base + r);
      await page.waitForTimeout(1200);
      const res = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = { docOverflow: document.documentElement.scrollWidth - vw, clipped: [], ellipsis: [], offscreen: [] };
        for (const el of document.querySelectorAll('div, span')) {
          const cs = getComputedStyle(el);
          const txt = (el.innerText || '').trim().slice(0, 40);
          if (!txt || el.children.length > 3) continue;
          if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.ellipsis.push(txt);
          if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden') && el.scrollWidth > el.clientWidth + 2 && el.children.length === 0) out.clipped.push(txt);
          const b = el.getBoundingClientRect();
          if (el.children.length === 0 && b.width > 0 && (b.right > vw + 1 || b.left < -1)) out.offscreen.push(txt);
        }
        return out;
      });
      const name = `${lang}${r.replace(/\//g, '_') || '_today'}`;
      await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
      report.push({ lang, route: r, ...res });
      const flag = res.docOverflow > 0 || res.clipped.length || res.ellipsis.length || res.offscreen.length;
      console.log(`${flag ? 'CHECK' : 'ok   '} ${lang} ${r} overflow=${res.docOverflow} clipped=${res.clipped.length} ellipsis=${res.ellipsis.length} offscreen=${res.offscreen.length}`);
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
})();
