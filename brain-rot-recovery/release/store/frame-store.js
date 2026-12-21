/**
 * Store screenshots with a short title on each, in the app's identity: the raw captures in
 * screenshots/ (real app, real data, untouched) are placed whole on the icon's navy, under the
 * app name and a caption from listing.json. Same pixel size as the raw capture, JPEG, no alpha.
 *
 *   NODE_PATH=<playwright> node release/store/capture-store.js   (first)
 *   NODE_PATH=<playwright> node release/store/frame-store.js
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const IN = path.join(__dirname, 'screenshots');
const OUT = path.join(__dirname, 'framed');
const listing = require('./listing.json');
const font = (w) => `file://${path.join(ROOT, 'assets/fonts', `IBMPlexSansArabic_${w}.ttf`)}`;
const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const icon = dataUrl(path.join(ROOT, 'assets/icon.png'), 'image/png');
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

// Canvas = the raw capture's size. `k` scales type and spacing from the 1320 px iPhone canvas.
const DEVICES = {
  'ios-6.9': { width: 1320, height: 2868, k: 1 },
  'android-phone': { width: 1080, height: 1920, k: 0.78 },
};

const html = ({ width, height, k }, lang, caption, shot) => `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><style>
@font-face { font-family: Plex; font-weight: 600; src: url(${font('600SemiBold')}); }
@font-face { font-family: Plex; font-weight: 700; src: url(${font('700Bold')}); }
html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: #0E1624; }
body { box-sizing: border-box; display: flex; flex-direction: column; align-items: center;
  padding: ${110 * k}px ${80 * k}px ${96 * k}px; gap: ${64 * k}px;
  font-family: Plex, Inter, 'Liberation Sans', sans-serif; color: #F4EFE4; text-align: center; }
.brand { display: flex; align-items: center; gap: ${20 * k}px; font-weight: 600; font-size: ${34 * k}px; letter-spacing: 0.14em; color: #CFC6B4; }
.brand img { width: ${76 * k}px; height: ${76 * k}px; }
/* Two lines are kept for every caption, so the screen is the same size on every image. */
h1 { margin: ${-28 * k}px 0 0; font-weight: 700; font-size: ${lang === 'ar' ? 96 * k : 88 * k}px; line-height: 1.3; height: 2.6em;
  display: flex; align-items: center; justify-content: center; text-wrap: balance; max-width: ${1120 * k}px; }
.screen { flex: 1; min-height: 0; display: flex; justify-content: center; }
.screen img { height: 100%; border-radius: ${64 * k}px; border: ${4 * k}px solid #2A3547; box-sizing: border-box; }
</style></head><body>
<div class="brand"><img src="${icon}" alt=""><bdi>MIND RESET</bdi></div>
<h1>${caption}</h1>
<div class="screen"><img src="${shot}" alt=""></div>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  let count = 0;
  for (const [device, size] of Object.entries(DEVICES)) {
    const page = await browser.newPage({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    for (const lang of ['ar', 'en']) {
      if (ONLY && !ONLY.includes(`${lang}-${device}`)) continue;
      const dir = path.join(OUT, device, lang);
      fs.mkdirSync(dir, { recursive: true });
      for (const [name, caption] of Object.entries(listing[lang].screenshotCaptions)) {
        const raw = path.join(IN, device, lang, `${name}.jpg`);
        if (!fs.existsSync(raw)) throw new Error(`missing ${raw}: run capture-store.js first`);
        await page.setContent(html(size, lang, caption, dataUrl(raw, 'image/jpeg')));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
        const fits = await page.evaluate(() => {
          const h1 = document.querySelector('h1');
          return h1.scrollHeight <= h1.clientHeight + 1 && h1.scrollWidth <= h1.clientWidth + 1;
        });
        if (!fits) throw new Error(`${device}/${lang}/${name}: caption longer than two lines: ${caption}`);
        await page.screenshot({ path: path.join(dir, `${name}.jpg`), type: 'jpeg', quality: 92 });
        count++;
      }
    }
    await page.close();
  }
  await browser.close();
  console.log(`framed ${count} screenshots into ${path.relative(ROOT, OUT)}`);
})();
