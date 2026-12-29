// Tiny static server for the exported web build (QA only).
const http = require('http');
const fs = require('fs');
const path = require('path');

// WEB_ROOT serves another export (e.g. a showcase build) without touching dist-web.
const ROOT = path.resolve(process.env.WEB_ROOT || path.join(__dirname, '..', 'dist-web'));
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.css': 'text/css', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

function serve() {
  if (!fs.existsSync(path.join(ROOT, 'index.html'))) throw new Error('Run `npx expo export --platform web --output-dir dist-web` first.');
  const server = http.createServer((req, res) => {
    let file = path.resolve(ROOT, '.' + decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
    // expo-sqlite on web needs cross-origin isolation (SharedArrayBuffer).
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, () => resolve({ server, base: `http://localhost:${server.address().port}` })));
}

/** Taps random controls in the play area until the game ends or `until()` is true. */
async function autoplay(page, { until, maxMs = 150_000 } = {}) {
  const tid = (id) => page.locator(`[data-testid="${id}"]`).first();
  const visible = async (id) => (await tid(id).count()) > 0 && (await tid(id).isVisible().catch(() => false));
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    if ((until && (await until())) || (await visible('game-result'))) return true;
    const els = page.locator('[data-testid="play-area"] [role="button"]:not([aria-disabled="true"]), [data-testid="play-area"] [tabindex="0"]');
    const n = await els.count();
    if (n > 0) await els.nth(Math.floor(Math.random() * n)).click({ timeout: 500, force: true }).catch(() => {});
    await page.waitForTimeout(220);
  }
  return false;
}

/**
 * Waits until the logo animation that opens the app has left the screen (up to 15 s). Call it after every
 * page.goto() before a screenshot or a check: it covers the app for 0.5–1.5 s.
 */
function splashGone(page) {
  return page.locator('[data-testid="brand-splash"]').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
}

module.exports = { serve, autoplay, splashGone };
