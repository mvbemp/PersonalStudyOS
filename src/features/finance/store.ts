// MENING MOLIYAM STORE — daromad va xarajatlar ro'yxati.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { Transaction, TransactionInput } from './types';

type FinanceState = {
  transactions: Transaction[];
  addTransaction: (input: TransactionInput) => string;
  updateTransaction: (id: string, input: TransactionInput) => void;
  deleteTransaction: (id: string) => void;
  clearAll: () => void;
};

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set) => ({
      transactions: [],
      addTransaction: (input) => {
        const id = createId();
        set((s) => ({ transactions: [...s.transactions, { ...input, id, createdAt: Date.now() }] }));
        return id;
      },
      updateTransaction: (id, input) =>
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...input } : t)),
        })),
      deleteTransaction: (id) =>
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) })),
      clearAll: () => set({ transactions: [] }),
    }),
    persistOptions<FinanceState>({ name: STORAGE_KEYS.finance, version: 1 }),
  ),
);

export function useTransaction(id: string | undefined): Transaction | undefined {
  return useFinanceStore((s) => (id ? s.transactions.find((t) => t.id === id) : undefined));
}
