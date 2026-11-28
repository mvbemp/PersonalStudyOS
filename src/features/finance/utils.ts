// MENING MOLIYAM — hisob-kitoblar: balans, oylik yig'indi, kategoriyalar bo'yicha.

import { getCategory, type Category, type Transaction } from './types';

// Umumiy balans = barcha daromadlar − barcha xarajatlar
export function getBalance(list: Transaction[]): number {
  return list.reduce((sum, t) => sum + (t.type === 'daromad' ? t.amount : -t.amount), 0);
}

// "2026-11" — oy kaliti
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function filterByMonth(list: Transaction[], key: string): Transaction[] {
  return list.filter((t) => t.date.startsWith(key));
}

export function sumByType(list: Transaction[]) {
  let income = 0;
  let expense = 0;
  for (const t of list) {
    if (t.type === 'daromad') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense };
}

// Xarajatlarni kategoriya bo'yicha yig'ib, kattasidan kichigiga tartiblaydi
export function expensesByCategory(list: Transaction[]): { category: Category; total: number }[] {
  const totals = new Map<string, number>();
  for (const t of list) {
    if (t.type !== 'xarajat') continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  }
  return [...totals.entries()]
    .map(([key, total]) => ({ category: getCategory(key), total }))
    .sort((a, b) => b.total - a.total);
}

// Sana bo'yicha guruhlash (eng yangisi tepada)
export function groupByDate(list: Transaction[]): { date: string; items: Transaction[] }[] {
  const sorted = [...list].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  );
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const t of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }
  return groups;
}
