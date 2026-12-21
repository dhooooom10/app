// Progress chart labels at the largest in-app text (1.3x), 360 px, every period, ar and en.
const path = require('path');
const { chromium } = require('playwright');
const { serve, autoplay } = require(path.join(__dirname, '../../../../e2e/serve'));
const OUT = process.argv[2];
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  let bad = 0;
  for (const lang of ['ar', 'en']) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: lang === 'ar' ? 'ar-SA' : 'en-US' });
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
    await page.goto(base + '/game/number-compare');
    await tid('game-start').click({ timeout: 10000 });
    await autoplay(page);
    await page.goto(base + '/settings');
    await page.waitForTimeout(800);
    await page.locator(`[data-testid="settings-text"] [role="tab"]`).nth(2).click();
    await page.waitForTimeout(400);
    await page.goto(base + '/progress');
    await page.waitForTimeout(1200);
    for (const [i, period] of ['day', 'week', 'month'].entries()) {
      await page.locator('[role="tab"]').nth(i).click();
      await page.waitForTimeout(500);
      const res = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('div, span')) {
          const cs = getComputedStyle(el);
          if (el.children.length || cs.textOverflow !== 'ellipsis') continue;
          if (el.scrollWidth > el.clientWidth + 1) out.push(`${(el.innerText || "").trim()} ${el.scrollWidth}/${el.clientWidth} ${cs.fontSize}`);
        }
        return out;
      });
      bad += res.length;
      console.log(`${res.length ? 'CHECK' : 'ok   '} ${lang} ${period} truncated=${JSON.stringify(res)}`);
      const chart = page.locator('[data-testid="progress-period"]').first();
      await chart.scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        const el = document.querySelector('[data-testid="progress-period"]');
        let p = el && el.parentElement;
        while (p && p.scrollHeight <= p.clientHeight) p = p.parentElement;
        if (p) p.scrollTop += el.getBoundingClientRect().top - 60;
      });
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, `progress-${lang}-${period}.png`) });
    }
    await ctx.close();
  }
  console.log(bad ? `${bad} truncated labels` : 'no truncated labels');
  await browser.close();
  server.close();
})();
