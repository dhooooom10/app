const LOCALE_NUM = 'ar-SA-u-nu-latn';

export const fmtNumber = (n: number) => new Intl.NumberFormat(LOCALE_NUM).format(n);

export const fmtDate = (d: Date, lang: 'ar' | 'en' = 'ar') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }).format(d);

/** وقت القراءة: العربية أبطأ قليلاً من الإنجليزية في القراءة (~180 كلمة/دقيقة) */
export function readingMinutes(text: string): number {
  const words = text.replace(/```[\s\S]*?```/g, ' ').replace(/\{%[\s\S]*?%\}/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

/** صيغة الجمع العربية لـ «دقيقة» */
export function minutesLabel(n: number): string {
  const rule = new Intl.PluralRules('ar').select(n);
  const forms: Record<string, string> = { zero: 'دقيقة', one: 'دقيقة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة', other: 'دقيقة' };
  if (n === 1) return 'دقيقة واحدة';
  if (n === 2) return 'دقيقتان';
  return `${fmtNumber(n)} ${forms[rule]}`;
}

/** عدّ عربي لعناصر القسم: «3 مشاريع» … */
export function countLabel(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  const rule = new Intl.PluralRules('ar').select(n);
  return `${fmtNumber(n)} ${rule === 'few' ? few : many}`;
}

export const paragraphs = (s: string) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** اسم صالح لـ view-transition-name من أي رابط مختصر (حتى العربي) */
export function vtName(prefix: string, slug: string): string {
  let h = 5381;
  for (const ch of slug) h = ((h << 5) + h + ch.codePointAt(0)!) >>> 0;
  return `${prefix}-${h.toString(36)}`;
}
