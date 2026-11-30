import { defineMiddleware } from 'astro:middleware';

/** رؤوس أمان للمسارات الديناميكية (لوحة التعديل وواجهة التواصل). الصفحات الثابتة تأخذ رؤوسها من _headers. */
export const onRequest = defineMiddleware(async (ctx, next) => {
  const res = await next();
  if (ctx.isPrerendered) return res;
  const h = new Headers(res.headers);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('X-Frame-Options', 'DENY');
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (ctx.url.pathname.startsWith('/keystatic') || ctx.url.pathname.startsWith('/api/')) {
    h.set('X-Robots-Tag', 'noindex, nofollow');
    h.set('Cache-Control', 'no-store');
  }
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
});
