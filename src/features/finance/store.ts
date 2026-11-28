// MENING MOLIYAM STORE (Smart Finance 2.0) — yozuvlar, byudjet, jamg'arma, qarzlar,
// takrorlanuvchi to'lovlar va AI ruxsati.
//
// v1 → v2 migratsiyasi: mavjud yozuvlar O'ZGARISHSIZ qoladi, faqat yangi bo'limlar qo'shiladi.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { isValidAmount } from '@/lib/money';
import { persistOptions, type Migrations } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { Budget, Debt, MonthAnalysis, RecurringRule, SavingsGoal, Transaction, TransactionInput } from './types';

export const DEFAULT_BUDGET: Budget = { monthlyLimit: null, categoryLimits: {}, warnAt: 0.8 };

export const FINANCE_MIGRATIONS: Migrations = {
  2: (s) => ({
    ...s,
    transactions: Array.isArray(s.transactions) ? s.transactions : [],
    budget: DEFAULT_BUDGET,
    goals: [],
    debts: [],
    recurring: [],
    aiConsent: false,
    analyses: {},
  }),
};

type FinanceState = {
  transactions: Transaction[];
  budget: Budget;
  goals: SavingsGoal[];
  debts: Debt[];
  recurring: RecurringRule[];
  aiConsent: boolean; // moliyaviy ma'lumotlarni AI ga yuborishga alohida ruxsat
  analyses: Record<string, MonthAnalysis>; // AI oylik tahlili (oy → natija), qayta so'ralmasligi uchun

  addTransaction: (input: TransactionInput) => string;
  addTransactions: (inputs: TransactionInput[]) => string[];
  updateTransaction: (id: string, input: TransactionInput) => void;
  deleteTransaction: (id: string) => void;

  setBudget: (patch: Partial<Budget>) => void;
  setCategoryLimit: (category: string, limit: number | null) => void;

  addGoal: (g: Pick<SavingsGoal, 'title' | 'target' | 'deadline'>) => string;
  updateGoal: (id: string, g: Pick<SavingsGoal, 'title' | 'target' | 'deadline'>) => void;
  contribute: (goalId: string, amount: number, date: string) => void; // manfiy — qaytarib olish
  deleteGoal: (id: string) => void;

  addDebt: (d: Omit<Debt, 'id' | 'createdAt' | 'payments'>) => string;
  updateDebt: (id: string, d: Omit<Debt, 'id' | 'createdAt' | 'payments'>) => void;
  addDebtPayment: (debtId: string, amount: number, date: string) => void;
  deleteDebtPayment: (debtId: string, paymentId: string) => void;
  deleteDebt: (id: string) => void;

  addRecurring: (r: Omit<RecurringRule, 'id' | 'createdAt' | 'active'>) => string;
  updateRecurring: (id: string, patch: Partial<Omit<RecurringRule, 'id' | 'createdAt'>>) => void;
  deleteRecurring: (id: string) => void;

  setAiConsent: (v: boolean) => void;
  saveAnalysis: (month: string, a: MonthAnalysis) => void;
  clearAll: () => void;
};

// Pul summasi doim butun, musbat va chegarada bo'lishi shart — aks holda saqlanmaydi
function checked(input: TransactionInput): TransactionInput {
  if (!isValidAmount(input.amount)) throw new Error(`Noto‘g‘ri summa: ${input.amount}`);
  return { ...input, note: input.note.trim() };
}

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set) => ({
      transactions: [],
      budget: DEFAULT_BUDGET,
      goals: [],
      debts: [],
      recurring: [],
      aiConsent: false,
      analyses: {},

      addTransaction: (input) => {
        const id = createId();
        const tx = { ...checked(input), id, createdAt: Date.now() };
        set((s) => ({ transactions: [...s.transactions, tx] }));
        return id;
      },
      addTransactions: (inputs) => {
        const txs = inputs.map((input) => ({ ...checked(input), id: createId(), createdAt: Date.now() }));
        set((s) => ({ transactions: [...s.transactions, ...txs] }));
        return txs.map((t) => t.id);
      },
      updateTransaction: (id, input) => {
        const safe = checked(input);
        set((s) => ({ transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...safe } : t)) }));
      },
      deleteTransaction: (id) => set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) })),

      setBudget: (patch) => set((s) => ({ budget: { ...s.budget, ...patch } })),
      setCategoryLimit: (category, limit) =>
        set((s) => {
          const categoryLimits = { ...s.budget.categoryLimits };
          if (limit && isValidAmount(limit)) categoryLimits[category] = limit;
          else delete categoryLimits[category];
          return { budget: { ...s.budget, categoryLimits } };
        }),

      addGoal: (g) => {
        const id = createId();
        set((s) => ({ goals: [...s.goals, { ...g, id, contributions: [], createdAt: Date.now() }] }));
        return id;
      },
      updateGoal: (id, g) => set((s) => ({ goals: s.goals.map((x) => (x.id === id ? { ...x, ...g } : x)) })),
      contribute: (goalId, amount, date) => {
        if (!Number.isSafeInteger(amount) || amount === 0) return;
        set((s) => ({ goals: s.goals.map((g) => (g.id === goalId ? { ...g, contributions: [...g.contributions, { id: createId(), amount, date }] } : g)) }));
      },
      deleteGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),

      addDebt: (d) => {
        const id = createId();
        set((s) => ({ debts: [...s.debts, { ...d, id, payments: [], createdAt: Date.now() }] }));
        return id;
      },
      updateDebt: (id, d) => set((s) => ({ debts: s.debts.map((x) => (x.id === id ? { ...x, ...d } : x)) })),
      addDebtPayment: (debtId, amount, date) => {
        if (!isValidAmount(amount)) return;
        set((s) => ({ debts: s.debts.map((d) => (d.id === debtId ? { ...d, payments: [...d.payments, { id: createId(), amount, date }] } : d)) }));
      },
      deleteDebtPayment: (debtId, paymentId) =>
        set((s) => ({ debts: s.debts.map((d) => (d.id === debtId ? { ...d, payments: d.payments.filter((p) => p.id !== paymentId) } : d)) })),
      deleteDebt: (id) => set((s) => ({ debts: s.debts.filter((d) => d.id !== id) })),

      addRecurring: (r) => {
        const id = createId();
        set((s) => ({ recurring: [...s.recurring, { ...r, id, active: true, createdAt: Date.now() }] }));
        return id;
      },
      updateRecurring: (id, patch) => set((s) => ({ recurring: s.recurring.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
      deleteRecurring: (id) => set((s) => ({ recurring: s.recurring.filter((r) => r.id !== id) })),

      setAiConsent: (aiConsent) => set({ aiConsent }),
      saveAnalysis: (month, a) => set((s) => ({ analyses: { ...s.analyses, [month]: a } })),
      clearAll: () => set({ transactions: [], goals: [], debts: [], recurring: [], budget: DEFAULT_BUDGET, analyses: {} }),
    }),
    persistOptions<FinanceState>({ name: STORAGE_KEYS.finance, version: 2, migrations: FINANCE_MIGRATIONS }),
  ),
);

export function useTransaction(id: string | undefined): Transaction | undefined {
  return useFinanceStore((s) => (id ? s.transactions.find((t) => t.id === id) : undefined));
}
