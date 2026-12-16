// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';
import sitemap from '@astrojs/sitemap';
import keystatic from '@keystatic/astro';
import { readFileSync } from 'node:fs';
import yaml from 'js-yaml';

/** رابط الموقع يُقرأ من الإعدادات العامة في لوحة التعديل. */
function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  try {
    const s = /** @type {any} */ (yaml.load(readFileSync(new URL('./src/content/settings/site.yaml', import.meta.url), 'utf8')));
    if (s?.url) return String(s.url).replace(/\/$/, '');
  } catch {}
  return 'https://example.com';
}

// أثناء التطوير نعمل على Node (ليتمكن Keystatic المحلي من الكتابة على الملفات)، والبناء للإنتاج على Cloudflare.
const isDev = process.argv.includes('dev');

export default defineConfig({
  site: siteUrl(),
  trailingSlash: 'ignore',
  adapter: isDev ? undefined : cloudflare({ imageService: 'compile', prerenderEnvironment: 'node' }),
  integrations: [
    react({ include: ['**/keystatic/**', '**/*.tsx'] }),
    markdoc(),
    keystatic(),
    sitemap({ filter: (page) => !page.includes('/keystatic') && !page.includes('/404') }),
  ],
  image: {
    responsiveStyles: false,
  },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
});
