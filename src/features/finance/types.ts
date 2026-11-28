// MENING MOLIYAM — ma'lumot turlari va kategoriyalar.

import type { IconName } from '@/constants/modules';
import { colors } from '@/constants/theme';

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
  color: string;
};

export const EXPENSE_CATEGORIES: Category[] = [
  { key: 'ovqat', label: 'Ovqat', icon: 'fast-food-outline', color: colors.amber },
  { key: 'transport', label: 'Transport', icon: 'bus-outline', color: colors.cyan },
  { key: 'oqish', label: 'O‘qish', icon: 'book-outline', color: colors.blue },
  { key: 'ijara', label: 'Ijara', icon: 'home-outline', color: colors.violet },
  { key: 'aloqa', label: 'Aloqa', icon: 'phone-portrait-outline', color: colors.green },
  { key: 'kiyim', label: 'Kiyim', icon: 'shirt-outline', color: colors.pink },
  { key: 'dam', label: 'Dam olish', icon: 'game-controller-outline', color: '#A3E635' },
  { key: 'boshqa', label: 'Boshqa', icon: 'ellipsis-horizontal-circle-outline', color: colors.textMuted },
];

export const INCOME_CATEGORIES: Category[] = [
  { key: 'stipendiya', label: 'Stipendiya', icon: 'school-outline', color: colors.blue },
  { key: 'ish', label: 'Ish haqi', icon: 'briefcase-outline', color: colors.green },
  { key: 'oila', label: 'Oiladan', icon: 'heart-outline', color: colors.pink },
  { key: 'boshqa_d', label: 'Boshqa', icon: 'ellipsis-horizontal-circle-outline', color: colors.textMuted },
];

const ALL = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
const FALLBACK = EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];

export function getCategory(key: string): Category {
  return ALL.find((c) => c.key === key) ?? FALLBACK;
}

export function categoriesFor(type: TransactionType): Category[] {
  return type === 'xarajat' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
}
