/**
 * Google Play feature graphic, 1024×500, one per language, in the MIND RESET identity:
 *   - Arabic: the horizontal lockup with the mark on the right (mark, wordmark, Arabic tagline).
 *   - English: the mark and the wordmark as the app draws them, then "Restart your mind".
 * Then one line about the app and the five skills, each with its glyph and colour from the app's
 * categories (Today's skill tiles). Those colours are the app's skill colours, not the strokes of
 * the mark: the mark has four strokes, and its focus stroke is the primary teal.
 * Mark, wordmark, tagline and colours come from the app's own files (brand-art.js). The name is
 * never typed: it is the outlined wordmark, so its typeface cannot change. Other English text falls
 * back to Inter (IBM Plex Sans Arabic has no Latin letters), as the app falls back to the system font.
 * Output is a 24-bit PNG with no alpha channel, as Play requires.
 *
 *   NODE_PATH=<playwright> node release/store/feature-graphic.js
 */
const path = require('path');
const { chromium } = require('playwright');
const { ROOT, c, lockupSvg, brandWordmarkHtml, glyphSvg } = require('./brand-art');

const font = (w) => `file://${path.join(ROOT, 'assets/fonts', `IBMPlexSansArabic_${w}.ttf`)}`;

// The app's skill names (src/i18n, `skills`), in the app's order.
const SKILLS = [
  { key: 'focus', ar: 'التركيز', en: 'Focus' },
  { key: 'memory', ar: 'الذاكرة', en: 'Memory' },
  { key: 'logic', ar: 'المنطق', en: 'Logic' },
  { key: 'speed', ar: 'سرعة المعالجة', en: 'Processing speed' },
  { key: 'deep', ar: 'التركيز العميق', en: 'Deep focus' },
];
const COPY = {
  ar: { dir: 'rtl', line: '28 لعبة قصيرة وتدريب يومي مجاني. تعمل دون إنترنت.' },
  en: { dir: 'ltr', tagline: 'Restart your mind', line: '28 short games and free daily training. Works offline.' },
};

const html = (lang) => {
  const t = COPY[lang];
  const rtl = t.dir === 'rtl';
  // Arabic: the official lockup, 150 px tall (clear space a quarter of that is kept on every side).
  const brand = rtl ? lockupSvg(150, { rtl: true }) : `<div class="en-brand">${brandWordmarkHtml(84)}<div class="tagline">${t.tagline}</div></div>`;
  const chips = SKILLS.map(
    (s) => `<span class="skill" style="background:${c.skillSoft[s.key]}">${glyphSvg(s.key, 22, c.skill[s.key], { rtl })}<span>${s[lang]}</span></span>`,
  ).join('');
  return `<!doctype html><html lang="${lang}" dir="${t.dir}"><head><style>
@font-face { font-family: Plex; font-weight: 400; src: url(${font('400Regular')}); }
@font-face { font-family: Plex; font-weight: 600; src: url(${font('600SemiBold')}); }
html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; background: ${c.bg}; }
body { font-family: Plex, Inter, 'Liberation Sans', sans-serif; color: ${c.text}; box-sizing: border-box;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 30px; padding: 48px 64px; }
.en-brand { display: flex; flex-direction: column; align-items: center; gap: 14px; }
.tagline { font-size: 36px; font-weight: 400; line-height: 1.2; color: ${c.textMuted}; }
p { margin: 0; font-size: 22px; line-height: 1.5; color: ${c.textMuted}; }
.skills { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; max-width: 900px; margin-top: -6px; }
.skill { display: inline-flex; align-items: center; gap: 10px; padding: 9px 16px; border-radius: 999px;
  font-size: 19px; font-weight: 600; color: ${c.text}; }
.skill svg { flex: none; }
</style></head><body>
${brand}
<p>${t.line}</p>
<div class="skills">${chips}</div>
</body></html>`;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  for (const lang of ['ar', 'en']) {
    await page.setContent(html(lang));
    await page.evaluate(() => document.fonts.ready);
    // Nothing may spill out of the canvas or wrap the skills onto a third line.
    const fits = await page.evaluate(() => {
      const b = document.body;
      const rows = new Set([...document.querySelectorAll('.skill')].map((e) => Math.round(e.getBoundingClientRect().top)));
      return b.scrollWidth <= 1024 && b.scrollHeight <= 500 && rows.size <= 2;
    });
    if (!fits) throw new Error(`feature graphic (${lang}) does not fit`);
    const out = path.join(__dirname, `feature-graphic-${lang}.png`);
    await page.screenshot({ path: out, omitBackground: false });
    console.log('wrote', out);
  }
  await browser.close();
})();
