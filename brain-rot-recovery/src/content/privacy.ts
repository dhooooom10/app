/**
 * In-app privacy policy (kept in sync with docs/privacy-policy.md).
 * Written for the behaviour of this codebase; review with counsel before publishing.
 */
export const PRIVACY_UPDATED = '2026-12-29';

export interface PolicySection {
  heading: string;
  body: string[];
  /** Shown only in builds where account sync is configured, so the page never describes a feature the app does not offer. */
  cloud?: boolean;
  /** Extra paragraphs, shown only when account sync is configured. */
  cloudBody?: string[];
  /** Extra paragraphs, shown only when account sync is not configured (the 1.0 builds). */
  localBody?: string[];
  /** Shown only in builds with the free version (ads and purchases), so the page never describes ads the app does not show. */
  ads?: boolean;
  /** Extra paragraphs in builds with the free version. */
  adsBody?: string[];
  /** Extra paragraphs in builds without it. */
  noAdsBody?: string[];
}

/** What a build offers: account sync (not in 1.0), and the free version with ads and purchases (EXPO_PUBLIC_PREMIUM_ENABLED). */
export interface PolicyBuild {
  cloud: boolean;
  monetized: boolean;
}

/** The headings and paragraphs a build shows, so the app and docs/privacy-policy.md come from one rule. */
export function policyParagraphs(sections: PolicySection[], build: PolicyBuild): { heading: string; paragraphs: string[] }[] {
  return sections
    .filter((s) => (build.cloud || !s.cloud) && (build.monetized || !s.ads))
    .map((s) => ({
      heading: s.heading,
      paragraphs: [...s.body, ...(build.cloud ? (s.cloudBody ?? []) : (s.localBody ?? [])), ...(build.monetized ? (s.adsBody ?? []) : (s.noAdsBody ?? []))],
    }));
}

export const privacyPolicy: { en: PolicySection[]; ar: PolicySection[] } = {
  en: [
    {
      heading: 'Summary',
      body: [
        'MIND RESET works offline. Your training data is stored on your device, and we never sell it or share it.',
        'The app is a training tool. It is not a medical device and does not diagnose or treat any condition.',
      ],
      localBody: ['Nothing is sent to us. There is no account and no server, and your training data never leaves your device.'],
      noAdsBody: ['There are no ads and no advertising or analytics SDKs, and the app sends none of your data over the internet.'],
      adsBody: [
        'The free version shows non-personalized ads from Google AdMob, which use the internet as described under “Ads in the free version”. Buying the full version removes them. There are no analytics SDKs.',
      ],
    },
    {
      heading: 'What is stored on your device',
      body: [
        'Your exercise results (game, level, accuracy, time, date), focus-session times, your daily training lists, your settings, your age group and an optional display name.',
        'The app only measures time spent inside this app. It does not read or monitor other apps, your browsing, contacts, photos or location.',
      ],
    },
    {
      heading: 'Permissions',
      body: [
        'Notifications: only if you turn on a reminder. Reminders are scheduled on your device; no push server is used.',
        'The app does not request camera, microphone, location, contacts or tracking permissions.',
      ],
    },
    {
      heading: 'Ads in the free version',
      ads: true,
      body: [
        'Ads come from Google AdMob. They are non-personalized: they are not chosen from your activity in other apps or websites, the app never asks for permission to track you, and it does not use your device’s advertising identifier to personalize ads. Ads are limited to content for general audiences (Google’s PG rating).',
        'To show an ad and count it, Google’s ad software on your device sends Google technical information such as your IP address, device type, operating system and app version, a device identifier where the system allows it, and whether an ad was shown or tapped. Google uses it to deliver ads, limit repeats, prevent fraud and tell us how many ads were shown. It never receives your training data.',
        'In the European Economic Area, the United Kingdom and Switzerland, Google’s consent form asks for your choices before any ad is requested, and Settings → “Ad privacy choices” lets you change them.',
        'Google explains how it uses this information at policies.google.com/technologies/partner-sites.',
      ],
    },
    {
      heading: 'Purchases',
      ads: true,
      body: [
        'The full version is bought through the App Store or Google Play. Apple or Google take the payment; we never receive your card or payment details. The app asks the store which purchases your store account owns, and keeps that answer on your device so the full version works offline.',
      ],
    },
    {
      heading: 'Optional account and sync',
      cloud: true,
      body: [
        'If the build offers it and you choose to sign in, your email address and the data listed above (except device preferences such as language and theme) are stored in our cloud database (Supabase) so you can restore and sync your progress. Data is sent over encrypted connections and each account can only access its own data.',
      ],
    },
    {
      heading: 'Deleting your data',
      body: [
        'Settings → “Delete all my data” erases everything stored on this device.',
      ],
      adsBody: ['It keeps only the record of a full-version purchase, because that belongs to your store account.'],
      cloudBody: ['Profile → Account & sync → “Delete account and cloud data” permanently deletes your cloud account and all synced data.'],
    },
    {
      heading: 'Device backups and store reports',
      body: [
        'If you turn on your device’s own backup (iCloud or Google), your phone may include this app’s data in that backup, in your own account. We do not receive it.',
        'If you have agreed in your device settings to share diagnostics with app developers, Apple or Google may show us anonymous crash reports and download numbers. They do not include your training data.',
      ],
    },
    {
      heading: 'Age',
      body: [
        'MIND RESET is meant for people aged 13 and over. It is not directed at children under 13 and does not knowingly collect personal information from them. Everything the app stores stays on the device, and a parent or guardian can erase it at any time from Settings.',
      ],
    },
    {
      heading: 'Changes and contact',
      body: [
        'We will update this policy if the app’s data practices change, and show the date of the latest version below. For questions, use the contact address on the app’s store page.',
      ],
    },
  ],
  ar: [
    {
      heading: 'ملخص',
      body: [
        'يعمل تطبيق MIND RESET دون اتصال بالإنترنت، وتُحفظ بيانات تدريبك على جهازك، ولا نبيعها ولا نشاركها مع أي جهة.',
        'التطبيق أداة تدريب، وليس جهازاً طبياً، ولا يشخّص أي حالة ولا يعالجها.',
      ],
      localBody: ['لا يصلنا شيء من بياناتك: لا حساب ولا خادم، ولا تغادر بيانات تدريبك جهازك.'],
      noAdsBody: ['لا توجد إعلانات ولا أدوات إعلانية أو تحليلات، ولا يرسل التطبيق أياً من بياناتك عبر الإنترنت.'],
      adsBody: [
        'تعرض النسخة المجانية إعلانات غير مخصصة من Google AdMob، وهي تستخدم الإنترنت كما يوضح قسم «الإعلانات في النسخة المجانية». شراء النسخة الكاملة يزيلها. لا توجد أدوات تحليلات.',
      ],
    },
    {
      heading: 'ما يُحفظ على جهازك',
      body: [
        'نتائج التمارين (اللعبة، المستوى، الدقة، الوقت، التاريخ)، وأوقات جلسات التركيز، وقوائم تدريبك اليومي، وإعداداتك، وفئتك العمرية، واسم عرض اختياري.',
        'يقيس التطبيق الوقت الذي تقضيه داخله فقط، ولا يقرأ التطبيقات الأخرى أو تصفحك أو جهات الاتصال أو الصور أو الموقع، ولا يراقبها.',
      ],
    },
    {
      heading: 'الأذونات',
      body: [
        'الإشعارات: فقط إذا فعّلت تذكيراً. تُجدول التذكيرات على جهازك دون أي خادم إشعارات.',
        'لا يطلب التطبيق أذونات الكاميرا أو الميكروفون أو الموقع أو جهات الاتصال أو التتبّع.',
      ],
    },
    {
      heading: 'الإعلانات في النسخة المجانية',
      ads: true,
      body: [
        'تأتي الإعلانات من Google AdMob، وهي غير مخصصة: لا تُختار بناءً على نشاطك في تطبيقات أو مواقع أخرى، ولا يطلب التطبيق إذناً بتتبّعك، ولا يستخدم معرّف الإعلانات في جهازك لتخصيصها. وتقتصر على محتوى مناسب للجمهور العام (تصنيف PG لدى Google).',
        'لعرض الإعلان واحتسابه، ترسل أداة Google الإعلانية في جهازك إلى Google معلومات تقنية مثل عنوان IP ونوع الجهاز ونظام التشغيل وإصدار التطبيق، ومعرّفاً للجهاز حيث يسمح النظام بذلك، وما إذا عُرض الإعلان أو نُقر عليه. تستخدمها Google لعرض الإعلانات والحد من تكرارها ومنع الاحتيال وإخبارنا بعدد الإعلانات المعروضة، ولا تصلها بيانات تدريبك أبداً.',
        'في المنطقة الاقتصادية الأوروبية والمملكة المتحدة وسويسرا، يطلب نموذج الموافقة من Google اختياراتك قبل طلب أي إعلان، ويمكنك تغييرها من الإعدادات ← «خيارات خصوصية الإعلانات».',
        'توضح Google كيف تستخدم هذه المعلومات في policies.google.com/technologies/partner-sites.',
      ],
    },
    {
      heading: 'المشتريات',
      ads: true,
      body: [
        'تُشترى النسخة الكاملة عبر App Store أو Google Play، وتتولى Apple أو Google الدفع، ولا تصلنا بيانات بطاقتك أو الدفع. يسأل التطبيق المتجر عن المشتريات التي يملكها حسابك فيه، ويحفظ الجواب على جهازك لتعمل النسخة الكاملة دون إنترنت.',
      ],
    },
    {
      heading: 'الحساب والمزامنة (اختياري)',
      cloud: true,
      body: [
        'إذا أتاح الإصدار ذلك واخترت تسجيل الدخول، يُحفظ بريدك الإلكتروني والبيانات المذكورة أعلاه (عدا تفضيلات الجهاز مثل اللغة والمظهر) في قاعدة بياناتنا السحابية (Supabase) لتتمكن من استعادة تقدمك ومزامنته. تُنقل البيانات عبر اتصالات مشفّرة، ولا يصل كل حساب إلا إلى بياناته.',
      ],
    },
    {
      heading: 'حذف بياناتك',
      body: [
        'الإعدادات ← «حذف جميع بياناتي» يمسح كل ما هو محفوظ على هذا الجهاز.',
      ],
      adsBody: ['ويبقى فقط سجل شراء النسخة الكاملة، لأنه يخص حسابك في المتجر.'],
      cloudBody: ['الملف الشخصي ← الحساب والمزامنة ← «حذف الحساب والبيانات السحابية» يحذف حسابك السحابي وكل البيانات المتزامنة نهائياً.'],
    },
    {
      heading: 'النسخ الاحتياطي وتقارير المتجر',
      body: [
        'إذا فعّلت النسخ الاحتياطي في جهازك (iCloud أو Google)، فقد يضم جهازك بيانات هذا التطبيق إلى نسختك الاحتياطية في حسابك أنت. لا تصلنا هذه النسخة.',
        'إذا وافقت في إعدادات جهازك على مشاركة بيانات التشخيص مع المطورين، فقد تعرض لنا Apple أو Google تقارير أعطال مجهولة الهوية وأعداد التنزيل. لا تتضمن بيانات تدريبك.',
      ],
    },
    {
      heading: 'العمر',
      body: [
        'تطبيق MIND RESET مخصّص لمن هم في الثالثة عشرة فأكثر، وليس موجّهاً للأطفال دون 13 سنة، ولا يجمع عن قصد أي معلومات شخصية عنهم. كل ما يحفظه التطبيق يبقى على الجهاز، ويمكن لولي الأمر مسحه في أي وقت من الإعدادات.',
      ],
    },
    {
      heading: 'التغييرات والتواصل',
      body: [
        'سنحدّث هذه السياسة إذا تغيّرت ممارسات البيانات في التطبيق، ونعرض تاريخ آخر إصدار أدناه. للاستفسارات، استخدم عنوان التواصل الموجود في صفحة التطبيق على المتجر.',
      ],
    },
  ],
};
