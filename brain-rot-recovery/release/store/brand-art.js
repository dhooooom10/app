/**
 * The brand as drawn in the app, for the store image scripts (feature-graphic.js, frame-store.js).
 * Nothing here is a second copy of the brand: the mark, the wordmark and the Arabic tagline come
 * from src/ui/brandMark.json (as in src/ui/Brand.tsx), and every colour from the dark scheme of
 * src/theme/palette.generated.ts (mark colours as in markColors, src/theme/tokens.ts).
 * The skill glyphs repeat CategoryGlyph (src/ui/CategoryArt.tsx); change both together.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const geometry = require(path.join(ROOT, 'src/ui/brandMark.json'));

function loadPalette() {
  const source = fs.readFileSync(path.join(ROOT, 'src/theme/palette.generated.ts'), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', js)(mod, mod.exports);
  return mod.exports;
}

/** Store images sit on the app's dark background, like the dark app and its launch screen. */
const c = loadPalette().darkScheme;
const markColors = { focus: c.primary, memory: c.skill.memory, speed: c.skill.speed, deep: c.skill.deep };
const STROKES = ['focus', 'memory', 'speed', 'deep'];

const polyline = (points) => points.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join('');

/** The mark's four strokes in its 100 × 100 box. */
const markPaths = () =>
  STROKES.map(
    (k) =>
      `<path d="${polyline(geometry.mark.strokes[k])}" fill="none" stroke="${markColors[k]}" stroke-width="${geometry.mark.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
  ).join('');

const W = geometry.words;
const outlines = (list, color) => list.map((p) => `<path transform="translate(${p.x} ${p.y})" d="${p.d}" fill="${color}"/>`).join('');

/** The mark alone, `size` px square. */
const markSvg = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">${markPaths()}</svg>`;

/** The outlined wordmark, `capHeight` px tall. */
const wordmarkSvg = (capHeight, color = c.text) =>
  `<svg width="${((W.width / W.wordmarkHeight) * capHeight).toFixed(2)}" height="${capHeight}" viewBox="0 0 ${W.width} ${W.wordmarkHeight}" aria-hidden="true">${outlines(W.wordmark, color)}</svg>`;

/**
 * The horizontal lockup with the Arabic tagline, `height` px tall, built as in the brand files
 * (mind-reset-brand/logo/horizontal*.svg): the mark is `height` square, the words start 0.2 × height
 * after it, at height / 100 scale, centred on the mark. `rtl` puts the mark on the right.
 */
function lockupSvg(height, { rtl = false } = {}) {
  const k = height / 100;
  const wordsW = W.width * k;
  const gap = 0.2 * height;
  const width = height + gap + wordsW;
  const wordsX = rtl ? 0 : height + gap;
  const markX = rtl ? wordsW + gap : 0;
  const wordsY = (height - W.height * k) / 2;
  return `<svg width="${width.toFixed(2)}" height="${height}" viewBox="0 0 ${width.toFixed(2)} ${height}" role="img" aria-label="MIND RESET">
<svg x="${markX.toFixed(2)}" y="0" width="${height}" height="${height}" viewBox="0 0 100 100">${markPaths()}</svg>
<g transform="translate(${wordsX.toFixed(2)} ${wordsY.toFixed(2)}) scale(${k})">${outlines(W.wordmark, c.text)}${outlines(W.tagline, c.textMuted)}</g>
</svg>`;
}

/**
 * The mark and the wordmark without the tagline, as the app's BrandWordmark draws them
 * (mark 1.45 s, wordmark cap height 0.72 s, gap 8/15 s), with the mark `markSize` px tall.
 * In Arabic the mark comes first from the right, as in the app and the brand's horizontal-rtl lockup.
 */
function brandWordmarkHtml(markSize, { rtl = false, color = c.text } = {}) {
  const s = markSize / 1.45;
  const parts = [markSvg(markSize), wordmarkSvg(+(0.72 * s).toFixed(2), color)];
  return `<span style="display:inline-flex;align-items:center;gap:${((8 / 15) * s).toFixed(1)}px;direction:ltr">${(rtl ? parts.reverse() : parts).join('')}</span>`;
}

/** CategoryGlyph: the shape that travels with each skill colour, so a skill reads without colour. */
function glyphSvg(skill, size, color, { rtl = false, stroke = 2.2 } = {}) {
  const line = `fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"`;
  const shapes = {
    focus: `<circle cx="12" cy="12" r="9" ${line}/><circle cx="12" cy="12" r="4.2" ${line}/><circle cx="12" cy="12" r="1.4" fill="${color}"/>`,
    memory: `<rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="${color}"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" ${line}/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" ${line}/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="${color}"/>`,
    logic: `<path d="M12 3 L21 19 H3 Z" ${line}/><path d="M12 10 L15.5 16 H8.5 Z" fill="${color}"/>`,
    speed: `<path d="M5 5 L12 12 L5 19" ${line}/><path d="M12 5 L19 12 L12 19" ${line} opacity="0.55"/>`,
    deep: `<circle cx="12" cy="8" r="3.6" fill="${color}"/><path d="M3.5 15.5 Q7.75 12.5 12 15.5 T20.5 15.5" ${line}/><path d="M3.5 19.5 Q7.75 16.5 12 19.5 T20.5 19.5" ${line} opacity="0.5"/>`,
  };
  // Speed points forward, which is left in Arabic, as in the app.
  const flip = skill === 'speed' && rtl ? ' style="transform:scaleX(-1)"' : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"${flip}>${shapes[skill]}</svg>`;
}

module.exports = { ROOT, c, markColors, markSvg, wordmarkSvg, lockupSvg, brandWordmarkHtml, glyphSvg };
