/**
 * Checks the opening logo animation (src/ui/BrandSplash.tsx) on the exported web build, the way a person meets it:
 *   1. first open: the full reveal (the fifth, blue ring segment is drawn, about 1.5 s);
 *   2. next open: the short version (four strokes, about 0.5 s);
 *   3. a tap during the reveal skips to the end;
 *   4. reduce motion: the logo appears and holds still;
 *   5. an English browser picks Arabic on the first screen, then the app is opened again: the short version, not the
 *      reveal (on a phone this opening is the reload that applies Arabic's layout direction);
 *   6. the frame rate while the reveal runs (headless Chromium; indicative only, not a phone).
 * Also saves frames of each version. Web only: the sound logo, the native launch screen and device frame rates
 * need a phone.
 *
 *   NODE_PATH=<playwright> node e2e/splash-check.js <outDir>
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./serve');

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node e2e/splash-check.js <outDir>');
fs.mkdirSync(OUT, { recursive: true });

// Records when the splash appears and leaves, how many strokes its mark has, whether they move, and frame times.
const PROBE = () => {
  const log = (window.__splash = { appear: null, gone: null, strokes: null, moved: null, frames: [] });
  const pathsOf = (el) => [...el.querySelectorAll('svg')][0]?.querySelectorAll('path') ?? [];
  const tick = (t) => {
    if (log.appear !== null && log.gone === null) log.frames.push(t);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new MutationObserver(() => {
    const el = document.querySelector('[data-testid="brand-splash"]');
    if (el && log.appear === null && pathsOf(el).length) {
      log.appear = performance.now();
      const first = [...pathsOf(el)].map((p) => p.getAttribute('d')).join('|');
      log.strokes = pathsOf(el).length;
      setTimeout(() => {
        const now = document.querySelector('[data-testid="brand-splash"]');
        log.moved = now ? [...pathsOf(now)].map((p) => p.getAttribute('d')).join('|') !== first : null;
      }, 200);
    }
    if (!el && log.appear !== null && log.gone === null) log.gone = performance.now();
  }).observe(document, { childList: true, subtree: true });
};

const variantOf = (s) => (s.strokes === 5 ? 'reveal' : s.moved ? 'short' : 'reduced');

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const rows = [];
  const fail = [];
  const newPage = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', locale: 'en-US', ...opts });
    await ctx.addInitScript(PROBE);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => fail.push('pageerror: ' + e.message));
    return { ctx, page };
  };
  const open = async (page, { frames, skipAt } = {}) => {
    await page.goto(base + '/');
    await page.waitForFunction(() => window.__splash.appear !== null, null, { timeout: 20_000 });
    const shots = [];
    if (frames) {
      const t0 = Date.now();
      for (const at of frames) {
        await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
        const file = path.join(OUT, `${frames.name}-${String(at).padStart(4, '0')}ms.png`);
        await page.screenshot({ path: file });
        shots.push(file);
      }
    }
    let skipped = null;
    if (skipAt !== undefined) {
      await page.waitForTimeout(skipAt);
      await page.locator('[data-testid="brand-splash"]').click({ force: true });
      skipped = await page.evaluate(() => performance.now());
    }
    await page.waitForFunction(() => window.__splash.gone !== null, null, { timeout: 20_000 });
    const s = await page.evaluate(() => window.__splash);
    const gaps = s.frames.slice(1).map((t, i) => t - s.frames[i]);
    return {
      variant: variantOf(s),
      onScreenMs: Math.round(s.gone - s.appear),
      afterTapMs: skipped === null ? null : Math.round(s.gone - skipped),
      fps: gaps.length ? Math.round(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)) : null,
      longFrames: gaps.filter((g) => g > 33).length,
      worstFrameMs: gaps.length ? Math.round(Math.max(...gaps)) : null,
      shots,
    };
  };
  const expect = (name, got, want) => {
    rows.push({ check: name, ...got, expected: want, pass: got.variant === want });
    if (got.variant !== want) fail.push(`${name}: expected ${want}, got ${got.variant}`);
  };

  // 1–2: first and second open (dark), with frames.
  {
    const { ctx, page } = await newPage();
    const revealFrames = Object.assign([0, 200, 450, 700, 1000, 1300, 1550], { name: 'reveal-dark' });
    expect('first open', await open(page, { frames: revealFrames }), 'reveal');
    const shortFrames = Object.assign([0, 120, 260, 420], { name: 'short-dark' });
    expect('second open', await open(page, { frames: shortFrames }), 'short');
    await ctx.close();
  }
  // Light scheme, first open.
  {
    const { ctx, page } = await newPage({ colorScheme: 'light' });
    expect('first open, light', await open(page, { frames: Object.assign([450, 1300], { name: 'reveal-light' }) }), 'reveal');
    await ctx.close();
  }
  // 3: a tap skips the reveal; the next open is short (the reveal counts as seen).
  {
    const { ctx, page } = await newPage();
    const r = await open(page, { skipAt: 300 });
    expect('tap at 300 ms skips the reveal', r, 'reveal');
    if (!(r.onScreenMs < 1000)) fail.push(`tap did not shorten the reveal: ${r.onScreenMs} ms on screen`);
    expect('open after a skipped reveal', await open(page), 'short');
    await ctx.close();
  }
  // 4: reduce motion (system setting).
  {
    const { ctx, page } = await newPage({ reducedMotion: 'reduce' });
    expect('reduce motion, first open', await open(page, { frames: Object.assign([0, 300], { name: 'reduced-dark' }) }), 'reduced');
    await ctx.close();
  }
  // 5: English browser, Arabic picked on the first screen, then opened again.
  {
    const { ctx, page } = await newPage({ locale: 'en-US' });
    expect('first open, English browser', await open(page), 'reveal');
    await page.locator('[data-testid="lang-ar"]').click({ timeout: 20_000 });
    await page.locator('[data-testid="onboarding-language-next"]').click();
    await page.locator('[data-testid="onboarding-intro-next"]').first().waitFor();
    const lang = await page.evaluate(() => document.documentElement.lang);
    const r = await open(page);
    expect('opened again after picking Arabic', r, 'short');
    rows[rows.length - 1].lang = lang;
    await ctx.close();
  }

  await browser.close();
  server.close();
  fs.writeFileSync(path.join(OUT, 'splash-check.json'), JSON.stringify({ rows, fail }, null, 2));
  for (const r of rows)
    console.log(
      `${r.pass ? 'PASS' : 'FAIL'}  ${r.check}: ${r.variant} (expected ${r.expected}), ${r.onScreenMs} ms on screen` +
        (r.afterTapMs !== null ? `, gone ${r.afterTapMs} ms after the tap` : '') +
        (r.fps ? `, ${r.fps} fps, ${r.longFrames} frames over 33 ms, worst ${r.worstFrameMs} ms` : ''),
    );
  if (fail.length) {
    console.error(fail.join('\n'));
    process.exit(1);
  }
})();
