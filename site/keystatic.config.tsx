import { config, collection, singleton, fields } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';

/**
 * لوحة التعديل. كل اسم حقل بالعربية، وكل حد أقصى هنا مرتبط بمساحة في التصميم.
 * التخزين: محلي أثناء التطوير، وGitHub بعد النشر (فلا يعدّل إلا من يملك صلاحية الكتابة على المستودع).
 */

const useGitHub =
  import.meta.env.PUBLIC_KEYSTATIC_STORAGE === 'github' ||
  (import.meta.env.PROD && import.meta.env.PUBLIC_KEYSTATIC_STORAGE !== 'local');

const repo = (import.meta.env.PUBLIC_KEYSTATIC_GITHUB_REPO || 'dhooooom10/app') as `${string}/${string}`;
const pathPrefix = import.meta.env.PUBLIC_KEYSTATIC_PATH_PREFIX ?? 'site';

const img = (dir: string, depth = '../../') => ({
  directory: `src/assets/images/${dir}`,
  publicPath: `${depth}assets/images/${dir}/`,
});

const altField = (label = 'وصف الصورة') =>
  fields.text({
    label,
    description: 'إلزامي. صف ما في الصورة بجملة قصيرة، لمن لا يراها ولمحركات البحث.',
    validation: { isRequired: true, length: { min: 3, max: 160 } },
  });

const imageWithAlt = (dir: string, label: string, required = false) =>
  fields.object(
    {
      image: fields.image({ label, ...img(dir), validation: { isRequired: required } }),
      alt: altField(),
    },
    { label },
  );

/** كتلة «صورة مع وصف» داخل المحرر الغني: الوصف فيها إلزامي. */
const figureBlock = (dir: string) =>
  block({
    label: 'صورة مع وصف',
    description: 'صورة داخل النص، مع وصف إلزامي وتعليق اختياري.',
    schema: {
      src: fields.image({ label: 'الصورة', ...img(dir), validation: { isRequired: true } }),
      alt: altField(),
      caption: fields.text({ label: 'تعليق تحت الصورة (اختياري)', validation: { length: { max: 200 } } }),
    },
  });

const richText = (label: string, dir: string, description?: string) =>
  fields.markdoc({
    label,
    description,
    options: {
      heading: [2, 3],
      image: false, // الصور عبر كتلة «صورة مع وصف» لضمان الوصف
      table: true,
      codeBlock: true,
      blockquote: true,
      divider: true,
      link: true,
    },
    components: { figure: figureBlock(dir) },
  });

const SECTION_OPTIONS = [
  { label: 'الأرقام والإنجازات', value: 'stats' },
  { label: 'عنّي', value: 'about' },
  { label: 'الخبرات', value: 'experience' },
  { label: 'التعليم والشهادات', value: 'education' },
  { label: 'المهارات', value: 'skills' },
  { label: 'المشاريع', value: 'projects' },
  { label: 'خارطة الطريق', value: 'roadmap' },
  { label: 'المقالات والشروحات', value: 'articles' },
  { label: 'تواصل', value: 'contact' },
] as const;

export default config({
  locale: 'ar-AE',
  storage: useGitHub
    ? { kind: 'github', repo, pathPrefix: pathPrefix || undefined, branchPrefix: 'cms/' }
    : { kind: 'local' },
  ui: {
    brand: { name: 'لوحة الموقع' },
    navigation: {
      'الأساسيات': ['profile', 'home', 'site'],
      'القوائم': ['experience', 'education', 'skills', 'stats', 'roadmap', 'contact'],
      'المحتوى': ['projects', 'articles'],
    },
  },
  singletons: {
    profile: singleton({
      label: 'البيانات الأساسية',
      path: 'src/content/settings/profile',
      format: { data: 'yaml' },
      schema: {
        nameAr: fields.text({ label: 'الاسم بالعربية', validation: { isRequired: true, length: { min: 2, max: 40 } } }),
        nameEn: fields.text({ label: 'الاسم بالإنجليزية', description: 'يظهر صغيراً تحت الاسم العربي. اتركه فارغاً لإخفائه.', validation: { length: { max: 40 } } }),
        title: fields.text({ label: 'المسمى المهني', validation: { isRequired: true, length: { min: 2, max: 60 } } }),
        bio: fields.text({ label: 'النبذة', description: 'ثلاثة أسطر تقريباً. تظهر في الافتتاحية.', multiline: true, validation: { isRequired: true, length: { max: 280 } } }),
        photo: fields.image({ label: 'الصورة الشخصية', description: 'تُقص تلقائياً داخل إطار القوس. يُفضل صورة طولية.', ...img('profile') }),
        photoAlt: fields.text({ label: 'وصف الصورة الشخصية', description: 'إلزامي. مثال: «صورة شخصية لعبدالرحمن مبتسماً».', validation: { isRequired: true, length: { min: 3, max: 160 } }, defaultValue: 'صورة شخصية' }),
        photoFocus: fields.select({
          label: 'موضع التركيز في الصورة عند القص',
          options: [
            { label: 'الأعلى (الوجه أعلى الصورة)', value: 'top' },
            { label: 'المنتصف', value: 'center' },
            { label: 'الأسفل', value: 'bottom' },
          ],
          defaultValue: 'top',
        }),
        available: fields.checkbox({ label: 'إظهار شارة «متاح للتعاون»', defaultValue: true }),
        availableText: fields.text({ label: 'نص الشارة', defaultValue: 'متاح للتعاون', validation: { length: { max: 30 } } }),
        aboutTitle: fields.text({ label: 'عنوان قسم «عنّي»', defaultValue: 'عنّي', validation: { length: { max: 50 } } }),
        about: fields.text({ label: 'نص «عنّي»', description: 'افصل بين الفقرات بسطر فارغ.', multiline: true, validation: { length: { max: 1600 } } }),
        aboutFacts: fields.array(
          fields.object({
            label: fields.text({ label: 'العنوان', validation: { isRequired: true, length: { max: 24 } } }),
            value: fields.text({ label: 'القيمة', validation: { isRequired: true, length: { max: 40 } } }),
          }),
          { label: 'معلومات سريعة بجانب «عنّي»', description: 'مثل: المدينة، اللغات.', itemLabel: (p) => p.fields.label.value || 'معلومة', validation: { length: { max: 6 } } },
        ),
      },
    }),

    home: singleton({
      label: 'الأقسام وترتيبها',
      path: 'src/content/settings/home',
      format: { data: 'yaml' },
      schema: {
        sections: fields.array(
          fields.object({
            section: fields.select({ label: 'القسم', options: SECTION_OPTIONS as any, defaultValue: 'about' }),
            visible: fields.checkbox({ label: 'ظاهر في الموقع', defaultValue: true }),
            title: fields.text({ label: 'عنوان مخصص (اختياري)', description: 'اتركه فارغاً للعنوان الافتراضي.', validation: { length: { max: 40 } } }),
          }),
          {
            label: 'أقسام الصفحة الرئيسية',
            description: 'اسحب لتغيير الترتيب. أزل علامة «ظاهر» لإخفاء القسم دون حذف محتواه. الافتتاحية تظهر دائماً في الأعلى.',
            itemLabel: (p) => {
              const opt = SECTION_OPTIONS.find((o) => o.value === p.fields.section.value);
              return `${opt?.label ?? p.fields.section.value}${p.fields.visible.value ? '' : ' (مخفي)'}`;
            },
          },
        ),
      },
    }),

    site: singleton({
      label: 'الإعدادات العامة',
      path: 'src/content/settings/site',
      format: { data: 'yaml' },
      schema: {
        title: fields.text({ label: 'عنوان الموقع', description: 'يظهر في تبويب المتصفح ونتائج البحث.', validation: { isRequired: true, length: { max: 60 } } }),
        description: fields.text({ label: 'وصف الموقع لمحركات البحث', multiline: true, validation: { isRequired: true, length: { min: 50, max: 160 } } }),
        url: fields.url({ label: 'رابط الموقع الرسمي', description: 'مثل https://example.com. يُستخدم في خريطة الموقع وروابط المشاركة.', validation: { isRequired: true } }),
        ogImage: fields.image({ label: 'صورة المشاركة في وسائل التواصل', description: 'يفضّل 1200×630. تُستخدم حين لا يكون للصفحة صورة خاصة.', ...img('site') }),
        ogImageAlt: fields.text({ label: 'وصف صورة المشاركة', validation: { isRequired: true, length: { min: 3, max: 160 } }, defaultValue: 'صورة الموقع' }),
        lang: fields.select({
          label: 'اللغة الافتراضية',
          options: [
            { label: 'العربية', value: 'ar' },
            { label: 'English', value: 'en' },
          ],
          defaultValue: 'ar',
        }),
        accent: fields.select({
          label: 'اللون الرئيسي',
          description: 'خيارات مختبرة للتباين في الوضعين الفاتح والداكن.',
          options: [
            { label: 'نيلي', value: 'indigo' },
            { label: 'فيروزي', value: 'teal' },
            { label: 'زيتي', value: 'olive' },
            { label: 'زعفراني', value: 'saffron' },
            { label: 'فحمي', value: 'graphite' },
          ],
          defaultValue: 'indigo',
        }),
        sampleNotice: fields.checkbox({ label: 'إظهار تنبيه «محتوى تجريبي»', description: 'أزل العلامة بعد استبدال الأمثلة ببياناتك.', defaultValue: true }),
      },
    }),

    experience: singleton({
      label: 'الخبرات',
      path: 'src/content/settings/experience',
      format: { data: 'yaml' },
      schema: {
        items: fields.array(
          fields.object({
            role: fields.text({ label: 'المسمى', validation: { isRequired: true, length: { max: 60 } } }),
            org: fields.text({ label: 'الجهة', validation: { isRequired: true, length: { max: 60 } } }),
            start: fields.text({ label: 'من', description: 'مثل: 2021 أو مارس 2021', validation: { isRequired: true, length: { max: 20 } } }),
            end: fields.text({ label: 'إلى', description: 'اتركه فارغاً إن كنت ما زلت فيها.', validation: { length: { max: 20 } } }),
            location: fields.text({ label: 'المدينة (اختياري)', validation: { length: { max: 40 } } }),
            summary: fields.text({ label: 'وصف مختصر (اختياري)', multiline: true, validation: { length: { max: 240 } } }),
            achievements: fields.array(fields.text({ label: 'إنجاز', validation: { isRequired: true, length: { max: 160 } } }), {
              label: 'الإنجازات',
              itemLabel: (p) => p.value || 'إنجاز',
              validation: { length: { max: 6 } },
            }),
          }),
          { label: 'الخبرات العملية', description: 'الأحدث أولاً. اسحب للترتيب.', itemLabel: (p) => `${p.fields.role.value || 'خبرة'}: ${p.fields.org.value}` },
        ),
      },
    }),

    education: singleton({
      label: 'التعليم والشهادات',
      path: 'src/content/settings/education',
      format: { data: 'yaml' },
      schema: {
        items: fields.array(
          fields.object({
            title: fields.text({ label: 'الدرجة أو الشهادة', validation: { isRequired: true, length: { max: 80 } } }),
            org: fields.text({ label: 'الجهة المانحة', validation: { isRequired: true, length: { max: 60 } } }),
            year: fields.text({ label: 'السنة', validation: { length: { max: 20 } } }),
            kind: fields.select({
              label: 'النوع',
              options: [
                { label: 'درجة علمية', value: 'degree' },
                { label: 'شهادة احترافية', value: 'cert' },
                { label: 'دورة', value: 'course' },
              ],
              defaultValue: 'degree',
            }),
            link: fields.url({ label: 'رابط التحقق (اختياري)' }),
          }),
          { label: 'القائمة', itemLabel: (p) => p.fields.title.value || 'عنصر' },
        ),
      },
    }),

    skills: singleton({
      label: 'المهارات',
      path: 'src/content/settings/skills',
      format: { data: 'yaml' },
      schema: {
        intro: fields.text({ label: 'سطر تعريفي (اختياري)', validation: { length: { max: 140 } } }),
        domains: fields.array(
          fields.object({
            name: fields.text({ label: 'المجال', validation: { isRequired: true, length: { max: 32 } } }),
            description: fields.text({ label: 'وصف قصير للمجال', validation: { length: { max: 120 } } }),
            skills: fields.array(
              fields.object({
                name: fields.text({ label: 'المهارة', validation: { isRequired: true, length: { max: 32 } } }),
                level: fields.integer({ label: 'المستوى من 1 إلى 5', defaultValue: 3, validation: { min: 1, max: 5, isRequired: true } }),
              }),
              { label: 'المهارات', itemLabel: (p) => `${p.fields.name.value || 'مهارة'} (${p.fields.level.value ?? '-'}/5)` },
            ),
          }),
          { label: 'المجالات', description: 'كل مجال يضيء مهاراته عند الوقوف عليه.', itemLabel: (p) => p.fields.name.value || 'مجال' },
        ),
      },
    }),

    stats: singleton({
      label: 'الأرقام والإنجازات',
      path: 'src/content/settings/stats',
      format: { data: 'yaml' },
      schema: {
        items: fields.array(
          fields.object({
            value: fields.integer({ label: 'الرقم', validation: { isRequired: true, min: 0 } }),
            prefix: fields.text({ label: 'قبل الرقم (اختياري)', description: 'مثل: +', validation: { length: { max: 3 } } }),
            suffix: fields.text({ label: 'بعد الرقم (اختياري)', description: 'مثل: ٪ أو k', validation: { length: { max: 4 } } }),
            label: fields.text({ label: 'الوصف', validation: { isRequired: true, length: { max: 40 } } }),
          }),
          { label: 'الأرقام', description: 'من 2 إلى 4 أرقام تعطي أفضل شكل.', itemLabel: (p) => `${p.fields.value.value ?? ''} ${p.fields.label.value}`, validation: { length: { max: 6 } } },
        ),
      },
    }),

    roadmap: singleton({
      label: 'خارطة الطريق',
      path: 'src/content/settings/roadmap',
      format: { data: 'yaml' },
      schema: {
        intro: fields.text({ label: 'سطر تعريفي (اختياري)', validation: { length: { max: 140 } } }),
        items: fields.array(
          fields.object({
            title: fields.text({ label: 'المرحلة', validation: { isRequired: true, length: { max: 60 } } }),
            description: fields.text({ label: 'الوصف', multiline: true, validation: { length: { max: 200 } } }),
            when: fields.text({ label: 'التوقيت', description: 'مثل: 2024 أو الربع الأول 2027', validation: { length: { max: 24 } } }),
            status: fields.select({
              label: 'الحالة',
              options: [
                { label: 'أنجزته', value: 'done' },
                { label: 'أعمل عليه الآن', value: 'now' },
                { label: 'أخطط له', value: 'next' },
              ],
              defaultValue: 'next',
            }),
          }),
          { label: 'المراحل', description: 'رتّبها زمنياً من الأقدم للأحدث.', itemLabel: (p) => p.fields.title.value || 'مرحلة' },
        ),
      },
    }),

    contact: singleton({
      label: 'الروابط وطرق التواصل',
      path: 'src/content/settings/contact',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'عنوان القسم', defaultValue: 'لنعمل معاً', validation: { length: { max: 50 } } }),
        intro: fields.text({ label: 'نص تمهيدي', multiline: true, validation: { length: { max: 240 } } }),
        email: fields.text({ label: 'البريد الإلكتروني', description: 'يظهر كنص قابل للنسخ.', validation: { length: { max: 80 } } }),
        formEnabled: fields.checkbox({ label: 'إظهار نموذج التواصل', description: 'يحتاج إعداد البريد في Cloudflare (موضّح في دليل النشر).', defaultValue: true }),
        links: fields.array(
          fields.object({
            platform: fields.select({
              label: 'المنصة',
              options: [
                { label: 'LinkedIn', value: 'linkedin' },
                { label: 'GitHub', value: 'github' },
                { label: 'X', value: 'x' },
                { label: 'Instagram', value: 'instagram' },
                { label: 'YouTube', value: 'youtube' },
                { label: 'Behance', value: 'behance' },
                { label: 'Dribbble', value: 'dribbble' },
                { label: 'Telegram', value: 'telegram' },
                { label: 'WhatsApp', value: 'whatsapp' },
                { label: 'آخر', value: 'other' },
              ],
              defaultValue: 'linkedin',
            }),
            label: fields.text({ label: 'الاسم الظاهر', validation: { isRequired: true, length: { max: 30 } } }),
            handle: fields.text({ label: 'المعرّف (اختياري)', description: 'مثل @name', validation: { length: { max: 40 } } }),
            url: fields.url({ label: 'الرابط', validation: { isRequired: true } }),
          }),
          { label: 'الحسابات', itemLabel: (p) => p.fields.label.value || 'رابط' },
        ),
      },
    }),
  },

  collections: {
    projects: collection({
      label: 'المشاريع',
      path: 'src/content/projects/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'year'],
      previewUrl: `${import.meta.env.PUBLIC_PREVIEW_BASE_URL || ''}/projects/{slug}/`,
      schema: {
        title: fields.slug({
          name: { label: 'اسم المشروع', validation: { isRequired: true, length: { max: 60 } } },
          slug: { label: 'الرابط المختصر', description: 'بالإنجليزية وبلا مسافات، مثل my-project. يُستخدم في رابط الصفحة.' },
        }),
        summary: fields.text({ label: 'وصف في سطر', description: 'يظهر على البطاقة.', multiline: true, validation: { isRequired: true, length: { max: 160 } } }),
        cover: fields.image({ label: 'صورة الغلاف', description: 'يفضّل أفقية 16:10.', ...img('projects'), validation: { isRequired: true } }),
        coverAlt: altField('وصف صورة الغلاف'),
        size: fields.select({
          label: 'الأهمية (حجم البطاقة)',
          options: [
            { label: 'رئيسي: بطاقة كبيرة', value: 'large' },
            { label: 'متوسط', value: 'medium' },
            { label: 'ثانوي: بطاقة صغيرة', value: 'small' },
          ],
          defaultValue: 'medium',
        }),
        order: fields.integer({ label: 'ترتيب العرض', description: 'الأصغر يظهر أولاً.', defaultValue: 10 }),
        year: fields.text({ label: 'السنة', validation: { length: { max: 12 } } }),
        role: fields.text({ label: 'دوري', validation: { length: { max: 80 } } }),
        client: fields.text({ label: 'الجهة أو العميل (اختياري)', validation: { length: { max: 60 } } }),
        link: fields.url({ label: 'رابط المشروع (اختياري)' }),
        repo: fields.url({ label: 'رابط الكود (اختياري)' }),
        tech: fields.array(fields.text({ label: 'تقنية', validation: { isRequired: true, length: { max: 24 } } }), {
          label: 'التقنيات',
          itemLabel: (p) => p.value || 'تقنية',
        }),
        problem: fields.text({ label: 'المشكلة', description: 'ما الذي كان يحتاج حلاً؟', multiline: true, validation: { length: { max: 600 } } }),
        results: fields.array(
          fields.object({
            value: fields.text({ label: 'الرقم', description: 'مثل: 40٪ أو 3x', validation: { isRequired: true, length: { max: 10 } } }),
            label: fields.text({ label: 'ماذا يعني', validation: { isRequired: true, length: { max: 60 } } }),
          }),
          { label: 'النتيجة بالأرقام', itemLabel: (p) => `${p.fields.value.value} ${p.fields.label.value}`, validation: { length: { max: 4 } } },
        ),
        gallery: fields.array(imageWithAlt('projects', 'صورة'), {
          label: 'معرض الصور',
          itemLabel: (p) => p.fields.alt.value || 'صورة',
        }),
        body: richText('ما بنيته (دراسة الحالة)', 'projects', 'التفاصيل الكاملة: الخطوات، القرارات، الصور، الكود.'),
      },
    }),

    articles: collection({
      label: 'المقالات والشروحات',
      path: 'src/content/articles/*',
      slugField: 'title',
      format: { contentField: 'body' },
      entryLayout: 'content',
      columns: ['title', 'date'],
      previewUrl: `${import.meta.env.PUBLIC_PREVIEW_BASE_URL || ''}/writing/{slug}/`,
      schema: {
        title: fields.slug({
          name: { label: 'العنوان', validation: { isRequired: true, length: { max: 90 } } },
          slug: { label: 'الرابط المختصر', description: 'بالإنجليزية وبلا مسافات.' },
        }),
        excerpt: fields.text({ label: 'ملخص', description: 'يظهر في القائمة ونتائج البحث.', multiline: true, validation: { isRequired: true, length: { max: 200 } } }),
        date: fields.date({ label: 'تاريخ النشر', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        draft: fields.checkbox({ label: 'مسودة (لا تُنشر)', defaultValue: false }),
        cover: fields.image({ label: 'صورة الغلاف (اختياري)', ...img('articles') }),
        coverAlt: fields.text({ label: 'وصف صورة الغلاف', description: 'إلزامي إن أضفت صورة.', validation: { length: { max: 160 } } }),
        tags: fields.array(fields.text({ label: 'وسم', validation: { isRequired: true, length: { max: 24 } } }), {
          label: 'الوسوم',
          itemLabel: (p) => p.value || 'وسم',
        }),
        body: richText('نص المقال', 'articles'),
      },
    }),
  },
});
