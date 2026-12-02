// MENING MOLIYAM — ma'lumot turlari va kategoriyalar.

import type { IconName } from '@/constants/modules';
import type { Tone } from '@/theme/palette';

export type TransactionType = 'daromad' | 'xarajat';

// Asosiy valyuta — O'zbekiston so'mi. Summalar BUTUN so'mda saqlanadi (tiyinsiz):
// kasr sonlardagi yaxlitlash xatolari bo'lmaydi, 9 000 000 000 000 000 gacha aniq.
export const CURRENCY = { code: 'UZS', symbol: 'so‘m' } as const;

export type TransactionSource = 'qolda' | 'ai' | 'chek' | 'takroriy';

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number; // so'mda, doim musbat BUTUN son
  category: string; // kategoriya kaliti, masalan "ovqat"
  date: string; // "2026-11-28"
  note: string;
  createdAt: number;
  source?: TransactionSource; // kim/qanday yaratgan (v2)
  recurringId?: string; // takrorlanuvchi qoidadan yaratilgan bo'lsa (v2)
  receiptKey?: string; // chekdan — takrorni aniqlash uchun (v2)
  walletId?: string; // qaysi hamyon/hisob (v3); yo'q — «Asosiy hamyon»
};

// ---------- Smart Finance Pro (v3): hamyonlar va o'tkazmalar ----------

export const WALLET_KINDS = [
  { value: 'naqd', label: 'Naqd pul', icon: 'cash-outline' },
  { value: 'karta', label: 'Bank kartasi', icon: 'card-outline' },
  { value: 'jamgarma', label: 'Jamg‘arma hisobi', icon: 'wallet-outline' },
  { value: 'boshqa', label: 'Boshqa', icon: 'ellipsis-horizontal-circle-outline' },
] as const;
export type WalletKind = (typeof WALLET_KINDS)[number]['value'];

// Bank hisobiga ulanilmaydi, karta raqami/parol saqlanmaydi — faqat nom va boshlang'ich qoldiq
export type Wallet = { id: string; name: string; kind: WalletKind; initialBalance: number; archived: boolean; createdAt: number };

export const DEFAULT_WALLET_ID = 'asosiy';

// Hisoblar orasidagi o'tkazma — daromad ham, xarajat ham EMAS (umumiy hisobotlarga kirmaydi)
export type Transfer = { id: string; from: string; to: string; amount: number; date: string; note: string; createdAt: number };

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt'>;

// ---------- Smart Finance 2.0 ----------

export type Budget = {
  monthlyLimit: number | null; // oylik umumiy xarajat chegarasi
  categoryLimits: Record<string, number>; // kategoriya → oylik limit
  warnAt: number; // 0.8 — limitning 80% ida ogohlantirish
};

export type GoalContribution = { id: string; amount: number; date: string }; // manfiy — maqsaddan qaytarib olindi
export type SavingsGoal = {
  id: string;
  title: string;
  target: number;
  deadline: string | null;
  contributions: GoalContribution[];
  createdAt: number;
};

export type DebtDirection = 'oldim' | 'berdim'; // oldim — men qarzdorman; berdim — menga qaytarishadi
export type DebtPayment = { id: string; amount: number; date: string };
export type Debt = {
  id: string;
  direction: DebtDirection;
  person: string;
  amount: number;
  date: string;
  dueDate: string | null;
  note: string;
  payments: DebtPayment[];
  createdAt: number;
};

export const FREQUENCIES = [
  { value: 'kunlik', label: 'Har kuni' },
  { value: 'haftalik', label: 'Har hafta' },
  { value: 'oylik', label: 'Har oy' },
  { value: 'yillik', label: 'Har yil' },
] as const;
export type Frequency = (typeof FREQUENCIES)[number]['value'];

export type RecurringRule = {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  frequency: Frequency;
  startDate: string; // birinchi to'lov sanasi
  endDate: string | null;
  active: boolean;
  createdAt: number;
};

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

export type MonthAnalysis = {
  summary: string;
  insights: { title: string; text: string }[];
  recommendations: { title: string; text: string; saving: number | null }[];
  at: number;
};
