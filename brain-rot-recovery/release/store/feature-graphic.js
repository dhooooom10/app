/**
 * Google Play feature graphic, 1024×500, one per language, from the real app icon,
 * name, tagline and skill names (the same words as in the app). Output is a 24-bit
 * PNG with no alpha channel, as Play requires. IBM Plex Sans Arabic has no Latin letters, so
 * English falls back to Inter (or another sans) the way the app falls back to the system font.
 *
 *   NODE_PATH=<playwright> node release/store/feature-graphic.js
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const font = (w) => `file://${path.join(ROOT, 'assets/fonts', `IBMPlexSansArabic_${w}.ttf`)}`;
const icon = `data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'assets/icon.png')).toString('base64')}`;

// Skill colours are the arcs of the icon; names are the app's own (src/i18n).
const SKILLS = [
  { color: '#B4E373', ar: 'التركيز', en: 'Focus' },
  { color: '#BF9BFE', ar: 'الذاكرة', en: 'Memory' },
  { color: '#71BFFF', ar: 'المنطق', en: 'Logic' },
  { color: '#FD9A73', ar: 'سرعة المعالجة', en: 'Processing speed' },
  { color: '#E7DDC8', ar: 'التركيز العميق', en: 'Deep focus' },
];
const COPY = {
  ar: { dir: 'rtl', tagline: 'أعد تشغيل عقلك', line: '28 لعبة قصيرة وتدريب يومي. دون إنترنت، ولا إعلانات.' },
  en: { dir: 'ltr', tagline: 'Restart your mind', line: '28 short games and daily training. Offline, no ads.' },
};

const html = (lang) => {
  const c = COPY[lang];
  return `<!doctype html><html lang="${lang}" dir="${c.dir}"><head><style>
@font-face { font-family: Plex; font-weight: 400; src: url(${font('400Regular')}); }
@font-face { font-family: Plex; font-weight: 600; src: url(${font('600SemiBold')}); }
@font-face { font-family: Plex; font-weight: 700; src: url(${font('700Bold')}); }
html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; background: #0E1624; }
body { font-family: Plex, Inter, 'Liberation Sans', sans-serif; color: #F4EFE4; display: flex; align-items: center; gap: 24px; padding-inline: 72px 48px; box-sizing: border-box; }
.text { flex: 1; display: flex; flex-direction: column; gap: 14px; }
.brand { font-weight: 700; font-size: 30px; letter-spacing: 0.14em; color: #CFC6B4; }
h1 { margin: 0; font-weight: 700; font-size: ${lang === 'ar' ? 64 : 56}px; white-space: nowrap; line-height: 1.2; }
p { margin: 0; font-size: 22px; line-height: 1.5; color: #CFC6B4; text-wrap: balance; }
.skills { display: flex; flex-wrap: wrap; gap: 10px 22px; margin-top: 10px; }
.skill { display: flex; align-items: center; gap: 9px; font-size: 20px; font-weight: 600; color: #E9E3D6; }
.dot { width: 12px; height: 12px; border-radius: 6px; }
img { width: 330px; height: 330px; flex: none; }
</style></head><body>
<div class="text">
  <div class="brand"><bdi>MIND RESET</bdi></div>
  <h1>${c.tagline}</h1>
  <p>${c.line}</p>
  <div class="skills">${SKILLS.map((s) => `<span class="skill"><span class="dot" style="background:${s.color}"></span>${s[lang]}</span>`).join('')}</div>
</div>
<img src="${icon}" alt="">
</body></html>`;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  for (const lang of ['ar', 'en']) {
    await page.setContent(html(lang));
    await page.evaluate(() => document.fonts.ready);
    const out = path.join(__dirname, `feature-graphic-${lang}.png`);
    await page.screenshot({ path: out, omitBackground: false });
    console.log('wrote', out);
  }
  await browser.close();
})();
