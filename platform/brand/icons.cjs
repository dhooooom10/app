// يولّد أيقونات التطبيق وصورة المشاركة من ملفات SVG. التشغيل: node brand/icons.cjs
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "logo"), out = path.join(__dirname, "../public/brand");
const sized = (f, w) => `<img style="display:block;width:${w}px" src="data:image/svg+xml;base64,${fs.readFileSync(path.join(dir, f)).toString("base64")}">`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (name, w, h, html, bg) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;${bg ? `background:${bg};` : ""}display:grid;place-items:center;overflow:hidden}</style>${html}`, { waitUntil: "load" });
    await p.screenshot({ path: path.join(out, name), omitBackground: !bg });
  };
  for (const n of [192, 512, 1024]) await shot(`icon-${n}.png`, n, n, sized("app-icon.svg", n));
  await shot("icon-180.png", 180, 180, sized("app-icon-full.svg", 180), "#067a57");
  await shot("icon-maskable-512.png", 512, 512, sized("app-icon-full.svg", 512), "#067a57");
  await shot("og.png", 1200, 630, sized("vertical-dark.svg", 360), "#0c2b22");
  // دليل الهوية المصوّر
  const font = (n, p, w) => `@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname, "../node_modules/@fontsource", p)).toString("base64")})}`;
  const cell = (f, w, bg, cap) => `<figure style="background:${bg}">${sized(f, w)}</figure>`, sw = (c, n, t) => `<div><i style="background:${c}"></i><b>${n}</b><span dir="ltr">${t ?? c.toUpperCase()}</span></div>`;
  await p.close(); const q = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  await q.setContent(`<html dir="rtl"><style>${font("P", "ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2", 400)}${font("P", "ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2", 600)}
    *{margin:0;box-sizing:border-box}body{font:18px/1.7 P,sans-serif;color:#13211c;padding:56px;display:grid;gap:44px}h2{font-size:22px;font-weight:600;margin-bottom:14px}.g{display:grid;gap:14px}figure{border-radius:20px;border:1px solid #e2e8e5;display:grid;place-items:center;min-height:210px;padding:24px}
    .c{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}.c i{display:block;height:84px;border-radius:14px;border:1px solid #e2e8e5;margin-bottom:8px}.c b{display:block;font-weight:600;font-size:16px}.c span{color:#4d5c56;font-size:15px}.s{display:flex;align-items:end;gap:28px}</style>
    <section class="g" style="grid-template-columns:1.4fr 1fr">${cell("horizontal-light.svg", 440, "#fff")}${cell("vertical-dark.svg", 150, "#0c2b22")}</section>
    <section><h2>العربي والإنجليزي</h2><div class="g" style="grid-template-columns:repeat(4,1fr)">${cell("horizontal-ar-light.svg", 180, "#fff")}${cell("horizontal-en-light.svg", 200, "#fff")}${cell("horizontal-ar-dark.svg", 180, "#0c2b22")}${cell("horizontal-en-dark.svg", 200, "#0c2b22")}</div></section>
    <section><h2>أيقونة التطبيق، من 128 إلى 16</h2><div class="s">${[128, 96, 64, 48, 32, 24, 16].map((n) => sized("app-icon.svg", n)).join("")}<span style="width:40px"></span>${sized("mark-light.svg", 96)}${sized("mark-mono-dark.svg", 96)}</div></section>
    <section><h2>الألوان</h2><div class="c">${sw("#067a57", "زمردي")}${sw("#2fc48d", "أخضر فاتح")}${sw("#0c2b22", "ليلي")}${sw("#13211c", "حبر")}${sw("#4d5c56", "نص ثانوي")}${sw("#f6f8f7", "خلفية")}</div></section>
    <section><h2>حالات الرسالة</h2><div class="c" style="grid-template-columns:repeat(4,1fr)">${sw("#a9cfc0", "مرسلة")}${sw("#2bb583", "تم التسليم")}${sw("#067a57", "مقروءة")}${sw("#c8451b", "فشلت")}</div></section>`, { waitUntil: "load" });
  await q.evaluate(() => document.fonts.ready); await q.screenshot({ path: path.join(__dirname, "../docs/brand-sheet.png"), fullPage: true });
  await b.close();
})();
