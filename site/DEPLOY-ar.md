# النشر على Cloudflare وربط لوحة التعديل بـ GitHub

> **لم يُنشر شيء بعد.** هذه الخطوات تنفّذها أنت، أو أنفّذها بعد موافقتك. كل ما فيها مجاني.

## لماذا Cloudflare Workers وليس Pages؟

الطلب كان Cloudflare Pages. لكن محوّل Astro الرسمي لـ Cloudflare (الإصدار 13 فما بعد، مع Astro 7) لم يعد يدعم Pages، وصار يبني لـ **Workers مع الأصول الثابتة**، وهو ما توصي به Cloudflare نفسها الآن. النتيجة العملية واحدة:

| | Pages | Workers (المعتمد هنا) |
|---|---|---|
| السعر | مجاني | مجاني (الصفحات الثابتة بلا حد، و100 ألف طلب يومياً للوحة والنموذج) |
| البناء التلقائي من GitHub | نعم | نعم (Workers Builds) |
| روابط معاينة للفروع | نعم | نعم |
| نطاق خاص وHTTPS | نعم | نعم |
| لوحة Keystatic بوضع GitHub | تحتاج محوّلاً قديماً | تعمل (مُختبرة محلياً على بيئة workerd) |

كل صفحات الموقع تُبنى صفحات ثابتة. الأجزاء التي تعمل على الخادم ثلاثة فقط: `/keystatic`، و`/api/keystatic/*`، و`/api/contact`.

---

## الخطوة 1: المستودع

> لم أستطع إنشاء مستودع جديد من هذه الجلسة (صلاحيات GitHub هنا لا تسمح). أنشئ مستودعاً **فارغاً وخاصاً** باسم `personal-site` من github.com/new، ثم أخبرني لأنقل الموقع إليه، أو انقله بنفسك.

الموقع الآن في المجلد `site/` داخل المستودع `dhooooom10/app`. لديك خياران:

- **(أفضّله)** انقله إلى مستودع مستقل، مثل `personal-site`: انسخ محتوى `site/` إلى جذره، واجعل `PUBLIC_KEYSTATIC_PATH_PREFIX` فارغاً.
- عند النقل يعمل تلقائياً ملف `.github/workflows/ci.yml`: يبني الموقع ويشغّل الاختبارات عند كل حفظ من اللوحة.
- أو أبقِه كما هو: اضبط **Root directory** على `site` في Cloudflare، و`PUBLIC_KEYSTATIC_PATH_PREFIX=site`.

## الخطوة 2: إنشاء الـ Worker وربطه بـ GitHub

1. ادخل إلى [dash.cloudflare.com](https://dash.cloudflare.com) ← **Workers & Pages** ← **Create** ← **Import a repository**.
2. اختر حساب GitHub والمستودع.
3. الإعدادات:
   - **Project name:** `personal-site`
   - **Root directory:** `site` (أو اتركه فارغاً إن نقلته لمستودع مستقل)
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Non-production branch deploy command:** `npx wrangler versions upload` (هذا ما يصنع روابط المعاينة للفروع)
4. في **Build variables** أضف:
   - `PUBLIC_KEYSTATIC_STORAGE` = `github`
   - `PUBLIC_KEYSTATIC_GITHUB_REPO` = `owner/repo`
   - `PUBLIC_KEYSTATIC_PATH_PREFIX` = `site` (أو فارغ)
   - `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` = (من الخطوة 3)
5. اضغط **Deploy**. ستحصل على رابط مثل `personal-site.<اسمك>.workers.dev`.

## الخطوة 3: ربط اللوحة بـ GitHub (مرة واحدة)

Keystatic يدخل عبر GitHub App خاص بك.

1. على جهازك، داخل مجلد الموقع:

   ```bash
   npm install
   ```

   ```bash
   PUBLIC_KEYSTATIC_STORAGE=github npm run dev
   ```

2. افتح `http://127.0.0.1:4321/keystatic`، واضغط **Create GitHub App**، واتبع الخطوات. سيكتب Keystatic في ملف `.env` المحلي (وهو غير مرفوع للمستودع) القيم:
   `KEYSTATIC_GITHUB_CLIENT_ID` و`KEYSTATIC_GITHUB_CLIENT_SECRET` و`KEYSTATIC_SECRET` و`PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`.
3. في GitHub ← **Settings** ← **Developer settings** ← **GitHub Apps** ← تطبيقك:
   - أضف في **Callback URL**: `https://<رابط موقعك>/api/keystatic/github/oauth/callback`
   - تحت **Install App** ثبّته على مستودع الموقع فقط.
4. في Cloudflare ← الـ Worker ← **Settings** ← **Variables and Secrets** أضف الثلاثة الأولى من نوع **Secret** (لا نص عادي):
   `KEYSTATIC_GITHUB_CLIENT_ID` و`KEYSTATIC_GITHUB_CLIENT_SECRET` و`KEYSTATIC_SECRET`.
5. أضف `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` إلى **Build variables** (الخطوة 2)، ثم أعد النشر.
6. افتح `https://<رابط موقعك>/keystatic` وادخل بحساب GitHub.

**من يستطيع التعديل؟** فقط من له صلاحية كتابة على المستودع. لا تضف أحداً كـ Collaborator إلا إن أردت أن يعدّل.

**كيف يُنشر التعديل؟** عند **Save** في اللوحة يُرفع التعديل إلى GitHub، فيبدأ Cloudflare البناء تلقائياً، ويظهر التعديل خلال دقيقة أو دقيقتين.

## الخطوة 4: المعاينة قبل النشر (اختياري)

1. في Cloudflare ← الـ Worker ← **Settings** ← **Builds**، فعّل **Builds for non-production branches**.
2. في اللوحة: أنشئ فرعاً من قائمة الفروع في الأعلى، وعدّل فيه. تبني Cloudflare نسخة معاينة برابط خاص.
3. لتفعيل زر المعاينة داخل اللوحة، ضع رابط المعاينة في `PUBLIC_PREVIEW_BASE_URL` (Build variable).

## الخطوة 5: نموذج التواصل (اختياري ومجاني)

1. Cloudflare ← نطاقك ← **Email** ← **Email Routing** ← فعّله، وتحقّق من بريدك الشخصي كوجهة.
2. في `wrangler.jsonc` احذف علامات التعليق عن سطري `send_email` و`vars`، وضع بريدك المُتحقَّق منه، وبريد إرسال من نطاقك.
3. **(يُنصح به)** ضد الرسائل المزعجة: Cloudflare ← **Turnstile** ← أنشئ موقعاً، وضع `PUBLIC_TURNSTILE_SITE_KEY` في Build variables، و`TURNSTILE_SECRET_KEY` كـ Secret.

قبل ذلك، يعرض النموذج رسالة لطيفة تحيل إلى البريد الظاهر. والحماية مفعّلة دائماً: حقل مصيدة (honeypot) ضد البرامج الآلية، وحد مجاني بخمس رسائل في الدقيقة لكل عنوان (Rate Limiting في `wrangler.jsonc`)، ورفض الإرسال من مواقع أخرى.

## الخطوة 6: نطاق خاص

1. الـ Worker ← **Settings** ← **Domains & Routes** ← **Add** ← **Custom domain**، واكتب نطاقك، مثل `example.com`. يُفعَّل HTTPS تلقائياً.
2. في اللوحة ← **الإعدادات العامة** ← **رابط الموقع الرسمي** ← ضع `https://example.com` واحفظ. هذا الرابط تستخدمه خريطة الموقع وروابط المشاركة.
3. حدّث **Callback URL** في GitHub App إلى النطاق الجديد.

## روابط الصفحات الرسمية بعد النشر

| الصفحة | الرابط |
|---|---|
| الرئيسية | `https://example.com/` |
| مشروع | `https://example.com/projects/<الرابط-المختصر>/` |
| كل المقالات | `https://example.com/writing/` |
| مقال | `https://example.com/writing/<الرابط-المختصر>/` |
| خريطة الموقع | `https://example.com/sitemap-index.xml` |
| robots | `https://example.com/robots.txt` |
| لوحة التعديل | `https://example.com/keystatic` |

## قائمة تحقق بعد النشر

- [ ] `/keystatic` يطلب الدخول بـ GitHub، وحساب آخر بلا صلاحية لا يستطيع الحفظ.
- [ ] تعديل تجريبي من اللوحة يظهر في الموقع خلال دقيقتين.
- [ ] `curl -I https://example.com` يُظهر `content-security-policy` و`strict-transport-security`.
- [ ] أضف الموقع في Google Search Console، وأرسل `sitemap-index.xml`.
