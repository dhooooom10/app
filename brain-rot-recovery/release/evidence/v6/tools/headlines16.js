// Round 15 reviewer check: every Today headline drawn BY THE APP (real Headline component, real column, real fitting
// and join), at many text sizes and widths. The build copy in ux15/dw is v4/dw (current build 6a4251a with
// Dimensions.fontScale = __FS) with one test hook: headlineFor returns globalThis.__HL when it is set.
// For each render: words broken across lines, the drawn font size, whether the last pair was joined, the column width,
// and the widest unbreakable piece measured with the real font as a fraction of the column.
process.env.WEB_ROOT = '/tmp/claude-0/s/344122413877/scratchpad/v6/dwhl';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { serve } = require('/home/user/app/brain-rot-recovery/e2e/serve');
const OUT = '/tmp/claude-0/s/344122413877/scratchpad/v6/headlines';
fs.mkdirSync(OUT, { recursive: true });
const src = fs.readFileSync('/tmp/claude-0/s/344122413877/scratchpad/ux15/big14.js', 'utf8');
const scaleText = new Function('FS', src.slice(src.indexOf('function scaleText(FS) {') + 'function scaleText(FS) {'.length, src.indexOf('function measure()')).replace(/}\s*$/, ''));
const H = {
  en: ['One small step today.', 'Start with one game.', 'A few quiet minutes, just for you.', 'Your pace. Your minutes.', 'Begin wherever feels easy.', 'Nicely done. Keep your pace.', 'You have started. That counts.', 'One more when you are ready.', 'Steady is better than fast.', 'Today’s training is done.', 'Done for today. Enjoy a break.', 'That’s today. See you tomorrow.'],
  ar: ['خطوة صغيرة اليوم.', 'ابدأ بلعبة واحدة.', 'دقائق هادئة لك وحدك.', 'بإيقاعك أنت، وفي وقتك.', 'ابدأ من حيث تشعر بالراحة.', 'أحسنت. حافظ على إيقاعك.', 'بدأت، وهذا يُحسب لك.', 'تمرين آخر حين تكون جاهزاً.', 'الثبات أهم من السرعة.', 'أنجزت تدريب اليوم.', 'انتهيت لليوم. استمتع باستراحة.', 'هذا كل شيء لليوم. نلقاك غداً.'],
};
// [lang, width, fs, inapp]
const RUNS = JSON.parse(process.argv[2] || '[]');
const LOG = process.argv[3] || path.join(OUT, 'log.jsonl');

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const done = new Set();
  if (fs.existsSync(LOG)) for (const l of fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean)) { const r = JSON.parse(l); done.add(`${r.lang}|${r.width}|${r.fs}|${r.inapp}|${r.text}`); }
  for (const [lang, width, FS, inapp] of RUNS) {
   for (let attempt = 0; attempt < 3; attempt++) {
   try {
    if (H[lang].every((t) => done.has(`${lang}|${width}|${FS}|${inapp}|${t}`))) break;
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: 'light' });
    await ctx.addInitScript((v) => {
      globalThis.__FS = v;
      const h = sessionStorage.getItem('__HL');
      if (h) globalThis.__HL = h;
    }, FS);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
    const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
    await page.goto(base + '/');
    await tid(`lang-${lang}`).click({ timeout: 30000 });
    await tid('onboarding-language-next').click();
    for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
    await tid('onboarding-goal-skip').click();
    await tid('age-adult').click();
    await tid('onboarding-age-next').click();
    await tid('onboarding-skip').click();
    await tid('screen-today').waitFor();
    if (inapp !== 1) {
      await page.goto(`${base}/settings`);
      await tid('settings-text').waitFor({ timeout: 30000 });
      const opts = page.locator('[data-testid="settings-text"] [role="tab"], [data-testid="settings-text"] [role="button"], [data-testid="settings-text"] [role="radio"]');
      await opts.nth(inapp === 1.3 ? (await opts.count()) - 1 : 1).click();
      await page.waitForTimeout(400);
    }
    let bad = 0;
    for (const text of H[lang]) {
      if (done.has(`${lang}|${width}|${FS}|${inapp}|${text}`)) continue;
      await page.evaluate((t) => sessionStorage.setItem('__HL', t), text);
      await page.goto(base + '/');
      await tid('today-headline').waitFor({ timeout: 30000 });
      await page.waitForTimeout(350);
      await page.evaluate(scaleText, FS);
      await page.waitForTimeout(120);
      const m = await page.evaluate(() => {
        const h = document.querySelector('[data-testid="today-headline"]');
        const cs = getComputedStyle(h);
        const shown = h.textContent;
        const broken = [];
        const n = [...h.childNodes].find((x) => x.nodeType === 3);
        const re = /[^\s\u00A0]+/g;
        let mm;
        while ((mm = re.exec(shown))) {
          const rg = document.createRange();
          rg.setStart(n, mm.index);
          rg.setEnd(n, mm.index + mm[0].length);
          const tops = new Set([...rg.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top)));
          if (tops.size > 1) broken.push(mm[0]);
        }
        const col = h.getBoundingClientRect().width;
        // widest unbreakable piece (split at plain spaces only), with the real font, no wrapping
        let widest = 0, widestPiece = '';
        for (const p of shown.split(/[ \t\n]+/).filter(Boolean)) {
          const s = document.createElement('span');
          s.style.cssText = `font-family:${cs.fontFamily};font-size:${cs.fontSize};font-weight:${cs.fontWeight};white-space:nowrap;position:absolute;visibility:hidden`;
          s.textContent = p;
          document.body.appendChild(s);
          const w = s.getBoundingClientRect().width;
          s.remove();
          if (w > widest) { widest = w; widestPiece = p; }
        }
        const lines = new Set();
        const rg = document.createRange();
        rg.selectNodeContents(h);
        for (const q of rg.getClientRects()) if (q.width > 0.5) lines.add(Math.round(q.top));
        return { shown: shown.replace(/\u00A0/g, '_'), font: parseFloat(cs.fontSize), col: Math.round(col * 10) / 10, widest: Math.round(widest * 10) / 10, widestPiece, ratio: Math.round((widest / col) * 1000) / 1000, lines: lines.size, broken };
      });
      const rec = { lang, width, fs: FS, inapp, zoom: Math.round(Math.min(FS, 2) * inapp * 1000) / 1000, text, ...m };
      fs.appendFileSync(LOG, JSON.stringify(rec) + '\n');
      done.add(`${lang}|${width}|${FS}|${inapp}|${text}`);
      if (m.broken.length || process.env.SHOTALL) {
        bad++;
        await page.screenshot({ path: path.join(OUT, `${lang}-${width}-fs${FS}-in${inapp}-${H[lang].indexOf(text)}.png`), clip: { x: 0, y: 0, width, height: 640 } });
      }
    }
    console.log(`${lang} ${width} fs=${FS} inapp=${inapp}: ${bad} of ${H[lang].length} broken`);
    await ctx.close();
    break;
   } catch (e) { console.log('RETRY', lang, width, FS, inapp, String(e).slice(0, 120)); }
   }
  }
  await browser.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
