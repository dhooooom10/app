// Warm-up (breathing stage) and Achievements at several text sizes: overlaps between header, body and footer; word breaks.
process.env.WEB_ROOT = '/tmp/claude-0/s/344122413877/scratchpad/dw-new2';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve } = require('/home/user/app/brain-rot-recovery/e2e/serve');
const OUT = '/tmp/claude-0/s/344122413877/scratchpad/v6/focus';
fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync('/tmp/claude-0/s/344122413877/scratchpad/ux15/big14.js', 'utf8');
const scaleText = new Function('FS', src.slice(src.indexOf('function scaleText(FS) {') + 'function scaleText(FS) {'.length, src.indexOf('function measure()')).replace(/}\s*$/, ''));
const measureSrc = src.slice(src.indexOf('function measure() {') + 'function measure() {'.length, src.indexOf('(async () =>')).replace(/}\s*$/, '');
const measure = new Function(measureSrc);
const RUNS = JSON.parse(process.argv[2]);
(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  for (const [lang, width, height, FS, inapp] of RUNS) {
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'dark' });
    await ctx.addInitScript((v) => { globalThis.__FS = v; }, FS);
    const page = await ctx.newPage();
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    await page.goto(base + '/');
    await tid(`lang-${lang}`).click({ timeout: 30000 });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('onboarding-goal-skip').click();
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await tid('onboarding-skip').click();
    await tid('screen-today').waitFor({ timeout: 30000 });
    if (inapp !== 1) {
      await page.goto(`${base}/settings`);
      await tid('settings-text').waitFor({ timeout: 30000 });
      const opts = page.locator('[data-testid="settings-text"] [role="tab"], [data-testid="settings-text"] [role="button"], [data-testid="settings-text"] [role="radio"]');
      await opts.nth(inapp === 1.3 ? (await opts.count()) - 1 : 1).click();
      await page.waitForTimeout(400);
    }
    for (const route of ['/focus-session']) {
      await page.goto(base + route);
      await tid('focus-start').click({ timeout: 30000 });
      await page.waitForTimeout(1500);
      await page.evaluate(scaleText, FS);
      await page.waitForTimeout(300);
      const m = await page.evaluate(measure);
      // overlapping text boxes (any two visible text elements whose rects intersect by more than 4 px both ways)
      const ov = await page.evaluate(() => {
        const vh = innerHeight;
        const els = [...document.querySelectorAll('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); });
        const boxes = els.map((el) => { const rg = document.createRange(); rg.selectNodeContents(el); return { t: el.textContent.trim().slice(0, 24), rs: [...rg.getClientRects()].filter((q) => q.width > 1) }; });
        const out = [];
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          for (const a of boxes[i].rs) for (const b of boxes[j].rs) {
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox > 4 && oy > 6) { out.push(`${boxes[i].t} / ${boxes[j].t}`); }
          }
        }
        return [...new Set(out)];
      });
      const nm = `${lang}-${width}x${height}-fs${FS}-in${inapp}-${route.slice(1)}.png`;
      await page.screenshot({ path: path.join(OUT, nm) });
      console.log(nm, 'broken', JSON.stringify(m.broken), 'overlap', JSON.stringify(ov));
    }
    await ctx.close();
  }
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
