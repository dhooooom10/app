/**
 * مصدر واحد لكل المدد والمنحنيات في الموقع.
 * يُستخدم في JavaScript مباشرة، ويُحوَّل إلى متغيرات CSS في التخطيط (cssVars).
 * لا أرقام حركة متفرقة في أي ملف آخر.
 */
export const duration = {
  /** ضغطة زر، علامة نسخ */
  press: 0.15,
  /** حوم، تبديل، فتح قائمة صغيرة */
  interact: 0.22,
  /** خروج (≈ 70% من الدخول) */
  exit: 0.32,
  /** ظهور عنصر عند التمرير */
  enter: 0.6,
  /** لحظة القسم الرئيسية (رسم مسار، عدّاد) */
  feature: 0.7,
  /** العدّادات */
  count: 1.2,
  /** انتقال الصفحات */
  page: 0.38,
} as const;

/** فارق التسلسل بين العناصر (بين 40 و80 جزءاً من الثانية) */
export const stagger = {
  tight: 0.04,
  base: 0.06,
  loose: 0.08,
} as const;

/** الإزاحة بالبكسل للظهور */
export const distance = {
  small: 8,
  base: 16,
  large: 28,
} as const;

export const ease = {
  /** دخول: يبدأ سريعاً ويستقر بهدوء */
  out: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** تفاعل عام */
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  /** خروج */
  in: 'cubic-bezier(0.4, 0, 1, 1)',
  /** ضغطة مرنة خفيفة بلا ارتداد مزعج */
  press: 'cubic-bezier(0.3, 0.7, 0.4, 1)',
} as const;

/** أسماء المنحنيات بصيغة GSAP (CustomEase غير مطلوب) */
export const gsapEase = {
  out: 'expo.out',
  standard: 'power2.out',
  in: 'power2.in',
  draw: 'none',
} as const;

/** إعداد Lenis */
export const lenis = {
  lerp: 0.11,
  wheelMultiplier: 1,
  anchorDuration: 1.1,
} as const;

/** متغيرات CSS المولّدة من هذا الملف */
export function cssVars(): string {
  const ms = (s: number) => `${Math.round(s * 1000)}ms`;
  return [
    `--dur-press:${ms(duration.press)}`,
    `--dur-interact:${ms(duration.interact)}`,
    `--dur-exit:${ms(duration.exit)}`,
    `--dur-enter:${ms(duration.enter)}`,
    `--dur-feature:${ms(duration.feature)}`,
    `--dur-page:${ms(duration.page)}`,
    `--stagger:${ms(stagger.base)}`,
    `--ease-out:${ease.out}`,
    `--ease-standard:${ease.standard}`,
    `--ease-in:${ease.in}`,
    `--ease-press:${ease.press}`,
    `--shift:${distance.base}px`,
  ].join(';');
}
