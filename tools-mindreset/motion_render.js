// Render Lottie pages to PNG frames (or one still) with Playwright + lottie-web.
// node motion_render.js jobs.json
// job = {html, w, h, out}                       -> one still, after window.__ready
//     | {html, w, h, outDir, frames: [f, ...]}  -> outDir/frame-0000.png ... via window.seek(f)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + path.resolve(j.html));
    try {
      await page.waitForFunction(() => window.__ready === true, null, { timeout: 20000 });
    } catch (e) { console.error(j.html, 'never ready', errors); throw e; }
    await page.evaluate(() => document.fonts.ready);
    if (j.frames) {
      fs.mkdirSync(j.outDir, { recursive: true });
      for (let i = 0; i < j.frames.length; i++) {
        await page.evaluate(f => window.seek(f), j.frames[i]);
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r())));
        await page.screenshot({ path: path.join(j.outDir, `frame-${String(i).padStart(4, '0')}.png`) });
      }
    } else {
      await page.screenshot({ path: j.out, fullPage: false });
    }
    if (errors.length) { console.error(j.html, errors); process.exitCode = 1; }
    await page.close();
  }
  await browser.close();
})();
