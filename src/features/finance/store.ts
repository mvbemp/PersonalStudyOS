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
import { DEFAULT_WALLET_ID, type Budget, type Debt, type MonthAnalysis, type RecurringRule, type SavingsGoal, type Transaction, type TransactionInput, type Transfer, type Wallet, type WalletKind } from './types';
import { validateTransfer } from './wallets';

export const DEFAULT_BUDGET: Budget = { monthlyLimit: null, categoryLimits: {}, warnAt: 0.8 };
export const DEFAULT_WALLET: Wallet = { id: DEFAULT_WALLET_ID, name: 'Asosiy hamyon', kind: 'naqd', initialBalance: 0, archived: false, createdAt: 0 };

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
  // v2 → v3 (Smart Finance Pro): hamyonlar va o'tkazmalar. Mavjud yozuvlar «Asosiy hamyon»ga tegishli
  // (walletId yo'q = asosiy), shuning uchun umumiy qoldiq va hisobotlar o'zgarmaydi.
  3: (s) => ({ ...s, wallets: [DEFAULT_WALLET], transfers: [] }),
};

type FinanceState = {
  transactions: Transaction[];
  budget: Budget;
  goals: SavingsGoal[];
  debts: Debt[];
  recurring: RecurringRule[];
  aiConsent: boolean; // moliyaviy ma'lumotlarni AI ga yuborishga alohida ruxsat
  analyses: Record<string, MonthAnalysis>; // AI oylik tahlili (oy → natija), qayta so'ralmasligi uchun
  wallets: Wallet[]; // v3
  transfers: Transfer[]; // v3

  addWallet: (w: { name: string; kind: WalletKind; initialBalance: number }) => string | null;
  updateWallet: (id: string, patch: Partial<Pick<Wallet, 'name' | 'kind' | 'initialBalance' | 'archived'>>) => void;
  deleteWallet: (id: string) => boolean; // yozuvi yoki o'tkazmasi bor hamyon o'chirilmaydi (arxivlanadi)
  addTransfer: (t: Omit<Transfer, 'id' | 'createdAt'>) => string | null;
  deleteTransfer: (id: string) => void;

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
    (set, get) => ({
      transactions: [],
      wallets: [DEFAULT_WALLET],
      transfers: [],

      addWallet: ({ name, kind, initialBalance }) => {
        const n = name.replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!n || !Number.isSafeInteger(initialBalance) || Math.abs(initialBalance) > 1e12) return null;
        if (get().wallets.some((w) => !w.archived && w.name.toLowerCase() === n.toLowerCase())) return null;
        const id = createId();
        set((s) => ({ wallets: [...s.wallets, { id, name: n, kind, initialBalance, archived: false, createdAt: Date.now() }] }));
        return id;
      },
      updateWallet: (id, patch) => set((s) => ({ wallets: s.wallets.map((w) => (w.id === id ? { ...w, ...patch, name: (patch.name ?? w.name).trim().slice(0, 40) || w.name } : w)) })),
      deleteWallet: (id) => {
        const s = get();
        if (id === DEFAULT_WALLET_ID) return false;
        const used = s.transactions.some((t) => t.walletId === id) || s.transfers.some((t) => t.from === id || t.to === id);
        if (used) return false;
        set({ wallets: s.wallets.filter((w) => w.id !== id) });
        return true;
      },
      addTransfer: (t) => {
        if (validateTransfer(t, get().wallets)) return null;
        const id = createId();
        set((s) => ({ transfers: [...s.transfers, { ...t, note: t.note.trim().slice(0, 200), id, createdAt: Date.now() }] }));
        return id;
      },
      deleteTransfer: (id) => set((s) => ({ transfers: s.transfers.filter((t) => t.id !== id) })),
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
      clearAll: () => set({ transactions: [], goals: [], debts: [], recurring: [], budget: DEFAULT_BUDGET, analyses: {}, wallets: [DEFAULT_WALLET], transfers: [] }),
    }),
    persistOptions<FinanceState>({ name: STORAGE_KEYS.finance, version: 3, migrations: FINANCE_MIGRATIONS }),
  ),
);

export function useTransaction(id: string | undefined): Transaction | undefined {
  return useFinanceStore((s) => (id ? s.transactions.find((t) => t.id === id) : undefined));
}
