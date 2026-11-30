import { getCollection, getEntry } from 'astro:content';

async function single<T>(name: any): Promise<T> {
  const e = await getEntry(name, name);
  return (e?.data ?? {}) as T;
}

export const getProfile = () => single<any>('profile');
export const getSite = () => single<any>('site');
export const getHome = () => single<any>('home');
export const getExperience = () => single<any>('experience');
export const getEducation = () => single<any>('education');
export const getSkills = () => single<any>('skills');
export const getStats = () => single<any>('stats');
export const getRoadmap = () => single<any>('roadmap');
export const getContact = () => single<any>('contact');

export async function getProjects() {
  const all = await getCollection('projects');
  return all.filter((p) => p.data.title).sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title, 'ar'));
}

export async function getArticles() {
  const all = await getCollection('articles');
  return all.filter((a) => a.data.title && !a.data.draft).sort((a, b) => +b.data.date - +a.data.date);
}

export const ACCENTS = {
  indigo: { light: '#2A3FD1', dark: '#8C9BFF', label: 'نيلي' },
  teal: { light: '#0B6E68', dark: '#5ED1C5', label: 'فيروزي' },
  olive: { light: '#3B6A2C', dark: '#9DCC7F', label: 'زيتي' },
  saffron: { light: '#8F5400', dark: '#F2B65A', label: 'زعفراني' },
  graphite: { light: '#2B2F36', dark: '#D7DAD4', label: 'فحمي' },
} as const;

export const SECTION_TITLES: Record<string, string> = {
  stats: 'بالأرقام',
  about: 'عنّي',
  experience: 'الخبرات',
  education: 'التعليم والشهادات',
  skills: 'المهارات',
  projects: 'المشاريع',
  roadmap: 'خارطة الطريق',
  articles: 'المقالات والشروحات',
  contact: 'تواصل',
};
