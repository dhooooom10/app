# الموقع الشخصي

موقع شخصي عربي (RTL)، بحركة انسيابية ولوحة تعديل بلا كود.

- **الإطار:** Astro 7 مع TypeScript. كل الصفحات ثابتة.
- **لوحة التعديل:** Keystatic، والمحتوى ملفات داخل المستودع. محلية أثناء التطوير، وعبر GitHub بعد النشر.
- **الاستضافة:** Cloudflare Workers (مجاني). السبب في [DEPLOY-ar.md](DEPLOY-ar.md).
- **الحركة:** GSAP مع ScrollTrigger، وLenis، وView Transitions بين الصفحات. كل المدد والمنحنيات في [`src/lib/motion.ts`](src/lib/motion.ts).

| الملف | المحتوى |
|---|---|
| [DESIGN.md](DESIGN.md) | الهوية البصرية |
| [GUIDE-ar.md](GUIDE-ar.md) | دليل لوحة التعديل المصور |
| [DEPLOY-ar.md](DEPLOY-ar.md) | النشر وربط GitHub والنطاق |
| [docs/lighthouse](docs/lighthouse/README.md) | نتائج Lighthouse |
| [docs/screens](docs/screens) | لقطات الاختبارات (4 صفحات × 3 مقاسات × فاتح/داكن/تقليل الحركة) |

## التشغيل محلياً

```bash
npm install
```

```bash
npm run dev
```

الموقع على `http://127.0.0.1:4321`، واللوحة على `http://127.0.0.1:4321/keystatic`.

## البناء والاختبار

```bash
npm run build
```

```bash
npm test
```

```bash
npm run test:cms
```

- `npm test`: يختبر البناء الإنتاجي على بيئة Cloudflare المحلية: اللقطات، والتمرير الأفقي، والكونسول، والروابط، وSEO، ورؤوس الأمان، ولوحة المفاتيح، والجوال، وزر الرجوع، وتقليل الحركة، وعمل الصفحة بلا JavaScript.
- `npm run test:cms`: يعدّل المسمى، ويضيف مشروعاً بصورة، ويخفي قسماً من اللوحة، ثم يبني ويتحقق، ثم يختبر الحقول الفارغة، ثم يعيد المحتوى كما كان.

## البنية

```
keystatic.config.tsx   حقول اللوحة (بالعربية)
src/content/           المحتوى: settings/*.yaml وprojects/*.mdoc وarticles/*.mdoc
src/assets/images/     الصور المرفوعة (تُحوَّل عند البناء إلى AVIF/WebP بعدة أحجام)
src/lib/motion.ts      كل أرقام الحركة
src/scripts/site.ts    التفاعل والحركة في المتصفح
scripts/postbuild.mjs  رؤوس الأمان وCSP
```

الأسرار في متغيرات البيئة فقط. أسماؤها في [.env.example](.env.example).
