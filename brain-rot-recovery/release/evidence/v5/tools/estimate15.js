// Checks the width estimate behind ui/fit.ts against real browser layout with the app font: every title word or
// joined pair is drawn at the largest size the estimate allows for its column; none may wrap or overflow.
const fs = require('fs');
const { chromium } = require('playwright');
const { pieces, chars, tables } = JSON.parse(fs.readFileSync(__dirname + '/pieces.json', 'utf8'));
const FONTS = '/home/user/app/brain-rot-recovery/assets/fonts/';
const idx = new Map([...chars].map((c, i) => [c, i]));
const em = (s, w) => [...s].reduce((a, c) => a + (c >= '\u064B' && c <= '\u0652' ? 0 : idx.has(c) ? tables[w][idx.get(c)] : Math.max(...tables[w])), 0);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const face = (n, f) => `@font-face{font-family:'${n}';src:url('file://${FONTS}${f}')}`;
  fs.writeFileSync(__dirname + '/estimate.html', `<html><head><style>${face('Plex-Bold', 'IBMPlexSansArabic_700Bold.ttf')}${face('Plex-SemiBold', 'IBMPlexSansArabic_600SemiBold.ttf')}
    body{margin:0} div{overflow-wrap:break-word;white-space:normal;line-height:1.4}</style></head><body></body></html>`);
  await page.goto('file://' + __dirname + '/estimate.html');
  await page.evaluate(() => document.fonts.ready);
  const jobs = [];
  for (const p of pieces) for (const [w, fam] of [['bold', 'Plex-Bold'], ['semibold', 'Plex-SemiBold']]) for (const col of [120, 196, 312]) {
    jobs.push({ p, fam, col, size: Math.floor(col / (em(p, w) * 1.05)), rtl: /[\u0600-\u06FF]/.test(p) });
  }
  const res = await page.evaluate(async (jobs) => {
    await Promise.all([...document.fonts].map((f) => f.load()));
    const bad = [];
    let worst = 0;
    for (const j of jobs) {
      const d = document.createElement('div');
      d.style.cssText = `width:${j.col}px;font-family:'${j.fam}';font-size:${j.size}px;direction:${j.rtl ? 'rtl' : 'ltr'}`;
      d.textContent = j.p;
      document.body.appendChild(d);
      const rg = document.createRange();
      rg.selectNodeContents(d);
      const tops = new Set([...rg.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top)));
      const s = document.createElement('span');
      s.style.cssText = `font-family:'${j.fam}';font-size:${j.size}px;white-space:nowrap`;
      s.textContent = j.p;
      document.body.appendChild(s);
      const real = s.getBoundingClientRect().width;
      worst = Math.max(worst, real / j.col);
      if (tops.size > 1 || real > j.col) bad.push(`${j.p} ${j.fam} ${j.size}px in ${j.col}px: real ${real.toFixed(1)}`);
      d.remove();
      s.remove();
    }
    return { bad, worst, n: jobs.length, loaded: [...document.fonts].map((f) => f.family + ':' + f.status) };
  }, jobs);
  console.log(`fonts: ${res.loaded.join(', ')}`);
  console.log(`${res.n} checks, ${res.bad.length} wrap or overflow; widest real/column ${res.worst.toFixed(3)}`);
  res.bad.slice(0, 20).forEach((b) => console.log('   ', b));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
