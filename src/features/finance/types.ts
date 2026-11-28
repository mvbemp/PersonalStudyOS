// MENING MOLIYAM — ma'lumot turlari va kategoriyalar.

import type { IconName } from '@/constants/modules';
import type { Tone } from '@/theme/palette';

export type TransactionType = 'daromad' | 'xarajat';

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number; // so'mda, doim musbat son
  category: string; // kategoriya kaliti, masalan "ovqat"
  date: string; // "2026-11-28"
  note: string;
  createdAt: number;
};

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>;

export type Category = {
  key: string;
  label: string;
  icon: IconName;
  tone: Tone; // rang ohangi — haqiqiy rang rejimga qarab olinadi
};

export const EXPENSE_CATEGORIES: Category[] = [
  { key: 'ovqat', label: 'Ovqat', icon: 'fast-food-outline', tone: 'amber' },
  { key: 'transport', label: 'Transport', icon: 'bus-outline', tone: 'cyan' },
  { key: 'oqish', label: 'O‘qish', icon: 'book-outline', tone: 'blue' },
  { key: 'ijara', label: 'Ijara', icon: 'home-outline', tone: 'violet' },
  { key: 'aloqa', label: 'Aloqa', icon: 'phone-portrait-outline', tone: 'green' },
  { key: 'kiyim', label: 'Kiyim', icon: 'shirt-outline', tone: 'pink' },
  { key: 'dam', label: 'Dam olish', icon: 'game-controller-outline', tone: 'lime' },
  { key: 'boshqa', label: 'Boshqa', icon: 'ellipsis-horizontal-circle-outline', tone: 'textMuted' },
];

export const INCOME_CATEGORIES: Category[] = [
  { key: 'stipendiya', label: 'Stipendiya', icon: 'school-outline', tone: 'blue' },
  { key: 'ish', label: 'Ish haqi', icon: 'briefcase-outline', tone: 'green' },
  { key: 'oila', label: 'Oiladan', icon: 'heart-outline', tone: 'pink' },
  { key: 'boshqa_d', label: 'Boshqa', icon: 'ellipsis-horizontal-circle-outline', tone: 'textMuted' },
];

const ALL = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
const FALLBACK = EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];

export function getCategory(key: string): Category {
  return ALL.find((c) => c.key === key) ?? FALLBACK;
}

export function categoriesFor(type: TransactionType): Category[] {
  return type === 'xarajat' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
}
