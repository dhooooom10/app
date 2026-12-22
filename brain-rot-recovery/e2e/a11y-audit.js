/**
 * Automated accessibility audit of the main screens on the web build, after onboarding:
 * text contrast (WCAG AA, against the nearest opaque background), touch targets (< 24 px fails
 * WCAG 2.2 AA, < 44 px is below the recommendation), unnamed controls, images without alt,
 * horizontal overflow, html lang/dir, and the same screens at 130% text size.
 *
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/a11y-audit.js <out.json>
 */
const fs = require('fs');
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

const OUT = process.argv[2] || 'a11y-report.json';
const ROUTES = [
  '/',
  '/games',
  '/progress',
  '/wellness',
  '/profile',
  '/settings',
  '/achievements',
  '/about',
  '/privacy',
  '/account',
  '/training',
  '/warmup',
  '/focus-session',
  '/game/memory-cards',
  '/game/pattern-recognition',
  '/game/sustained-attention',
];
/** One free game per category, audited mid-play (after the countdown), at 100% text. */
const PLAY = ['color-focus', 'memory-cards', 'pattern-recognition', 'reaction', 'sustained-attention'];

function inspect() {
  const vw = document.documentElement.clientWidth;
  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = parse(getComputedStyle(e).backgroundColor);
      if (c && c.a > 0.5) return c;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const opacityOf = (el) => {
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return o;
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && opacityOf(el) > 0.05;
  };
  const label = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || '').trim().slice(0, 50);
  const lowContrast = [];
  const textEls = [...document.querySelectorAll('body *')].filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1));
  for (const el of textEls) {
    // Disabled controls are exempt from contrast rules (WCAG 1.4.3).
    if (el.closest('[aria-disabled="true"]')) continue;
    const s = getComputedStyle(el);
    const fg = parse(s.color);
    if (!fg) continue;
    const bg = bgOf(el);
    const L1 = lum(fg);
    const L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(s.fontSize);
    const large = size >= 24 || (+s.fontWeight >= 700 && size >= 18.66);
    if (ratio < (large ? 3 : 4.5)) lowContrast.push({ text: el.innerText.trim().slice(0, 40), ratio: +ratio.toFixed(2), size });
  }
  const interactive = [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button],[role=switch],[role=tab],[role=radio],[tabindex]:not([tabindex="-1"])')].filter(visible);
  const box = (el) => el.getBoundingClientRect();
  const under24 = interactive.filter((el) => box(el).width < 24 || box(el).height < 24).map((el) => ({ label: label(el), w: Math.round(box(el).width), h: Math.round(box(el).height) }));
  const under44 = interactive.filter((el) => box(el).width < 44 || box(el).height < 44).map((el) => ({ label: label(el), w: Math.round(box(el).width), h: Math.round(box(el).height) }));
  const unnamed = interactive.filter((el) => !label(el)).length;
  const imgsNoAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
  const overflowX = document.documentElement.scrollWidth > vw + 1;
  const dirEl = document.querySelector('[dir]');
  // Median font size of visible text: shows the 130% pass really changed the text size.
  const sizes = textEls.map((el) => parseFloat(getComputedStyle(el).fontSize)).sort((a, b) => a - b);
  const medianFont = sizes.length ? sizes[Math.floor(sizes.length / 2)] : null;
  return { htmlLang: document.documentElement.lang, dir: dirEl ? dirEl.getAttribute('dir') : null, interactive: interactive.length, lowContrast, under24, under44: under44.length, under44List: under44.slice(0, 6), unnamed, imgsNoAlt, overflowX, medianFont };
}

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const report = [];
  for (const [lang, theme] of [
    ['ar', 'dark'],
    ['en', 'light'],
    ['ar', 'light'],
    ['en', 'dark'],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: theme });
    const page = await ctx.newPage();
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    await page.goto(base + '/');
    await tid(`lang-${lang}`).click({ timeout: 20_000 });
    await page.waitForTimeout(500);
    report.push({ lang, theme, scale: 1, route: '/onboarding', ...(await page.evaluate(inspect)) });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    // Wait for the goal step itself, not the last intro slide on its way out.
    await tid('onboarding-goal-skip').waitFor();
    await page.waitForTimeout(500);
    report.push({ lang, theme, scale: 1, route: '/onboarding/goal', ...(await page.evaluate(inspect)) });
    await tid('onboarding-goal-skip').click();
    await page.waitForTimeout(400);
    report.push({ lang, theme, scale: 1, route: '/onboarding/age', ...(await page.evaluate(inspect)) });
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await page.waitForTimeout(400);
    report.push({ lang, theme, scale: 1, route: '/onboarding/start', ...(await page.evaluate(inspect)) });
    await tid('onboarding-skip').click();
    await tid('screen-today').waitFor();
    // Some real data so result, progress and badges render.
    await page.goto(`${base}/game/number-compare`);
    await tid('game-start').click({ timeout: 10_000 });
    await autoplay(page);
    await page.waitForTimeout(1500);
    report.push({ lang, theme, scale: 1, route: '/game (result)', ...(await page.evaluate(inspect)) });
    for (const id of PLAY) {
      await page.goto(`${base}/game/${id}`);
      await tid('game-start').click({ timeout: 15_000 });
      await page.waitForTimeout(4200);
      report.push({ lang, theme, scale: 1, route: `/game/${id} (play)`, ...(await page.evaluate(inspect)) });
      console.error(`  ${lang}-${theme} play ${id}`);
    }
    for (const scale of [1, 1.3]) {
      if (scale !== 1) {
        // The in-app "Large" text size (130%).
        await page.goto(`${base}/settings`);
        await tid('settings-text').waitFor({ timeout: 15_000 });
        await page.locator('[data-testid="settings-text"] [role="tab"], [data-testid="settings-text"] [role="button"]').last().click();
        await page.waitForTimeout(600);
      }
      for (const route of ROUTES) {
        await page.goto(base + route);
        // A full load re-hydrates the store before the screen renders: wait for more than the tab bar.
        await page.waitForFunction(() => document.body.innerText.trim().length > 90, null, { timeout: 15_000 });
        await page.waitForTimeout(700);
        report.push({ lang, theme, scale, route, ...(await page.evaluate(inspect)) });
        console.error(`  ${lang}-${theme} ${scale} ${route}`);
      }
    }
    await ctx.close();
  }
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  let fails = 0;
  for (const r of report) {
    const bad = r.lowContrast.length + r.under24.length + r.unnamed + r.imgsNoAlt + (r.overflowX ? 1 : 0);
    fails += bad;
    console.log(
      `${r.lang}-${r.theme} ${String(r.scale).padEnd(3)} ${r.route.padEnd(34)} controls ${String(r.interactive).padStart(3)}  lowContrast ${r.lowContrast.length}  <24px ${r.under24.length}  <44px ${r.under44}  unnamed ${r.unnamed}  overflowX ${r.overflowX}  font ${r.medianFont}px  lang=${r.htmlLang} dir=${r.dir}`,
    );
  }
  console.log(fails ? `${fails} issue(s)` : 'no failing checks');
  await browser.close();
  server.close();
})();
