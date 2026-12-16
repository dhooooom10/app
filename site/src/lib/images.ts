import type { ImageMetadata } from 'astro';

/**
 * كل صور اللوحة تُحفظ تحت src/assets/images. نحوّل المسار النصي المخزّن
 * إلى صورة يعالجها Astro (ضغط، WebP/AVIF، أحجام متعددة) أثناء البناء.
 */
const all = import.meta.glob<{ default: ImageMetadata }>('/src/assets/images/**/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,heic}', { eager: true });

const byKey = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(all)) {
  byKey.set(path.split('/assets/images/')[1]!.toLowerCase(), mod.default);
}

export function resolveImage(path: string | null | undefined): ImageMetadata | null {
  if (!path) return null;
  const key = path.split('assets/images/')[1];
  if (!key) return null;
  return byKey.get(decodeURIComponent(key).toLowerCase()) ?? null;
}
