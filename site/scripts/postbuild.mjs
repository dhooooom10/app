// يكتب رؤوس الأمان (ومنها CSP مع بصمات السكربتات المضمّنة) لكل الصفحات الثابتة.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const out = existsSync('dist/client') ? 'dist/client' : 'dist';
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const hashes = new Set();
const styleHashes = new Set();
for (const f of walk(out).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="application\/ld\+json"/.test(m[1])) continue;
    hashes.add(`'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
  }
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    styleHashes.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  }
}
const turnstile = !!process.env.PUBLIC_TURNSTILE_SITE_KEY;
const csp = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].join(' ')}${turnstile ? ' https://challenges.cloudflare.com' : ''}`,
  `style-src 'self' ${[...styleHashes].join(' ')}`,
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  `frame-src ${turnstile ? 'https://challenges.cloudflare.com' : "'none'"}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');
const common = [
  `  Content-Security-Policy: ${csp}`,
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
  '  X-Frame-Options: DENY',
].join('\n');
const headers = `/*\n${common}\n\n/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n`;
writeFileSync(join(out, '_headers'), headers);
console.log(`✓ _headers (${hashes.size} inline script hashes, ${styleHashes.size} style hashes) → ${out}/_headers`);
