// Batch-render SVG/HTML files to PNG (one browser for all jobs).
// node render_batch.js jobs.json   where jobs = [{in, out, w, h, transparent, scale}]
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.scale || 1 });
    if (j.in.endsWith('.svg')) {
      const svg = fs.readFileSync(j.in, 'utf8').replace(/<\?xml[^>]*>/, '');
      const bg = j.transparent ? 'transparent' : (j.bg || 'white');
      await page.setContent(`<html><head><style>html,body{margin:0;background:${bg}}svg{display:block;width:${j.w}px;height:${j.h}px}</style></head><body>${svg}</body></html>`);
    } else {
      await page.goto('file://' + path.resolve(j.in));
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
    }
    if (j.pdf) {
      await page.pdf({ path: j.out, width: j.pdf.width, height: j.pdf.height, printBackground: true, preferCSSPageSize: true });
    } else {
      await page.screenshot({ path: j.out, omitBackground: !!j.transparent, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    }
    await page.close();
  }
  await browser.close();
})();
