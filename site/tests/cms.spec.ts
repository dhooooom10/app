import { test, expect } from '@playwright/test';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

/**
 * اختبار لوحة التعديل من البداية للنهاية (وضع التخزين المحلي):
 * 1) تعديل المسمى، 2) إضافة مشروع بصورة، 3) إخفاء قسم، ثم البناء والتحقق من الموقع الناتج.
 * 4) اختبار الحقول الفارغة: الموقع يُبنى ولا ينكسر.
 * يُعيد كل المحتوى لحالته الأصلية في النهاية (git).
 */

const SHOTS = 'docs/guide';
const NEW_TITLE = 'مهندس منتجات رقمية (اختبار)';
const NEW_PROJECT = 'مشروع الاختبار الآلي';
const NEW_SLUG = 'e2e-test-project';
const sh = (cmd: string) => execSync(cmd, { stdio: 'pipe', encoding: 'utf8', timeout: 600_000 });
const restore = () => sh('git checkout -- src/content src/assets && git clean -fdq src/content src/assets');

test.describe.configure({ mode: 'serial' });
test.beforeAll(() => {
  mkdirSync(SHOTS, { recursive: true });
  mkdirSync('test-results', { recursive: true });
  // صورة اختبار صغيرة (كأنها من الجوال)
  const sharp = createRequire(import.meta.url)('sharp');
  return sharp({ create: { width: 1200, height: 800, channels: 3, background: '#2a3fd1' } }).jpeg().toFile('test-results/upload.jpg');
});
test.afterAll(() => restore());

async function save(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^(Save|حفظ)$/ }).click();
  await page.waitForTimeout(1500);
}

test('1. تعديل المسمى المهني', async ({ page }) => {
  await page.goto('/keystatic/singleton/profile');
  const field = page.getByLabel('المسمى المهني');
  await expect(field).toBeVisible();
  await field.fill(NEW_TITLE);
  await page.screenshot({ path: `${SHOTS}/02-edit-title.png` });
  await save(page);
  await expect.poll(() => readFileSync('src/content/settings/profile.yaml', 'utf8')).toContain(NEW_TITLE);
});

test('2. إضافة مشروع بصورة', async ({ page }) => {
  await page.goto('/keystatic/collection/projects/create');
  await page.getByLabel('اسم المشروع').fill(NEW_PROJECT);
  const slug = page.getByLabel('الرابط المختصر');
  await slug.fill(NEW_SLUG);
  await page.getByLabel('وصف في سطر').fill('مشروع أُضيف من لوحة التعديل أثناء الاختبار الآلي.');
  // رفع صورة الغلاف
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose file' }).first().click();
  await (await chooser).setFiles('test-results/upload.jpg');
  await page.getByLabel('وصف صورة الغلاف').fill('مربع نيلي لاختبار الرفع');
  await page.getByRole('textbox', { name: 'ترتيب العرض' }).fill('0');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/03-new-project.png`, fullPage: true });
  await page.getByRole('button', { name: /يخلق|Create|إنشاء/ }).click();
  await expect.poll(() => existsSync(`src/content/projects/${NEW_SLUG}.mdoc`), { timeout: 15_000 }).toBe(true);
  const mdoc = readFileSync(`src/content/projects/${NEW_SLUG}.mdoc`, 'utf8');
  expect(mdoc).toContain(NEW_PROJECT);
  expect(mdoc).toMatch(/cover: .*assets\/images\/projects\//);
});

test('3. إخفاء قسم', async ({ page }) => {
  await page.goto('/keystatic/singleton/home');
  await page.locator('main, [role=main]').first().getByText('خارطة الطريق', { exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('ظاهر في الموقع').uncheck();
  await page.screenshot({ path: `${SHOTS}/04-hide-section.png` });
  await dialog.getByRole('button', { name: /Done|تم|منجز/ }).click();
  await save(page);
  await expect.poll(() => readFileSync('src/content/settings/home.yaml', 'utf8')).toMatch(/section: roadmap\s+visible: false/);
});

test('4. البناء يعكس التعديلات', async () => {
  sh('npx astro build');
  const home = readFileSync('dist/client/index.html', 'utf8');
  expect(home).toContain(NEW_TITLE);
  expect(home).toContain(NEW_PROJECT);
  expect(home).not.toContain('id="roadmap"');
  const proj = readFileSync(`dist/client/projects/${NEW_SLUG}/index.html`, 'utf8');
  expect(proj).toContain(NEW_PROJECT);
  expect(proj).toMatch(/<source[^>]+type="image\/avif"/); // تحويل تلقائي لصيغة حديثة
  expect(proj).toMatch(/<source[^>]+type="image\/webp"/);
  expect(proj).toMatch(/srcset="[^"]+ 640w/); // أحجام متعددة
  expect(proj).toContain('alt="مربع نيلي لاختبار الرفع"');
});

test('5. الحقول الفارغة لا تكسر الموقع', async () => {
  restore();
  writeFileSync('src/content/settings/profile.yaml', 'nameAr: اسم\ntitle: مسمى\nbio: نبذة\nphoto: null\nphotoAlt: x\nabout: ""\naboutFacts: []\n');
  writeFileSync('src/content/settings/stats.yaml', 'items: []\n');
  writeFileSync('src/content/settings/experience.yaml', 'items:\n  - role: دور\n    org: جهة\n    start: "2020"\n    achievements: []\n');
  writeFileSync('src/content/settings/skills.yaml', 'domains: []\n');
  writeFileSync('src/content/settings/contact.yaml', 'links: []\n');
  writeFileSync('src/content/settings/site.yaml', 'title: موقع\ndescription: وصف\nurl: https://example.com\n');
  sh('npx astro build');
  const home = readFileSync('dist/client/index.html', 'utf8');
  expect(home).toContain('اسم');
  expect(home).not.toContain('id="stats"');
  expect(home).not.toContain('id="about"');
  expect(home).not.toContain('id="skills"');
  expect(home).not.toContain('id="contact"');
  expect(home).toContain('id="experience"');
  restore();
  sh('npx astro build && node scripts/postbuild.mjs');
});
