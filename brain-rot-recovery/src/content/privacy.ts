/**
 * In-app privacy policy (kept in sync with docs/privacy-policy.md).
 * Written for the behaviour of this codebase; review with counsel before publishing.
 */
export const PRIVACY_UPDATED = '2026-12-19';

export interface PolicySection {
  heading: string;
  body: string[];
  /** Shown only in builds where account sync is configured, so the page never describes a feature the app does not offer. */
  cloud?: boolean;
  /** Extra paragraphs, shown only when account sync is configured. */
  cloudBody?: string[];
}

export const privacyPolicy: { en: PolicySection[]; ar: PolicySection[] } = {
  en: [
    {
      heading: 'Summary',
      body: [
        'MIND RESET works fully offline. Your training data is stored on your device. There are no ads, no advertising or analytics SDKs, and we never sell or share your data.',
        'The app is a training tool. It is not a medical device and does not diagnose or treat any condition.',
      ],
    },
    {
      heading: 'What is stored on your device',
      body: [
        'Your exercise results (game, level, accuracy, time, date), focus-session times, your daily plans, your settings, your age group and an optional display name.',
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
      heading: 'Optional account and sync',
      cloud: true,
      body: [
        'If the build offers it and you choose to sign in, your email address and the data listed above (except device preferences such as language and theme) are stored in our cloud database (Supabase) so you can restore and sync your progress. Data is sent over encrypted connections and each account can only access its own data.',
        'Accounts are not offered in the Kids age group. Nothing leaves the device for that age group.',
      ],
    },
    {
      heading: 'Deleting your data',
      body: [
        'Settings → “Delete all my data” erases everything stored on this device.',
      ],
      cloudBody: ['Profile → Account & sync → “Delete account and cloud data” permanently deletes your cloud account and all synced data.'],
    },
    {
      heading: 'Children',
      body: [
        'The Kids mode collects no personal information beyond what is stored locally on the device, shows no ads and offers no social, competitive or account features. A parent or guardian can delete all data at any time from Settings.',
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
        'يعمل تطبيق MIND RESET بالكامل دون اتصال بالإنترنت، وتُحفظ بيانات تدريبك على جهازك. لا توجد إعلانات ولا أدوات تتبّع أو تحليلات إعلانية، ولا نبيع بياناتك أو نشاركها مع أي جهة.',
        'التطبيق أداة تدريب، وليس جهازاً طبياً، ولا يشخّص أي حالة ولا يعالجها.',
      ],
    },
    {
      heading: 'ما يُحفظ على جهازك',
      body: [
        'نتائج التمارين (اللعبة، المستوى، الدقة، الوقت، التاريخ)، وأوقات جلسات التركيز، وخططك اليومية، وإعداداتك، وفئتك العمرية، واسم عرض اختياري.',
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
      heading: 'الحساب والمزامنة (اختياري)',
      cloud: true,
      body: [
        'إذا أتاح الإصدار ذلك واخترت تسجيل الدخول، يُحفظ بريدك الإلكتروني والبيانات المذكورة أعلاه (عدا تفضيلات الجهاز مثل اللغة والمظهر) في قاعدة بياناتنا السحابية (Supabase) لتتمكن من استعادة تقدمك ومزامنته. تُنقل البيانات عبر اتصالات مشفّرة، ولا يصل كل حساب إلا إلى بياناته.',
        'لا تتوفر الحسابات لفئة الأطفال، ولا تغادر أي بيانات الجهاز لهذه الفئة.',
      ],
    },
    {
      heading: 'حذف بياناتك',
      body: [
        'الإعدادات ← «حذف جميع بياناتي» يمسح كل ما هو محفوظ على هذا الجهاز.',
      ],
      cloudBody: ['الملف الشخصي ← الحساب والمزامنة ← «حذف الحساب والبيانات السحابية» يحذف حسابك السحابي وكل البيانات المتزامنة نهائياً.'],
    },
    {
      heading: 'الأطفال',
      body: [
        'لا يجمع وضع الأطفال أي معلومات شخصية سوى ما يُحفظ محلياً على الجهاز، ولا يعرض إعلانات، ولا يقدّم ميزات اجتماعية أو تنافسية أو حسابات. يمكن لولي الأمر حذف جميع البيانات في أي وقت من الإعدادات.',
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
