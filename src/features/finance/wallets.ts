// HAMYONLAR, O'TKAZMALAR, OBUNALAR VA PROGNOZ — sof funksiyalar (testlanadi).
//
//  • Hamyon qoldig'i = boshlang'ich qoldiq + daromad − xarajat ± o'tkazmalar.
//  • O'tkazma daromad/xarajatga KIRMAYDI: umumiy qoldiq o'zgarmaydi, hisobotlar ikki marta sanamaydi.
//  • Prognoz — TAXMIN: shu oydagi o'rtacha kunlik (takroriy bo'lmagan) xarajat + qolgan takroriy to'lovlar.

import { addDaysISO, daysBetween, fromISODate } from '@/lib/dates';
import { occurrences } from './analytics';
import { DEFAULT_WALLET_ID, type RecurringRule, type Transaction, type Transfer, type Wallet } from './types';

export const walletOf = (t: Pick<Transaction, 'walletId'>) => t.walletId ?? DEFAULT_WALLET_ID;

export function walletBalances(wallets: Wallet[], transactions: Transaction[], transfers: Transfer[]): Map<string, number> {
  const m = new Map<string, number>(wallets.map((w) => [w.id, w.initialBalance]));
  const add = (id: string, v: number) => m.set(id, (m.get(id) ?? 0) + v);
  for (const t of transactions) add(walletOf(t), t.type === 'daromad' ? t.amount : -t.amount);
  for (const tr of transfers) {
    add(tr.from, -tr.amount);
    add(tr.to, tr.amount);
  }
  return m;
}

export function totalBalance(wallets: Wallet[], transactions: Transaction[], transfers: Transfer[]): number {
  let n = 0;
  for (const v of walletBalances(wallets, transactions, transfers).values()) n += v;
  return n;
}

export function validateTransfer(t: Pick<Transfer, 'from' | 'to' | 'amount'>, wallets: Wallet[]): string | null {
  if (t.from === t.to) return 'Bir hamyondan o‘ziga o‘tkazib bo‘lmaydi';
  if (!wallets.some((w) => w.id === t.from) || !wallets.some((w) => w.id === t.to)) return 'Hamyon topilmadi';
  if (!Number.isInteger(t.amount) || t.amount <= 0 || t.amount > 1e12) return 'Summani to‘g‘ri kiriting';
  return null;
}

// ---------- Obunalar (takroriy xarajatlar) ----------

const PER_MONTH: Record<RecurringRule['frequency'], number> = { kunlik: 30.44, haftalik: 4.35, oylik: 1, yillik: 1 / 12 };

export function subscriptionSummary(rules: RecurringRule[], today: string): { items: { rule: RecurringRule; monthly: number; next: string | null }[]; monthly: number; yearly: number } {
  const items = rules
    .filter((r) => r.active && r.type === 'xarajat' && (!r.endDate || r.endDate >= today))
    .map((rule) => {
      const next = occurrences(rule, today, addDaysISO(400, fromISODate(today)), 1)[0] ?? null;
      return { rule, monthly: Math.round(rule.amount * PER_MONTH[rule.frequency]), next };
    })
    .sort((a, b) => b.monthly - a.monthly);
  const monthly = items.reduce((n, i) => n + i.monthly, 0);
  return { items, monthly, yearly: Math.round(monthly * 12) };
}

// ---------- Prognoz ----------

export type MonthForecast = {
  spent: number; // shu oyda hozirgacha xarajat
  income: number;
  dailyAvg: number; // takroriy bo'lmagan xarajatlar o'rtachasi
  upcomingRecurring: number; // oy oxirigacha qolgan takroriy xarajatlar
  upcomingIncome: number; // oy oxirigacha qolgan takroriy daromadlar
  projectedExpense: number;
  projectedIncome: number;
  projectedNet: number;
  daysLeft: number;
  confidence: 'past' | 'o‘rta' | 'yaxshi'; // ma'lumot qancha ko'p bo'lsa — shuncha ishonchli
};

export function forecastMonth(transactions: Transaction[], rules: RecurringRule[], today: string): MonthForecast {
  const month = today.slice(0, 7);
  const first = `${month}-01`;
  const d = fromISODate(today);
  const last = addDaysISO(-1, new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const daysPassed = daysBetween(first, today) + 1;
  const daysLeft = daysBetween(today, last);
  const mine = transactions.filter((t) => t.date >= first && t.date <= today);
  const spent = mine.filter((t) => t.type === 'xarajat').reduce((n, t) => n + t.amount, 0);
  const income = mine.filter((t) => t.type === 'daromad').reduce((n, t) => n + t.amount, 0);
  const variable = mine.filter((t) => t.type === 'xarajat' && !t.recurringId).reduce((n, t) => n + t.amount, 0);
  const dailyAvg = Math.round(variable / Math.max(1, daysPassed));
  const tomorrow = addDaysISO(1, d);
  let upcomingRecurring = 0;
  let upcomingIncome = 0;
  for (const r of rules) {
    if (!r.active || daysLeft <= 0) continue;
    const n = occurrences(r, tomorrow, last).length;
    if (r.type === 'xarajat') upcomingRecurring += n * r.amount;
    else upcomingIncome += n * r.amount;
  }
  const projectedExpense = spent + dailyAvg * daysLeft + upcomingRecurring;
  const projectedIncome = income + upcomingIncome;
  return {
    spent,
    income,
    dailyAvg,
    upcomingRecurring,
    upcomingIncome,
    projectedExpense,
    projectedIncome,
    projectedNet: projectedIncome - projectedExpense,
    daysLeft,
    confidence: daysPassed < 7 || mine.length < 5 ? 'past' : daysPassed < 15 ? 'o‘rta' : 'yaxshi',
  };
}

// Keyingi oylar: oxirgi 3 to'liq oy o'rtachasi (takroriylar alohida aniq hisoblanadi)
export function forecastNextMonths(transactions: Transaction[], rules: RecurringRule[], today: string, months = 3): { month: string; income: number; expense: number }[] {
  const d = fromISODate(today);
  const key = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, '0')}`;
  const past = [1, 2, 3].map((i) => {
    const dt = new Date(d.getFullYear(), d.getMonth() - i, 1);
    return key(dt.getFullYear(), dt.getMonth());
  });
  const sum = (type: 'daromad' | 'xarajat') => transactions.filter((t) => t.type === type && !t.recurringId && past.includes(t.date.slice(0, 7))).reduce((n, t) => n + t.amount, 0);
  const avgVarIncome = Math.round(sum('daromad') / 3);
  const avgVarExpense = Math.round(sum('xarajat') / 3);
  return Array.from({ length: months }, (_, i) => {
    const s = new Date(d.getFullYear(), d.getMonth() + 1 + i, 1);
    const from = key(s.getFullYear(), s.getMonth()) + '-01';
    const to = addDaysISO(-1, new Date(s.getFullYear(), s.getMonth() + 1, 1));
    let rin = 0;
    let rex = 0;
    for (const r of rules) {
      if (!r.active) continue;
      const n = occurrences(r, from, to).length;
      if (r.type === 'xarajat') rex += n * r.amount;
      else rin += n * r.amount;
    }
    return { month: from.slice(0, 7), income: avgVarIncome + rin, expense: avgVarExpense + rex };
  });
}
