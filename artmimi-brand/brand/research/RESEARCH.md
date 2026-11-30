# بحث هوية ARTmimi «آرت ميمي»: توفر الاسم والمنافسون

**تاريخ التحقق لجميع البنود: 2026-11-30.** فحص أولي فقط، **وليس رأياً قانونياً**. لم نسجّل أو نشترِ أو ننشر أي شيء، واقتصر العمل على القراءة والاستعلام العام.
مفتاح الثقة: ✅ مؤكد من المصدر · 🟡 مرجّح · ❓ غير معروف أو تعذّر التحقق.

---

## 1) توفر الاسم

### 1.1 قواعد العلامات التجارية

| القاعدة | ما جرّبناه | النتيجة |
|---|---|---|
| WIPO Global Brand Database | `GET https://branddb.wipo.int/en/similarname/results?...brandName=artmimi` | ❓ **محجوب على السكربت**: أعادت الصفحة 200، لكنها صفحة تحدٍّ من نوع ALTCHA (captcha إثبات عمل) وليست نتائج. الواجهة `https://api.branddb.wipo.int/search` أعادت `403 Missing Authentication Token` في GET و`401 Unauthorized` في POST. **البحث اليدوي:** https://branddb.wipo.int/en/similarname (ابحث في Brand name عن: ARTmimi، Art mimi، ArtMimi، mimi art، آرت ميمي، ومعها Strategy = Fuzzy/Phonetic) |
| SAIP (الهيئة السعودية للملكية الفكرية) | الموقع https://www.saip.gov.sa/ar يعمل (200). صفحة «محرك بحث الملكية الفكرية» https://www.saip.gov.sa/ar/resources/tools-and-research/ip-search-engine تحيل إلى `https://ipsearch.saip.gov.sa` | ❓ **تعذّر الوصول**: HTTPS لم يتصل (code 000)، وHTTP أعاد `503 upstream connect error ... connection timeout`. قد يكون السبب تقييداً جغرافياً أو حجباً لشبكتنا (غير مؤكد). **البحث اليدوي:** https://ipsearch.saip.gov.sa (من داخل المملكة على الأرجح) |
| بحث ويب عام عن العلامات | استعلام `"artmimi" trademark` | 🟡 لم يظهر أي سجل باسم ARTMIMI. ظهرت أسماء قريبة في أمريكا فقط: ARTMI (USPTO Reg. 5230495، وطلب آخر 98508787 ميت، فئة 20 أثاث)، وMIMI (87643931). المصادر: https://trademark.justia.com/869/41/artmi-86941675.html ، https://trademarks.justia.com/985/08/artmi-98508787.html ، https://trademark.justia.com/876/43/mimi-87643931.html |

> **توصية:** قبل الاعتماد على الاسم، أجرِ بحثاً يدوياً في WIPO وSAIP في الفئتين **9** (البرمجيات والتطبيقات) و**41** (الألعاب والترفيه)، وربما **36** (المالية). ويُفضَّل أن يراجعه وكيل علامات سعودي.

### 1.2 تطبيقات وأنشطة تجارية بأسماء مشابهة

| المصدر | النتيجة |
|---|---|
| App Store (iTunes Search API) للمصطلحات `artmimi` و`art mimi` و`mimi art` في متجر US، وبحث `attribute=softwareDeveloper` | ✅ **لا يوجد تطبيق ولا مطوّر باسم ARTmimi.** أقرب نتيجة: «Mimi - AI Photo & Video Editor» من Loryana LLC (تطبيق فن بالذكاء الاصطناعي، وهو تشابه جزئي في «Mimi» ومجال «الفن»). https://itunes.apple.com/search?term=art%20mimi&country=us&entity=software و https://apps.apple.com/app/id6756811878 . أما بحث متجر `sa` فأعاد استجابة فارغة في بعض المحاولات ❓، وفي `mimi art` ظهر التطبيق نفسه أيضاً. |
| Google Play | ✅ لا نتيجة مطابقة. `https://play.google.com/store/apps/developer?id=ArtMimi` و`?id=Art+Mimi` أعادتا 404. نتائج البحث عن `artmimi` كانت أسماء قريبة مثل Artemi وArtizimi وArtini و«Cat Mimi - AI friend»، وفي `art mimi` ظهر «Mimic Art: AI Photo Generator». https://play.google.com/store/search?q=artmimi&c=apps |
| بحث ويب ("ArtMimi" / "Art Mimi" / "Mimi Art" / "Artmimi" shop/studio) | 🟡 لا يوجد نشاط تجاري بارز باسم ARTmimi. الأسماء القريبة: «STUDIO Mimmi» (متجر جملة في الولايات المتحدة على Faire) https://www.faire.com/brand/b_4bhaduv5i7 ، و«MIMINIMO» على Redbubble https://www.redbubble.com/people/miminimo- . ولا يوجد شيء باسم «Art Mimi» في السعودية أو الخليج. |
| بحث «آرت ميمي» بالعربية | 🟡 لا نتيجة عربية. **لكن المحرك فسّر العبارة بمعنى «فن الميمز» (meme art).** هذا خطر دلالي: قد يقرأ بعض الناس «ميمي» على أنها «ميمز». |

### 1.3 النطاقات

| النطاق | الطريقة | الحالة |
|---|---|---|
| artmimi.com | RDAP https://rdap.org/domain/artmimi.com | ✅ **مسجّل** منذ 2012-07-24، وينتهي في 2027-07-24. المسجِّل TurnCommerce (NameBright)، وخوادم الأسماء `forsale.hugedomainsdns.com`، أي أنه **معروض للبيع لدى HugeDomains** على الأرجح. السعر غير معروف ❓ لأن صفحة HugeDomains أعادت 403. |
| artmimi.app | RDAP (Google Registry) https://pubapi.registry.google/rdap/domain/artmimi.app | ✅ **غير مسجّل** (404 "artmimi.app not found")، فهو **متاح على الأرجح**. |
| artmimi.studio | RDAP (Identity Digital) https://rdap.identitydigital.services/rdap/domain/artmimi.studio | ✅ **غير مسجّل** (404 Object not found)، فهو **متاح على الأرجح**. |
| artmimi.co | rdap.org: "No RDAP service"، و`https://rdap.registry.co/co/domain/artmimi.co` أعاد 404 (والنطاق المرجعي google.co أعاد 200 من الخادم نفسه). DNS (dns.google) أعاد NXDOMAIN | 🟡 **متاح على الأرجح**. |
| artmimi.sa | `rdap.nic.sa` غير قابل للاتصال (proxy 502)، وwhois.nic.net.sa:43 رفض الاتصال. DNS عبر https://dns.google/resolve?name=artmimi.sa&type=NS أعاد **NXDOMAIN** (Status 3، SOA من nic.net.sa) | 🟡 **غير مسجّل على الأرجح.** ملاحظة ❓: تسجيل `.sa` المباشر يتطلب عادةً أهلية (سجل تجاري أو علامة مسجّلة)، فتحقق من شروط SaudiNIC: https://nic.sa . وكذلك artmimi.com.sa أعاد NXDOMAIN. |

### 1.4 حسابات التواصل الاجتماعي
> حالة HTTP من السكربتات غير موثوقة دائماً بسبب جدران تسجيل الدخول والحد من الطلبات. التحقق اليدوي ضروري.

| الحساب | ما لاحظناه | الحكم / الثقة |
|---|---|---|
| x.com/artmimi | 200، والعنوان «NOEL Myriam (@artmimi)»، والوصف «Artiste peintre» | ✅ **محجوز** (رسّامة فرنسية الاسم على الأرجح) |
| tiktok.com/@artmimi | statusCode 0، و`uniqueId:"artmimi"`، والاسم "art"، والوصف «صفحة تهتم بالمهمل و المواهب»، و169 متابعاً و8 فيديوهات | ✅ **محجوز** (حساب عربي صغير) |
| instagram.com/artmimi | 200، لكن محتوى الصفحة `pageID:"httpErrorPage"` (صفحة غير متاحة) | 🟡 **قد يكون متاحاً أو معطّلاً أو مقيّداً**، والثقة منخفضة إلى متوسطة. تحقق يدوياً. |
| snapchat.com/add/artmimi | 404 | 🟡 متاح على الأرجح (ثقة متوسطة) |
| threads.com/@artmimi | 200 دون بيانات وصفية | ❓ |
| tiktok.com/@artmimi.studio و@artmimi_app | statusCode 10221 (المستخدم غير موجود) | 🟡 **متاحان على الأرجح** |
| x.com/artmimi_app | 404 «User Profile Not Found» | 🟡 **متاح على الأرجح** |
| x.com/artmimi.studio | 404، لكن **X لا يسمح بالنقطة في المعرّف** | ❌ صيغة غير صالحة على X. البديل: artmimi_studio |
| instagram.com/artmimi.studio و/artmimi_app | 429 مع تحويل إلى صفحة تسجيل الدخول | ❓ |
| snapchat.com/add/artmimi.studio و/artmimi_app | 404 | 🟡 متاحان على الأرجح |

**الخلاصة:** المعرّف الموحّد `artmimi` غير متاح على X وTikTok، والمرشّح الأقوى للتوحيد هو **`artmimi_app`** (أو `artmimi_studio` بدلاً من الصيغة ذات النقطة).

---

## 2) المشهد التنافسي (8 علامات)

> أوصاف الألوان مأخوذة من أيقونات App Store (لوحة ألوان مستخرجة آلياً) ومن ملفات SVG وCSS في المواقع، وهي **تقريبية (approx)**. أما مواضع المحاور فهي **تقدير تحريري**.
> المحور X: جاد (0) ↔ مرِح (10). المحور Y: جماهيري (0) ↔ راقٍ/مميز (10).

| # | العلامة | الرابط | ماذا تصنع | الهوية البصرية | X | Y |
|---|---|---|---|---|---|---|
| 1 | **Tamatem Games** (الأردن) | https://tamatem.co | ناشر ألعاب جوال لعالم الناطقين بالعربية، يعرّب ألعاباً عالمية (الوصف من meta الموقع). من ألعابه Fashion Queen | الشعار طماطم حمراء بورقة خضراء مع لمسة ذهبية: `#C3001E` و`#9A041B` و`#00805A` و`#C39A45` (من SVG الشعار https://tamatem.co/wp-content/uploads/2024/05/Tamatem-PGA-Logo-1.svg). النبرة شعبية ومرحة وتجارية | 8 | 2 |
| 2 | **Kammelna كملنا** (السعودية، Remal IT) | https://www.kammelna.com · https://apps.apple.com/app/id537025426 | لعبة البلوت (ورق) الاجتماعية، وعليها نحو 151.5 ألف تقييم في App Store السعودي (iTunes lookup) | الأيقونة شعار عربي مكتوب بخط عريض مع أوراق لعب على خلفية كريمية بيج (`#F0E4C6` و`#ECD8AE` تقريباً). النبرة محلية شعبية دافئة. الموقع محجوب بـCloudflare على السكربت | 7 | 3 |
| 3 | **Hakbah هكبه** (السعودية) | https://hakbah.sa · https://apps.apple.com/app/id1462286908 | تطبيق «جمعية» ادخار جماعي (مالية شخصية)، وعليه نحو 37.4 ألف تقييم | علامة تجريدية بيضاء على أخضر صريح `#00B451` مع لمسة أصفر `#FFB800` (من CSS الموقع). النبرة ودودة ومبسّطة، لغة fintech بسيطة | 4 | 4 |
| 4 | **Muslim Pro** (Bitsmedia، سنغافورة) | https://www.muslimpro.com | مواقيت الصلاة والأذان والقبلة والقرآن، وأكثر من 190 مليون تنزيل (حسب الموقع) | الأيقونة رسم حرفي لمسجد وهلال أبيض على تدرج أخضر داكن (`#03473C` و`#077050` تقريباً)، والأخضر الزاهي `#00DB81` في الموقع. النبرة جماهيرية ومباشرة | 2 | 3 |
| 5 | **Quran.com** (Quran Foundation) | https://quran.com | منصة وتطبيق مجاني لقراءة القرآن والاستماع إليه وتدبّره | شعار أفقي بالكحلي `#00163D` ونسخة ذهبية `#E2AF56` للوضع الداكن (من ملفات SVG الشعار في الموقع). الأيقونة كلمة «قرآن» بخط ذهبي على كحلي. النبرة وقورة وهادئة وغير ربحية | 1 | 7 |
| 6 | **Tarteel AI** | https://tarteel.ai | حفظ القرآن بالذكاء الاصطناعي (تمييز التلاوة) | الأيقونة شكل هندسي أبيض مبسّط على تدرج أخضر نعناعي إلى سماوي (`#5BF78D` → `#1DBFDB` تقريباً). النبرة تقنية حديثة وشبابية، أشبه بشركة ناشئة | 3 | 6 |
| 7 | **ustwo games** (لندن) | https://ustwogames.co.uk | Monument Valley وAlba، ألعاب فنية حائزة على جوائز | شعار نصي بحروف صغيرة. ألوان الموقع أسود وأبيض مع أخضر `#47E67C` وأصفر `#FFD734` وأزرق `#479AE6`. أيقونة Monument Valley 3 هندسة متساوية القياس (isometric) بأصفر وبنفسجي باستيل. النبرة مرحة وراقية جداً | 7 | 9 |
| 8 | **Snowman** (تورنتو) | https://www.builtbysnowman.com | سلسلة Alto وSkate City وWhere Cards Fall وPok Pok. «A small studio handcrafting big ideas» | الموقع شبه أحادي اللون `#1C1C1C` بخط Proxima Nova. أيقونة Alto's Odyssey مشهد غروب بنفسجي وزهري (`#4B1838` و`#D98DB6` تقريباً). النبرة تأملية هادئة وحرفية | 5 | 9 |

ملاحظات:
- Sandsoft (ناشر في الرياض) استُبعد لأن تقارير صناعية تفيد بإغلاق استوديوهاته وتحوّله إلى النشر فقط أو إغلاقه، والتاريخ غير مؤكد ❓: https://www.pocketgamer.biz/sandsoft-shuts-down-riyadh-and-barcelona-studios ، https://mobilegamer.biz/saudi-outfit-sandsoft-is-closing-say-sources-after-its-owners-pulled-the-plug/
- مصدر أيقونات App Store: iTunes Search/Lookup API (مثل https://itunes.apple.com/lookup?id=388389451 لـMuslim Pro).

### JSON
```json
[
  {"name": "Tamatem Games", "x_playful": 8, "y_refined": 2, "colors": ["#C3001E", "#9A041B", "#00805A", "#C39A45"], "colors_note": "from logo SVG; approx", "logo_desc": "Tomato mark (red with green leaf) + wordmark; commercial, playful"},
  {"name": "Kammelna", "x_playful": 7, "y_refined": 3, "colors": ["#F0E4C6", "#ECD8AE", "#AA987F", "#000000"], "colors_note": "approx, from app icon", "logo_desc": "Bold Arabic hand-lettered wordmark 'كملنا' with playing cards on cream"},
  {"name": "Hakbah", "x_playful": 4, "y_refined": 4, "colors": ["#00B451", "#FFB800", "#FFFFFF"], "colors_note": "from site CSS; approx", "logo_desc": "Abstract white glyph on flat green; friendly fintech"},
  {"name": "Muslim Pro", "x_playful": 2, "y_refined": 3, "colors": ["#03473C", "#077050", "#00DB81", "#FFFFFF"], "colors_note": "approx, icon + site", "logo_desc": "Literal white mosque + crescent illustration on dark green gradient"},
  {"name": "Quran.com", "x_playful": 1, "y_refined": 7, "colors": ["#00163D", "#E2AF56"], "colors_note": "from logo SVGs", "logo_desc": "Gold Arabic calligraphy 'قرآن' on navy; horizontal navy/gold wordmark"},
  {"name": "Tarteel AI", "x_playful": 3, "y_refined": 6, "colors": ["#5BF78D", "#46E4B3", "#1DBFDB", "#FFFFFF"], "colors_note": "approx, from app icon", "logo_desc": "Minimal white geometric glyph on mint-to-cyan gradient; tech-startup"},
  {"name": "ustwo games", "x_playful": 7, "y_refined": 9, "colors": ["#000000", "#FFFFFF", "#47E67C", "#FFD734", "#479AE6"], "colors_note": "site CSS; approx", "logo_desc": "Lowercase wordmark; products use pastel isometric art"},
  {"name": "Snowman", "x_playful": 5, "y_refined": 9, "colors": ["#1C1C1C", "#4B1838", "#D98DB6", "#FDD1DF"], "colors_note": "site + Alto icon; approx", "logo_desc": "Simple wordmark on near-black; products are calm atmospheric landscapes"}
]
```

### 2.1 الموقع المقترح لـARTmimi (المساحة البيضاء)

**المقترح: X ≈ 4 إلى 5 (متوازن يميل للهدوء)، Y ≈ 8 (راقٍ).**

لماذا:
1. **في MENA ينقسم المشهد إلى طرفين:** ألعاب شعبية مرحة (Tamatem وKammelna في الربع: مرح + جماهيري)، وتطبيقات دينية جادة إما جماهيرية حرفية (Muslim Pro) أو وقورة كلاسيكية (Quran.com). أما الربع «راقٍ + متوازن أو مرح» فتشغله مرجعيات عالمية فقط (ustwo وSnowman)، **ولا توجد علامة عربية أو سعودية متعددة الفئات فيه.**
2. **تعدد الفئات (قرآن، ألعاب، مالية، أسلوب حياة) يتطلب مظلة محايدة النبرة.** لو مالت العلامة إلى المرح (X ≥ 7) لتعارضت مع تطبيق القرآن، ولو مالت إلى الجدية التامة (X ≤ 2) لخنقت الألعاب. نقطة الوسط الهادئة (4 إلى 5) تتسع للفئات كلها، ويمكن لكل منتج أن يتحرك ±2 حول المظلة.
3. **تمييز بصري:** المنافسون الإقليميون يعتمدون الأخضر الصريح (Muslim Pro وHakbah وTarteel) أو الأحمر والبرتقالي (Tamatem) أو الكحلي والذهبي (Quran.com). يمكن لـARTmimi أن تتجنب الأخضر الإسلامي المعتاد والذهبي المستهلك، وأن تأخذ **لوحة فنية هادئة** (ألوان ترابية أو حبرية أو باستيل مطفأ) مع **علامة خطّية عربية ولاتينية حديثة** بدل الرسوم الحرفية كالمساجد والأوراق. هذه توصية تصميمية وليست نتيجة بحث.
4. **المرجع الأقرب لروح «هادئ، راقٍ، فني»:** Snowman (5، 9). وARTmimi نسخة عربية الجذور منه بنطاق فئات أوسع.

### 2.2 مخاطر الاسم الملاحظة
- `artmimi.com` محجوز ومعروض للبيع على الأرجح، والبدائل المتاحة على الأرجح: `.app` و`.studio` و`.co`، و`.sa` (بشرط الأهلية).
- `@artmimi` محجوز على X (رسّامة) وعلى TikTok (حساب عربي صغير «art»).
- **«ميمي» قد تُقرأ «ميمز» (meme)** في البحث العربي، و«Mimi» كلمة شائعة في متاجر التطبيقات (Mimi - AI Photo & Video Editor في مجال الفن تحديداً). يُنصح باختبار نطق الاسم وكتابته على عيّنة من المستخدمين.
- لم يتسنَّ التحقق آلياً من WIPO وSAIP، فالبحث اليدوي فيهما **ضروري** قبل أي استثمار في الهوية.
