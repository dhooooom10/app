// Reviewer's own large-text run (round 14). Based on v4/bigtext.js: same simulation (Dimensions.fontScale = __FS in the
// v4/dw copy of the build; text not drawn with allowFontScaling={false} scaled by min(FS,2)), plus:
// - a name set on the profile (greeting at large text), more routes, and
// - automated checks: words broken across lines, truncated text, text outside the viewport, ring figure inside its hole.
process.env.WEB_ROOT = '/tmp/claude-0/s/344122413877/scratchpad/dw-new2';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve, autoplay } = require('/home/user/app/brain-rot-recovery/e2e/serve');
const OUT = '/tmp/claude-0/s/344122413877/scratchpad/v6/big';
const RUNS = JSON.parse(process.argv[2] || '[]');

function scaleText(FS) {
  const cap = Math.min(FS, 2);
  const fixed = (el) => el.closest('[data-testid="today-ring-figure"],[data-testid="result-accuracy"],[data-testid="result-accuracy-label"],a[role="tab"]');
  const els = [...document.querySelectorAll('body *')].filter((el) => !el.dataset.fsDone && !fixed(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const before = els.map((el) => { const cs = getComputedStyle(el); return [parseFloat(cs.fontSize), parseFloat(cs.lineHeight)]; });
  els.forEach((el, i) => { const [f, l] = before[i]; el.style.fontSize = f * cap + 'px'; if (!isNaN(l)) el.style.lineHeight = l * cap + 'px'; el.dataset.fsDone = '1'; });
  return els.length;
}
function measure() {
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).opacity !== '0'; };
  const textEls = [...document.querySelectorAll('body *')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const trunc = [], outside = [], broken = [];
  for (const el of textEls) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 1 && (cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none')) trunc.push(el.innerText.trim().slice(0, 50));
    else if (el.scrollHeight > el.clientHeight + 2 && cs.webkitLineClamp !== 'none' && cs.webkitLineClamp) trunc.push('[clamp] ' + el.innerText.trim().slice(0, 50));
    if (r.right > vw + 1 || r.left < -1) outside.push(el.innerText.trim().slice(0, 40));
    for (const n of el.childNodes) {
      if (n.nodeType !== 3) continue;
      const s = n.textContent; const re = /[^\s\u00A0]+/g; let m;
      while ((m = re.exec(s))) {
        const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        const rects = [...rg.getClientRects()].filter((q) => q.width > 0.5);
        const tops = new Set(rects.map((q) => Math.round(q.top)));
        if (tops.size > 1) broken.push(m[0]);
      }
    }
  }
  // ring figures: is the text's glyph box inside the ring hole?
  const ring = [];
  for (const [rid, fids] of [['today-ring', ['today-ring-figure']], ['result-ring', ['result-accuracy', 'result-accuracy-label']]]) {
    const re = document.querySelector(`[data-testid="${rid}"]`);
    if (!re || !vis(re)) continue;
    const rr = re.getBoundingClientRect();
    const cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2;
    for (const fid of fids) {
      const fe = document.querySelector(`[data-testid="${fid}"]`);
      if (!fe) continue;
      const rg = document.createRange(); rg.selectNodeContents(fe);
      const q = rg.getBoundingClientRect();
      const fsz = parseFloat(getComputedStyle(fe).fontSize);
      // glyph box: the advance width, and 0.72 em tall (cap/figure height) centred on the line box
      const gy = q.top + q.height / 2, gh = 0.72 * fsz;
      const corners = [[q.left, gy - gh / 2], [q.right, gy - gh / 2], [q.left, gy + gh / 2], [q.right, gy + gh / 2]];
      const far = Math.max(...corners.map(([x, y]) => Math.hypot(x - cx, y - cy)));
      ring.push({ rid, fid, ringPx: Math.round(rr.width), font: fsz, textW: Math.round(q.width), farCorner: Math.round(far), outerR: Math.round(rr.width / 2) });
    }
  }
  return { overflowX: document.documentElement.scrollWidth > vw + 1, trunc: [...new Set(trunc)], outside: [...new Set(outside)], broken: [...new Set(broken)], ring };
}

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const log = [];
  for (const run of RUNS) {
    const { lang, theme = 'dark', width = 360, height = 640, fs: FS, inapp = 1, age = 'adult', tag, name, routes } = run;
    const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme });
    await ctx.addInitScript((v) => { globalThis.__FS = v; }, FS);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    const shot = async (nm) => {
      await page.waitForTimeout(500);
      await page.evaluate(scaleText, FS);
      await page.waitForTimeout(400);
      await page.evaluate(scaleText, FS);
      await page.waitForTimeout(250);
      const m = await page.evaluate(measure);
      const file = `${tag}-${lang}-${width}-${theme}-${nm}.png`;
      await page.screenshot({ path: path.join(OUT, file) });
      log.push({ file, ...m });
      console.log(file, 'ovX', m.overflowX, 'trunc', JSON.stringify(m.trunc), 'broken', JSON.stringify(m.broken), 'outside', JSON.stringify(m.outside), m.ring.length ? 'ring ' + JSON.stringify(m.ring) : '');
    };
    const scrollMain = async (y) => {
      await page.evaluate((y) => {
        const sc = [...document.querySelectorAll('div')].filter((d) => { const s = getComputedStyle(d); return (s.overflowY === 'auto' || s.overflowY === 'scroll') && d.scrollHeight > d.clientHeight + 20 && d.getBoundingClientRect().width > 0; });
        sc.sort((a, b) => b.clientHeight - a.clientHeight);
        if (sc[0]) sc[0].scrollTop = y;
      }, y);
    };
    await page.goto(base + '/');
    await tid(`lang-${lang}`).click({ timeout: 30000 });
    await tid('onboarding-language-next').click();
    await page.waitForTimeout(500);
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('onboarding-goal-skip').waitFor();
    if (run.onboarding) await shot('03a-goal');
    await tid('onboarding-goal-skip').click();
    await page.waitForTimeout(500);
    await tid(`age-${age}`).click();
    await tid('onboarding-age-next').click();
    await page.waitForTimeout(500);
    if (run.onboarding) await shot('04-start');
    await tid('onboarding-skip').click();
    await tid('screen-today').waitFor();
    if (inapp !== 1) {
      await page.goto(`${base}/settings`);
      await tid('settings-text').waitFor({ timeout: 30000 });
      const opts = page.locator('[data-testid="settings-text"] [role="tab"], [data-testid="settings-text"] [role="button"], [data-testid="settings-text"] [role="radio"]');
      await opts.nth(inapp === 1.3 ? (await opts.count()) - 1 : 1).click();
      await page.waitForTimeout(600);
    }
    if (name) {
      await page.goto(base + '/profile');
      await tid('profile-name').fill(name);
      await tid('profile-name').press('Enter');
      await page.waitForTimeout(600);
    }
    if (run.play) {
      await page.goto(`${base}/game/color-focus`);
      await tid('game-start').click({ timeout: 30000 });
      await page.waitForTimeout(4300);
      await shot('27-play-colour-focus');
      await autoplay(page);
      await page.waitForTimeout(2500);
      await shot('28-result');
      await scrollMain(400);
      await shot('28-result-scrolled');
    }
    for (const [route, nm, scroll] of routes) {
      if (route.startsWith('PLAY:')) {
        await page.goto(`${base}/game/${route.slice(5)}`);
        try { await tid('game-start').click({ timeout: 20000 }); } catch (e) { console.log('NOSTART', route); await shot(nm + '-nostart'); continue; }
        await page.waitForTimeout(4300);
        await shot(nm);
        continue;
      }
      await page.goto(base + route);
      await page.waitForFunction(() => document.body.innerText.trim().length > 40, null, { timeout: 30000 }).catch(() => console.log('WAITFAIL', route));
      await page.waitForTimeout(900);
      await shot(nm);
      if (scroll) { await scrollMain(scroll); await shot(nm + '-scrolled'); }
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, `log-${RUNS.map((r) => r.tag + r.lang + r.width + (r.theme || 'dark')).join('_').slice(0, 80)}.json`), JSON.stringify(log, null, 1));
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
