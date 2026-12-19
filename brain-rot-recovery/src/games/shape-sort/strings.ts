import type { BaseGameStrings } from '../types';
import type { Category, Dim } from './engine';

export interface ShapeSortStrings extends BaseGameStrings {
  sortBy: (dim: string) => string;
  newRule: string;
  dims: Record<Dim, string>;
  categories: Record<Category, string>;
}

export const strings: { en: ShapeSortStrings; ar: ShapeSortStrings } = {
  en: {
    name: 'Shape Classification',
    tagline: 'Sort fast — and switch rules',
    rule: 'Put each shape in the bin that matches the current rule; watch for rule changes.',
    sortBy: (dim) => `Sort by ${dim}`,
    newRule: 'New rule',
    dims: { color: 'colour', shape: 'shape', fill: 'fill' },
    categories: { blue: 'Blue', orange: 'Orange', round: 'Round', angular: 'Angular', solid: 'Solid', outline: 'Outline' },
  },
  ar: {
    name: 'تصنيف الأشكال',
    tagline: 'صنّف بسرعة وانتبه لتغيّر القاعدة',
    rule: 'ضع كل شكل في الخانة التي تطابق القاعدة الحالية، وانتبه عند تغيّر القاعدة.',
    sortBy: (dim) => `صنّف حسب ${dim}`,
    newRule: 'قاعدة جديدة',
    dims: { color: 'اللون', shape: 'الشكل', fill: 'التعبئة' },
    categories: { blue: 'أزرق', orange: 'برتقالي', round: 'دائري', angular: 'بزوايا', solid: 'مصمت', outline: 'مفرّغ' },
  },
};
