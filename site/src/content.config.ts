import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * المخططات متسامحة عن قصد: أي حقل اختياري يُترك فارغاً لا يكسر البناء،
 * والقسم الذي لا محتوى له يختفي من الصفحة.
 */
const str = z.string().nullish().transform((v) => (v ?? '').trim());
const img = z.string().nullish().transform((v) => v || null);
const list = <T extends z.ZodType>(t: T) => z.array(t).nullish().transform((v) => v ?? []);

const single = (name: string, schema: z.ZodType) =>
  defineCollection({ loader: glob({ pattern: `${name}.yaml`, base: './src/content/settings' }), schema });

const profile = single(
  'profile',
  z.object({
    nameAr: str,
    nameEn: str,
    title: str,
    bio: str,
    photo: img,
    photoAlt: str,
    photoFocus: z.enum(['top', 'center', 'bottom']).nullish().transform((v) => v ?? 'top'),
    available: z.boolean().nullish().transform((v) => !!v),
    availableText: str,
    aboutTitle: str,
    about: str,
    aboutFacts: list(z.object({ label: str, value: str })),
  }),
);

const SECTIONS = ['stats', 'about', 'experience', 'education', 'skills', 'projects', 'roadmap', 'articles', 'contact'] as const;
const home = single(
  'home',
  z.object({
    sections: list(z.object({ section: z.enum(SECTIONS), visible: z.boolean().nullish().transform((v) => v !== false), title: str })),
  }),
);

const site = single(
  'site',
  z.object({
    title: str,
    description: str,
    url: str,
    ogImage: img,
    ogImageAlt: str,
    lang: z.enum(['ar', 'en']).nullish().transform((v) => v ?? 'ar'),
    accent: z.enum(['indigo', 'teal', 'olive', 'saffron', 'graphite']).nullish().transform((v) => v ?? 'indigo'),
    sampleNotice: z.boolean().nullish().transform((v) => !!v),
  }),
);

const experience = single(
  'experience',
  z.object({
    items: list(
      z.object({ role: str, org: str, start: str, end: str, location: str, summary: str, achievements: list(z.string().nullish().transform((v) => v ?? '')) }),
    ),
  }),
);

const education = single(
  'education',
  z.object({ items: list(z.object({ title: str, org: str, year: str, kind: z.enum(['degree', 'cert', 'course']).nullish().transform((v) => v ?? 'degree'), link: str })) }),
);

const skills = single(
  'skills',
  z.object({
    intro: str,
    domains: list(z.object({ name: str, description: str, skills: list(z.object({ name: str, level: z.number().int().min(1).max(5).nullish().transform((v) => v ?? 3) })) })),
  }),
);

const stats = single('stats', z.object({ items: list(z.object({ value: z.number().nullish().transform((v) => v ?? 0), prefix: str, suffix: str, label: str })) }));

const roadmap = single(
  'roadmap',
  z.object({ intro: str, items: list(z.object({ title: str, description: str, when: str, status: z.enum(['done', 'now', 'next']).nullish().transform((v) => v ?? 'next') })) }),
);

const contact = single(
  'contact',
  z.object({
    heading: str,
    intro: str,
    email: str,
    formEnabled: z.boolean().nullish().transform((v) => !!v),
    links: list(z.object({ platform: str, label: str, handle: str, url: str })),
  }),
);

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/projects' }),
  schema: z.object({
    title: str,
    summary: str,
    cover: img,
    coverAlt: str,
    size: z.enum(['large', 'medium', 'small']).nullish().transform((v) => v ?? 'medium'),
    order: z.number().nullish().transform((v) => v ?? 10),
    year: str,
    role: str,
    client: str,
    link: str,
    repo: str,
    tech: list(z.string()),
    problem: str,
    results: list(z.object({ value: str, label: str })),
    gallery: list(z.object({ image: img, alt: str })),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/articles' }),
  schema: z.object({
    title: str,
    excerpt: str,
    date: z.coerce.date().nullish().transform((v) => v ?? new Date(0)),
    draft: z.boolean().nullish().transform((v) => !!v),
    cover: img,
    coverAlt: str,
    tags: list(z.string()),
  }),
});

export const collections = { profile, home, site, experience, education, skills, stats, roadmap, contact, projects, articles };
