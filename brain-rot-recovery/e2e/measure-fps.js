/**
 * Frame-rate probe on the web build (headless Chromium, software rendering). It counts
 * requestAnimationFrame callbacks while an animation runs and reports average fps and long
 * frames (> 33 ms). This is a stand-in only: real 60 fps must be confirmed on devices
 * (Android Studio profiler / Xcode Instruments, or the Perf Monitor in a dev build).
 *
 *   NODE_PATH=/opt/node-tools/node_modules node e2e/measure-fps.js
 */
const { chromium } = require('playwright');
const { serve, autoplay } = require('./serve');

(async () => {
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const sample = (ms) =>
    page.evaluate(
      (ms) =>
        new Promise((resolve) => {
          const times = [];
          const t0 = performance.now();
          const tick = (t) => {
            times.push(t);
            if (t - t0 < ms) requestAnimationFrame(tick);
            else {
              const gaps = times.slice(1).map((x, i) => x - times[i]);
              const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
              resolve({ fps: Math.round(1000 / avg), frames: times.length, long: gaps.filter((g) => g > 33).length, worstMs: Math.round(Math.max(...gaps)) });
            }
          };
          requestAnimationFrame(tick);
        }),
      ms,
    );
  const rows = [];

  await page.goto(base + '/');
  await tid('lang-en').click({ timeout: 20_000 });
  await tid('onboarding-language-next').click();
  for (let i = 0; i < 3; i++) await tid('onboarding-intro-next').click();
  await tid('onboarding-goal-skip').click();
  await tid('age-adult').click();
  await tid('onboarding-age-next').click();
  await tid('onboarding-skip').click();
  await tid('screen-today').waitFor();
  rows.push(['Today, idle', await sample(2000)]);

  await page.goto(`${base}/warmup`);
  await tid('warmup-phase').waitFor();
  rows.push(['Breathing orb (in-breath)', await sample(3000)]);

  await page.goto(`${base}/game/moving-target`);
  await tid('game-start').click({ timeout: 10_000 });
  await tid('play-area').waitFor({ timeout: 8000 });
  await page.waitForTimeout(1500);
  rows.push(['Moving targets', await sample(3000)]);

  await page.goto(`${base}/game/memory-cards`);
  await tid('game-start').click({ timeout: 10_000 });
  await tid('play-area').waitFor({ timeout: 6000 });
  await page.waitForTimeout(3200);
  const flip = sample(1200);
  await tid('card-0').click();
  rows.push(['Memory card flip', await flip]);

  await page.goto(`${base}/game/number-compare`);
  await tid('game-start').click({ timeout: 10_000 });
  await tid('play-area').waitFor({ timeout: 6000 });
  await autoplay(page);
  rows.push(['Staged result reveal', await sample(1500)]);

  for (const [name, r] of rows) console.log(`${name.padEnd(28)} ${String(r.fps).padStart(3)} fps  frames ${r.frames}  long(>33ms) ${r.long}  worst ${r.worstMs} ms`);
  await browser.close();
  server.close();
})();
