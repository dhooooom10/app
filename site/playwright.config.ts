import { defineConfig } from '@playwright/test';

/** يختبر النسخة المبنية للإنتاج على بيئة Cloudflare المحلية (workerd). شغّل npm run build أولاً. */
export default defineConfig({
  testDir: 'tests',
  testIgnore: ['**/cms.spec.ts'],
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'test-results/results.json' }]],
  use: { baseURL: 'http://localhost:8787', trace: 'off' },
  webServer: {
    command: 'npx wrangler dev -c dist/server/wrangler.json --port 8787',
    url: 'http://localhost:8787',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
