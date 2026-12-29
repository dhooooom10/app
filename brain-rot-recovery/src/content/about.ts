import type { PolicySection } from './privacy';

/**
 * "About" page copy. No health claims: the app trains attention habits inside the
 * app and says so plainly. Keep in sync with docs/REDESIGN-REPORT.md if changed.
 */
export const aboutPage: { en: PolicySection[]; ar: PolicySection[] } = {
  en: [
    {
      heading: 'What MIND RESET is',
      body: [
        'Short games for focus, memory, logic, speed and deep focus, with a short training session each day. Difficulty follows your own results, and every number on your progress screen comes from games you played.',
      ],
    },
    {
      heading: 'What it is not',
      body: [
        'MIND RESET is not a medical, diagnostic or treatment tool, and it does not replace a doctor, therapist or counsellor. Your results describe how you did in these games, in this app.',
      ],
    },
    {
      heading: 'If things feel heavy',
      body: [
        'If you are going through a hard time, talking with a professional or someone you trust can help. If you are in danger right now, call your local emergency number.',
      ],
    },
    {
      heading: 'Your data',
      body: ['Your training stays on this device, and nothing tracks you across other apps.'],
      noAdsBody: ['There are no ads. The privacy policy has the details.'],
      adsBody: ['The free version shows non-personalized ads; the full version has none. The privacy policy has the details.'],
    },
    {
      heading: 'Credits',
      body: ['Typefaces under the SIL Open Font License. Icons drawn for MIND RESET.'],
    },
  ],
  ar: [
    {
      heading: 'ما هو MIND RESET',
      body: [
        'ألعاب قصيرة للتركيز والذاكرة والمنطق والسرعة والتركيز العميق، مع تدريب قصير لكل يوم. تتبع الصعوبة نتائجك أنت، وكل رقم في شاشة التقدم مصدره ألعاب لعبتها فعلاً.',
      ],
    },
    {
      heading: 'ما ليس عليه',
      body: [
        'تطبيق MIND RESET ليس أداة طبية أو تشخيصية أو علاجية، ولا يغني عن الطبيب أو المعالج أو المرشد. نتائجك تصف أداءك في هذه الألعاب داخل هذا التطبيق.',
      ],
    },
    {
      heading: 'إن شعرت بثقل',
      body: [
        'إن كنت تمرّ بوقت صعب، فالحديث مع مختص أو مع شخص تثق به قد يساعدك. وإن كنت في خطر الآن، فاتصل برقم الطوارئ في بلدك.',
      ],
    },
    {
      heading: 'بياناتك',
      body: ['يبقى تدريبك على هذا الجهاز، ولا شيء يتتبّعك عبر التطبيقات الأخرى.'],
      noAdsBody: ['لا توجد إعلانات. التفاصيل في سياسة الخصوصية.'],
      adsBody: ['تعرض النسخة المجانية إعلانات غير مخصصة، ولا إعلانات في النسخة الكاملة. التفاصيل في سياسة الخصوصية.'],
    },
    {
      heading: 'شكر وتقدير',
      body: ['الخطوط مرخّصة برخصة SIL Open Font License المفتوحة، والأيقونات مرسومة خصيصاً لتطبيق MIND RESET.'],
    },
  ],
};
