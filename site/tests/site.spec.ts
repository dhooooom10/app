import { test, expect, type Page } from '@playwright/test';

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'project', path: '/projects/sample-platform/' },
  { name: 'article', path: '/writing/sample-motion/' },
  { name: '404', path: '/this-page-does-not-exist/' },
];
const WIDTHS = [390, 768, 1440];
const MODES = [
  { name: 'light', colorScheme: 'light' as const, reducedMotion: 'no-preference' as const },
  { name: 'dark', colorScheme: 'dark' as const, reducedMotion: 'no-preference' as const },
  { name: 'reduced', colorScheme: 'light' as const, reducedMotion: 'reduce' as const },
];

async function settle(page: Page) {
  // مرّر الصفحة كاملة لتشغيل الظهور عند التمرير، ثم عُد للأعلى
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
}

for (const mode of MODES) {
  for (const width of WIDTHS) {
    test.describe(`${mode.name} @${width}`, () => {
      test.use({ viewport: { width, height: width < 500 ? 844 : 900 }, colorScheme: mode.colorScheme, reducedMotion: mode.reducedMotion });
      for (const p of PAGES) {
        test(`${p.name}: لقطة، لا تمرير أفقي، لا أخطاء`, async ({ page }) => {
          const errors: string[] = [];
          page.on('pageerror', (e) => errors.push(String(e)));
          page.on('console', (m) => {
            if (m.type() === 'error' && !(p.name === '404' && /404/.test(m.text()))) errors.push(m.text());
          });
          const res = await page.goto(p.path, { waitUntil: 'networkidle' });
          expect(res?.status()).toBe(p.name === '404' ? 404 : 200);
          await settle(page);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(overflow, 'تمرير أفقي').toBeLessThanOrEqual(0);
          // لا عنصر مقصوص أفقياً خارج الصفحة
          const offenders = await page.evaluate(() =>
            [...document.querySelectorAll('main *')]
              .filter((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed' && !el.closest('pre, .prose table');
              })
              .slice(0, 5)
              .map((el) => `${el.tagName}.${el.className}`),
          );
          expect(offenders, 'عناصر خارج حدود الصفحة').toEqual([]);
          await page.screenshot({ path: `test-results/screens/${p.name}-${width}-${mode.name}.png`, fullPage: true });
          expect(errors, 'أخطاء الكونسول').toEqual([]);
        });
      }
    });
  }
}

test('كل الروابط الداخلية تعمل', async ({ page, request }) => {
  const seen = new Set<string>();
  const queue = ['/', '/writing/'];
  const bad: string[] = [];
  while (queue.length) {
    const path = queue.shift()!;
    if (seen.has(path)) continue;
    seen.add(path);
    const res = await request.get(path);
    if (res.status() !== 200) { bad.push(`${path} → ${res.status()}`); continue; }
    if (!(res.headers()['content-type'] ?? '').includes('text/html')) continue;
    await page.goto(path);
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).href));
    for (const h of hrefs) {
      const u = new URL(h);
      if (u.origin !== 'http://localhost:8787') continue;
      if (u.hash && u.pathname === new URL(page.url()).pathname) {
        const id = decodeURIComponent(u.hash.slice(1));
        if (id && id !== 'main' && !(await page.$(`[id="${id}"]`))) bad.push(`${path} → #${id} مفقود`);
        continue;
      }
      if (!seen.has(u.pathname)) queue.push(u.pathname);
    }
  }
  for (const asset of ['/sitemap-index.xml', '/robots.txt', '/favicon.svg']) {
    const r = await request.get(asset);
    if (r.status() !== 200) bad.push(`${asset} → ${r.status()}`);
  }
  expect(bad).toEqual([]);
  expect(seen.size).toBeGreaterThan(8);
});

test('SEO: عنوان ووصف وصورة مشاركة لكل صفحة، وبيانات Person', async ({ page }) => {
  for (const p of ['/', '/projects/sample-platform/', '/writing/sample-motion/', '/writing/']) {
    await page.goto(p);
    expect(await page.title()).not.toBe('');
    expect(await page.getAttribute('meta[name="description"]', 'content')).toBeTruthy();
    expect(await page.getAttribute('meta[property="og:image"]', 'content')).toMatch(/^https?:\/\/.+\.(jpg|png|webp)/);
    expect(await page.getAttribute('link[rel="canonical"]', 'href')).toBeTruthy();
    expect(await page.getAttribute('html', 'lang')).toBe('ar');
    expect(await page.getAttribute('html', 'dir')).toBe('rtl');
  }
  await page.goto('/');
  const ld = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent!)));
  expect(ld.some((d) => d['@type'] === 'Person' && d.name && d.jobTitle)).toBe(true);
  const robots = await (await page.request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap:');
  expect(robots).toContain('Disallow: /keystatic');
});

test('رؤوس الأمان موجودة', async ({ request }) => {
  const r = await request.get('/');
  const h = r.headers();
  expect(h['content-security-policy']).toContain("default-src 'self'");
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBeTruthy();
  expect(h['strict-transport-security']).toBeTruthy();
});

test.describe('لوحة المفاتيح وإمكانية الوصول', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('أول Tab يُظهر «تخطَّ إلى المحتوى» ويعمل', async ({ page }) => {
    await page.goto('/');
    const skip = page.locator('.skip-link');
    expect((await skip.boundingBox())!.y).toBeLessThan(0);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await page.waitForTimeout(400);
    expect((await skip.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });
  test('التركيز ظاهر على الروابط والأزرار', async ({ page }) => {
    await page.goto('/');
    for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
    const outline = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement!);
      return `${s.outlineStyle} ${s.outlineWidth}`;
    });
    expect(outline).toMatch(/solid [1-9]/);
  });
  test('المهارات: التركيز بلوحة المفاتيح يضيء المجال', async ({ page }) => {
    await page.goto('/#skills');
    await page.locator('[data-domain="1"]').focus();
    await expect(page.locator('[data-skills]')).toHaveClass(/has-active/);
    expect(await page.locator('[data-in="1"].is-lit').count()).toBeGreaterThan(0);
  });
});

test.describe('الجوال', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('القائمة تنفتح وتُغلق بالنقر خارجها وبالسحب', async ({ page }) => {
    await page.goto('/');
    const btn = page.locator('[data-menu-open]');
    const sheet = page.locator('[data-sheet]');
    await btn.click();
    await expect(sheet).toHaveClass(/is-open/);
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await page.mouse.click(195, 80); // خارج اللوح
    await expect(sheet).toBeHidden();
    await btn.click();
    await expect(sheet).toHaveClass(/is-open/);
    await page.waitForTimeout(500);
    const box = (await page.locator('.sheet-handle').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 10);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + box.width / 2, box.y + 10 + i * 25);
    await page.mouse.up();
    await expect(sheet).toBeHidden();
  });
});

test.describe('الحركة والتنقل', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('زر الرجوع يعيد الزائر لنفس موضعه', async ({ page }) => {
    await page.goto('/');
    // تمرير كمستخدم حقيقي (عجلة الفأرة عبر Lenis)، ثم نقر بالإحداثيات دون أي تمرير آلي
    for (let i = 0; i < 9; i++) { await page.mouse.wheel(0, 450); await page.waitForTimeout(80); }
    await page.waitForTimeout(1500);
    const before = await page.evaluate(() => scrollY);
    const target = await page.evaluate(() => {
      const el = [...document.querySelectorAll<HTMLElement>('.work-link, .post')].find((a) => { const r = a.getBoundingClientRect(); return r.top > 80 && r.top < innerHeight - 120; });
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + Math.min(r.width / 2, 80), y: r.top + 40, href: (el as HTMLAnchorElement).href };
    });
    expect(target, 'رابط ظاهر في منتصف الشاشة').not.toBeNull();
    await page.mouse.click(target!.x, target!.y);
    await page.waitForURL(target!.href);
    await page.waitForTimeout(600);
    await page.goBack();
    await page.waitForURL((u) => u.pathname === '/');
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => scrollY);
    expect(Math.abs(after - before)).toBeLessThan(80);
  });
  test('عناصر الانتقال المشترك تحمل نفس الاسم في الصفحتين', async ({ page }) => {
    await page.goto('/');
    const name = await page.locator('.work-link').first().locator('img').evaluate((el) => getComputedStyle(el).viewTransitionName);
    await page.goto('/projects/sample-platform/');
    const name2 = await page.locator('.cover img').evaluate((el) => getComputedStyle(el).viewTransitionName);
    expect(name).toBeTruthy();
    expect(name).toBe(name2);
  });
  test('الافتتاحية مرة واحدة في الجلسة', async ({ page }) => {
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro'))).toBe(true);
    await page.waitForTimeout(2200);
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro'))).toBe(false);
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro'))).toBe(false);
  });
  test('العدّاد يصل للقيمة النهائية', async ({ page }) => {
    await page.goto('/');
    await page.locator('#stats').scrollIntoViewIfNeeded();
    await page.waitForTimeout(2200);
    const first = page.locator('[data-count]').first();
    await expect(first).toHaveText(String(await first.getAttribute('data-count')));
  });
  test('المقال: شريط التقدم والفهرس يتتبعان القارئ', async ({ page }) => {
    await page.goto('/writing/sample-motion/');
    await page.mouse.wheel(0, 1800);
    await page.waitForTimeout(1200);
    const t = await page.locator('[data-progress]').evaluate((el) => getComputedStyle(el).transform);
    expect(t).not.toBe('none');
    expect(await page.locator('[data-toc-link].is-active').count()).toBe(1);
  });
});

test.describe('تقليل الحركة', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  test('كل شيء ظاهر فوراً، والمسار مكتمل، ولا Lenis', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.documentElement.classList.contains('lenis'))).toBe(false);
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro'))).toBe(false);
    const hidden = await page.$$eval('[data-reveal]', (els) => els.filter((e) => getComputedStyle(e).opacity !== '1').length);
    expect(hidden).toBe(0);
    const off = await page.locator('[data-xp-path]').evaluate((el) => getComputedStyle(el).strokeDashoffset);
    expect(parseFloat(off)).toBe(0);
    await expect(page.locator('[data-count]').first()).toHaveText(/[1-9]/);
  });
});

test.describe('بلا JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  test('الصفحة مكتملة وظاهرة', async ({ page }) => {
    await page.goto('/');
    const hidden = await page.$$eval('main *', (els) => els.filter((e) => e.checkVisibility() && getComputedStyle(e).opacity === '0' && !e.closest('.copy')).map((e) => e.tagName));
    expect(hidden).toEqual([]);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('#projects h3').first()).toBeVisible();
    await page.screenshot({ path: 'test-results/screens/home-1440-nojs.png', fullPage: true });
  });
});
