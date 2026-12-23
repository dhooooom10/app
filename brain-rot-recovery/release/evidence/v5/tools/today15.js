// The real Today screen on many days (the headline is picked by date), at several text sizes and widths:
// words broken across lines and truncated text anywhere on the visible screen. Uses big14.js's scaleText and measure.
process.env.WEB_ROOT = '/tmp/claude-0/s/344122413877/scratchpad/v4/dw';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve } = require('/home/user/app/brain-rot-recovery/e2e/serve');
const OUT = '/tmp/claude-0/s/344122413877/scratchpad/v5check/today';
fs.mkdirSync(OUT, { recursive: true });
const RUNS = JSON.parse(process.argv[2] || '[]');
const DAYS = Number(process.argv[3] || 12);
const src = fs.readFileSync(path.join(__dirname, 'big14.js'), 'utf8');
const scaleText = new Function('FS', src.slice(src.indexOf('function scaleText(FS) {') + 'function scaleText(FS) {'.length, src.indexOf('function measure()')).replace(/}\s*$/, ''));
const measureSrc = src.slice(src.indexOf('function measure() {') + 'function measure() {'.length, src.indexOf('(async () =>')).replace(/}\s*$/, '');
const measure = new Function(measureSrc);
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  for (const run of RUNS) {
    const { lang, width = 360, height = 800, fs: FS, inapp = 1, tag } = run;
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'light' });
    await ctx.clock.install({ time: new Date('2027-01-01T15:00:00') });
    await ctx.addInitScript((v) => { globalThis.__FS = v; }, FS);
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
    await tid('screen-today').waitFor();
    if (inapp !== 1) {
      await page.goto(`${base}/settings`);
      await tid('settings-text').waitFor({ timeout: 15000 });
      const opts = page.locator('[data-testid="settings-text"] [role="tab"], [data-testid="settings-text"] [role="button"], [data-testid="settings-text"] [role="radio"]');
      await opts.nth(inapp === 1.3 ? (await opts.count()) - 1 : 1).click();
    }
    const seen = new Map();
    for (let d = 0; d < DAYS; d++) {
      await ctx.clock.setFixedTime(new Date(Date.UTC(2027, 0, 1 + d, 15)));
      await page.goto(base + '/');
      await tid('today-headline').waitFor({ timeout: 15000 });
      await page.evaluate(scaleText, FS);
      await page.waitForTimeout(150);
      const headline = (await tid('today-headline').innerText()).replace(/\s+/g, ' ');
      if (seen.has(headline)) continue;
      const m = await page.evaluate(measure);
      seen.set(headline, m);
      if (m.broken.length || m.trunc.length) await page.screenshot({ path: path.join(OUT, `${tag}-${lang}-${width}-d${d}.png`) });
    }
    const bad = [...seen].filter(([, m]) => m.broken.length || m.trunc.length);
    console.log(`${tag} ${lang} ${width} fs=${FS} inapp=${inapp}: ${seen.size} headlines, ${bad.length} with issues`);
    bad.forEach(([h, m]) => console.log(`    "${h}": broken ${JSON.stringify(m.broken)} trunc ${JSON.stringify(m.trunc)}`));
    await ctx.close();
  }
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
