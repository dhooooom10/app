// Render an SVG or HTML file to PNG with Playwright.
// node render.js <in.svg|in.html> <out.png> <width> [height] [--transparent] [--scale=N]
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const [inp, out, w, h0, ...flags] = process.argv.slice(2);
  const transparent = flags.includes('--transparent') || h0 === '--transparent';
  const scaleFlag = [...flags, h0].find(f => f && f.startsWith('--scale='));
  const scale = scaleFlag ? +scaleFlag.split('=')[1] : 1;
  const W = +w; const H = (h0 && !h0.startsWith('--')) ? +h0 : W;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
  const abs = 'file://' + path.resolve(inp);
  if (inp.endsWith('.svg')) {
    const svg = fs.readFileSync(inp, 'utf8');
    const inline = svg.replace(/<\?xml[^>]*>/, '');
    await page.setContent(`<html><head><style>html,body{margin:0;background:transparent}svg{display:block;width:${W}px;height:${H}px}</style></head><body>${inline}</body></html>`);
  } else {
    await page.goto(abs); await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
  }
  await page.screenshot({ path: out, omitBackground: transparent, clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();
})();
