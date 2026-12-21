import type { PolicySection } from './privacy';

/**
 * "Need help?" page copy. MIND RESET does not assess, diagnose or counsel, so this page only
 * points to emergency services, professionals and trusted people. It names no organisation and
 * no phone number: real local contacts are added only when the owner supplies verified ones.
 */
export const helpPage: { en: PolicySection[]; ar: PolicySection[] } = {
  en: [
    {
      heading: 'If you are in danger right now',
      body: ['Call your local emergency number now, or go to the nearest emergency department. If you can, ask someone nearby to stay with you.'],
    },
    {
      heading: 'Talk to someone',
      body: [
        'When things feel heavy, talking helps. A family doctor, a counsellor or a person you trust can listen and help you find the next step. You do not have to wait until it gets worse.',
      ],
    },
    {
      heading: 'Find support where you live',
      body: [
        'Many countries have free, confidential helplines and mental health services. A doctor, a pharmacist or your local health authority can tell you which ones serve your area.',
      ],
    },
    {
      heading: 'About this app',
      body: [
        'MIND RESET is a set of practice games. It cannot tell how you feel and does not replace professional care. Stepping away from the app, for an hour or for a week, is always fine.',
      ],
    },
  ],
  ar: [
    {
      heading: 'إذا كنت في خطر الآن',
      body: ['اتصل برقم الطوارئ في بلدك فوراً، أو توجّه إلى أقرب قسم طوارئ. وإن استطعت، اطلب من شخص قريب أن يبقى معك.'],
    },
    {
      heading: 'تحدّث مع أحد',
      body: [
        'حين تثقل الأمور، يساعد الكلام. يمكن لطبيب الأسرة أو مختص نفسي أو شخص تثق به أن يستمع إليك ويساعدك على معرفة الخطوة التالية. لا تنتظر حتى تسوء الأمور.',
      ],
    },
    {
      heading: 'ابحث عن دعم قريب منك',
      body: [
        'في كثير من البلدان خطوط مساعدة مجانية وسرّية وخدمات للصحة النفسية. يمكن لطبيبك أو الصيدلي أو الجهة الصحية في منطقتك أن يدلّك على ما يتوفر حيث تعيش.',
      ],
    },
    {
      heading: 'عن هذا التطبيق',
      body: [
        'تطبيق MIND RESET مجموعة ألعاب للتدريب، لا يستطيع معرفة ما تشعر به ولا يغني عن الرعاية المتخصصة. الابتعاد عن التطبيق، ساعةً أو أسبوعاً، أمر طبيعي دائماً.',
      ],
    },
  ],
};
