import { defineConfig } from '@playwright/test';

/** اختبار لوحة التعديل من البداية للنهاية: يعمل على خادم التطوير (وضع التخزين المحلي). */
export default defineConfig({
  testDir: 'tests',
  testMatch: ['**/cms.spec.ts'],
  timeout: 600_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4322', trace: 'off', viewport: { width: 1280, height: 900 } },
  webServer: {
    command: 'npx astro dev --port 4322 --ignore-lock',
    url: 'http://127.0.0.1:4322',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
