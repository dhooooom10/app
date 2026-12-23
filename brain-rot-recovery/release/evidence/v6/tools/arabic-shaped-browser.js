// Draws every piece at the largest size the estimate allows in three columns and checks it neither wraps nor overflows.
const fs = require('fs');
const { chromium } = require('playwright');
const est = JSON.parse(fs.readFileSync(__dirname + '/est.json', 'utf8'));
const FONTS = '/home/user/app/brain-rot-recovery/assets/fonts/';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const face = (n, f) => `@font-face{font-family:'${n}';src:url('file://${FONTS}${f}')}`;
  fs.writeFileSync(__dirname + '/b.html', `<html><head><style>${face('bold', 'IBMPlexSansArabic_700Bold.ttf')}${face('semibold', 'IBMPlexSansArabic_600SemiBold.ttf')} body{margin:0} div{white-space:normal;overflow-wrap:break-word;line-height:1.4}</style></head><body></body></html>`);
  await page.goto('file://' + __dirname + '/b.html');
  const jobs = [];
  for (const e of est) for (const col of [120, 196, 312]) jobs.push({ ...e, col, size: Math.floor(col / (e.em * 1.05)), rtl: /[\u0600-\u06FF]/.test(e.p) });
  const res = await page.evaluate(async (jobs) => {
    await Promise.all([...document.fonts].map((f) => f.load()));
    const bad = []; const ratios = { ar: [], en: [] };
    for (const j of jobs) {
      const d = document.createElement('div');
      d.style.cssText = `width:${j.col}px;font-family:'${j.weight}';font-size:${j.size}px;direction:${j.rtl ? 'rtl' : 'ltr'}`;
      d.textContent = j.p; document.body.appendChild(d);
      const rg = document.createRange(); rg.selectNodeContents(d);
      const tops = new Set([...rg.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top)));
      const s = document.createElement('span'); s.style.cssText = `font-family:'${j.weight}';font-size:${j.size}px;white-space:nowrap`; s.textContent = j.p; document.body.appendChild(s);
      const real = s.getBoundingClientRect().width;
      ratios[j.rtl ? 'ar' : 'en'].push(real / (j.em * j.size));
      if (tops.size > 1 || real > j.col) bad.push(`${j.p} ${j.weight} ${j.size}px in ${j.col}: real ${real.toFixed(1)}`);
      d.remove(); s.remove();
    }
    const q = (a) => { a.sort((x, y) => x - y); return [a[0], a[Math.floor(a.length / 2)], a[a.length - 1]].map((v) => v.toFixed(3)).join(' / '); };
    return { n: jobs.length, bad, ar: q(ratios.ar), en: q(ratios.en) };
  }, jobs);
  console.log(`${res.n} renders, ${res.bad.length} wrap or overflow. real / estimate (min / median / max): Arabic ${res.ar}, Latin ${res.en}`);
  res.bad.slice(0, 15).forEach((b) => console.log('   ', b));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
