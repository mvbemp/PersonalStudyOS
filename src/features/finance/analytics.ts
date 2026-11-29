// SMART FINANCE 2.0 — hisob-kitoblar (ekransiz, testlanadi).
// Hamma summalar butun so'mda; yig'indilar butun sonlar bilan hisoblanadi.

import { addDaysISO, fromISODate, toISODate } from '@/lib/dates';
import { normalize } from '@/lib/search';
import { getCategory, type Budget, type Debt, type Frequency, type RecurringRule, type SavingsGoal, type Transaction, type TransactionInput, type TransactionType } from './types';

// ---------- Davrlar va hisobotlar ----------

export type PeriodKind = 'kun' | 'hafta' | 'oy' | 'yil';
export const PERIODS: { value: PeriodKind; label: string }[] = [
  { value: 'kun', label: 'Kun' },
  { value: 'hafta', label: 'Hafta' },
  { value: 'oy', label: 'Oy' },
  { value: 'yil', label: 'Yil' },
];

const MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const WEEKDAYS_SHORT = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

export type Period = { kind: PeriodKind; from: string; to: string; label: string };

// anchor kunini o'z ichiga olgan davr; shift — nechta davr oldinga/orqaga
export function periodFor(kind: PeriodKind, anchorISO: string, shift = 0): Period {
  const a = fromISODate(anchorISO);
  if (kind === 'kun') {
    const d = addDaysISO(shift, a);
    const dd = fromISODate(d);
    return { kind, from: d, to: d, label: `${dd.getDate()}-${MONTHS_SHORT[dd.getMonth()]} ${dd.getFullYear()}` };
  }
  if (kind === 'hafta') {
    const monday = addDaysISO(-((a.getDay() + 6) % 7) + shift * 7, a);
    const sunday = addDaysISO(6, fromISODate(monday));
    const m = fromISODate(monday);
    const s = fromISODate(sunday);
    return { kind, from: monday, to: sunday, label: `${m.getDate()} ${MONTHS_SHORT[m.getMonth()]} – ${s.getDate()} ${MONTHS_SHORT[s.getMonth()]}` };
  }
  if (kind === 'oy') {
    const first = new Date(a.getFullYear(), a.getMonth() + shift, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    return { kind, from: toISODate(first), to: toISODate(last), label: `${MONTH_NAMES[first.getMonth()]} ${first.getFullYear()}` };
  }
  const y = a.getFullYear() + shift;
  return { kind, from: `${y}-01-01`, to: `${y}-12-31`, label: `${y}-yil` };
}

const MONTH_NAMES = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];

export const inRange = (t: Transaction, from: string, to: string) => t.date >= from && t.date <= to;

export function totals(list: Transaction[]) {
  let income = 0;
  let expense = 0;
  for (const t of list) {
    if (t.type === 'daromad') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export type SeriesPoint = { key: string; label: string; income: number; expense: number };

// Grafik uchun ustunlar: kun → 1 ta, hafta → 7 kun, oy → kunlar, yil → 12 oy
export function seriesFor(list: Transaction[], p: Period): SeriesPoint[] {
  const points: SeriesPoint[] = [];
  if (p.kind === 'yil') {
    for (let m = 0; m < 12; m++) points.push({ key: `${p.from.slice(0, 4)}-${String(m + 1).padStart(2, '0')}`, label: MONTHS_SHORT[m], income: 0, expense: 0 });
  } else {
    for (let d = p.from; d <= p.to; d = addDaysISO(1, fromISODate(d))) {
      const dd = fromISODate(d);
      points.push({ key: d, label: p.kind === 'hafta' ? WEEKDAYS_SHORT[dd.getDay()] : String(dd.getDate()), income: 0, expense: 0 });
    }
  }
  const index = new Map(points.map((pt, i) => [pt.key, i]));
  for (const t of list) {
    if (!inRange(t, p.from, p.to)) continue;
    const i = index.get(p.kind === 'yil' ? t.date.slice(0, 7) : t.date);
    if (i === undefined) continue;
    if (t.type === 'daromad') points[i].income += t.amount;
    else points[i].expense += t.amount;
  }
  return points;
}

export function byCategory(list: Transaction[], type: TransactionType = 'xarajat') {
  const map = new Map<string, number>();
  for (const t of list) if (t.type === type) map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
  const total = [...map.values()].reduce((n, v) => n + v, 0);
  return [...map.entries()]
    .map(([key, amount]) => ({ category: getCategory(key), amount, share: total ? amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

// ---------- Byudjet va limitlar ----------

export type LimitLevel = 'normal' | 'yaqin' | 'oshdi';
export type LimitStatus = { key: string; label: string; limit: number; spent: number; ratio: number; level: LimitLevel; left: number };

// Limitga aynan teng — hali oshmagan ('yaqin', 0 so'm qoldi); faqat undan ko'pi — 'oshdi'
const level = (ratio: number, warnAt: number): LimitLevel => (ratio > 1 ? 'oshdi' : ratio >= warnAt ? 'yaqin' : 'normal');

export function budgetStatus(list: Transaction[], budget: Budget, monthKey: string): { total: LimitStatus | null; categories: LimitStatus[] } {
  const month = list.filter((t) => t.type === 'xarajat' && t.date.startsWith(monthKey));
  const spent = month.reduce((n, t) => n + t.amount, 0);
  const total = budget.monthlyLimit
    ? { key: 'jami', label: 'Oylik byudjet', limit: budget.monthlyLimit, spent, ratio: spent / budget.monthlyLimit, level: level(spent / budget.monthlyLimit, budget.warnAt), left: budget.monthlyLimit - spent }
    : null;
  const categories = Object.entries(budget.categoryLimits)
    .map(([key, limit]) => {
      const s = month.filter((t) => t.category === key).reduce((n, t) => n + t.amount, 0);
      return { key, label: getCategory(key).label, limit, spent: s, ratio: s / limit, level: level(s / limit, budget.warnAt), left: limit - s };
    })
    .sort((a, b) => b.ratio - a.ratio);
  return { total, categories };
}

// Yangi xarajat qo'shilgandan keyin ogohlantirish kerakmi (faqat chegaradan o'tgan payt)
export function limitWarnings(before: Transaction[], added: TransactionInput, budget: Budget): string[] {
  if (added.type !== 'xarajat') return [];
  const key = added.date.slice(0, 7);
  const prev = budgetStatus(before, budget, key);
  const next = budgetStatus([...before, { ...added, id: '_', createdAt: 0 }], budget, key);
  const out: string[] = [];
  const msg = (s: LimitStatus) =>
    s.level === 'oshdi'
      ? `${s.label}: limit oshib ketdi — ${fmt(s.spent)} / ${fmt(s.limit)} so‘m`
      : `${s.label}: limitning ${Math.round(s.ratio * 100)}% i ishlatildi — ${fmt(s.left)} so‘m qoldi`;
  if (next.total && prev.total && next.total.level !== prev.total.level && next.total.level !== 'normal') out.push(msg(next.total));
  const cat = next.categories.find((c) => c.key === added.category);
  const prevCat = prev.categories.find((c) => c.key === added.category);
  if (cat && prevCat && cat.level !== prevCat.level && cat.level !== 'normal') out.push(msg(cat));
  return out;
}

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// ---------- Jamg'arma ----------

export function goalSaved(g: SavingsGoal): number {
  return Math.max(0, g.contributions.reduce((n, c) => n + c.amount, 0));
}

// Maqsadga yetish uchun oyiga qancha kerak
export function goalPlan(g: SavingsGoal, todayISO: string): { saved: number; left: number; percent: number; perMonth: number | null } {
  const saved = goalSaved(g);
  const left = Math.max(0, g.target - saved);
  let perMonth: number | null = null;
  if (g.deadline && left > 0) {
    // Kalendar oylari: 29-noyabr → 29-may = 6 oy
    const a = fromISODate(todayISO);
    const b = fromISODate(g.deadline);
    const months = Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0));
    perMonth = Math.ceil(left / months);
  }
  return { saved, left, percent: g.target ? Math.min(100, Math.round((saved / g.target) * 100)) : 0, perMonth };
}

// ---------- Qarzlar ----------

export function debtRemaining(d: Debt): number {
  return Math.max(0, d.amount - d.payments.reduce((n, p) => n + p.amount, 0));
}

export function debtSummary(debts: Debt[], todayISO: string) {
  let iOwe = 0;
  let owedToMe = 0;
  let overdue = 0;
  for (const d of debts) {
    const r = debtRemaining(d);
    if (d.direction === 'oldim') iOwe += r;
    else owedToMe += r;
    if (r > 0 && d.dueDate && d.dueDate < todayISO) overdue++;
  }
  return { iOwe, owedToMe, overdue };
}

// ---------- Takrorlanuvchi to'lovlar ----------

// Qoidaning [from, to] oralig'idagi sanalari. Oyning 31-kuni kabi holatlarda — oy oxiri.
export function occurrences(rule: Pick<RecurringRule, 'frequency' | 'startDate' | 'endDate'>, from: string, to: string, max = 400): string[] {
  const out: string[] = [];
  const start = fromISODate(rule.startDate);
  const end = rule.endDate && rule.endDate < to ? rule.endDate : to;
  for (let i = 0; out.length < max; i++) {
    const d = nth(rule.frequency, start, i);
    if (d > end) break;
    if (d >= from) out.push(d);
  }
  return out;
}

function nth(freq: Frequency, start: Date, i: number): string {
  if (freq === 'kunlik') return addDaysISO(i, start);
  if (freq === 'haftalik') return addDaysISO(i * 7, start);
  const months = freq === 'oylik' ? i : i * 12;
  const y = start.getFullYear() + Math.floor((start.getMonth() + months) / 12);
  const m = (start.getMonth() + months) % 12;
  const lastDay = new Date(y, m + 1, 0).getDate();
  return toISODate(new Date(y, m, Math.min(start.getDate(), lastDay)));
}

// Bugungacha bo'lgan, hali yozilmagan takroriy to'lovlar.
// Takrordan himoya: (qoida, sana) juftligi bo'yicha — bir kunga ikki marta yozilmaydi.
export function dueRecurring(rules: RecurringRule[], existing: Transaction[], todayISO: string): TransactionInput[] {
  const done = new Set(existing.filter((t) => t.recurringId).map((t) => `${t.recurringId}|${t.date}`));
  const out: TransactionInput[] = [];
  for (const r of rules) {
    if (!r.active) continue;
    // Faqat qoida yaratilgandan keyingi 60 kun ichidagilar (juda eski "qarz"lar yig'ilib qolmasin)
    const from = r.startDate > addDaysISO(-60, fromISODate(todayISO)) ? r.startDate : addDaysISO(-60, fromISODate(todayISO));
    for (const date of occurrences(r, from, todayISO)) {
      if (done.has(`${r.id}|${date}`)) continue;
      out.push({ type: r.type, amount: r.amount, category: r.category, date, note: r.note, source: 'takroriy', recurringId: r.id });
    }
  }
  return out;
}

export function nextOccurrence(rule: RecurringRule, afterISO: string): string | null {
  return occurrences(rule, afterISO, addDaysISO(400, fromISODate(afterISO)), 1)[0] ?? null;
}

// ---------- Takroriy yozuvdan himoya ----------

// Bir xil turi, summasi, kategoriyasi, sanasi (va izohi) bo'lgan yaqinda qo'shilgan yozuv
export function findDuplicate(list: Transaction[], input: TransactionInput, now: number, windowMs = 10 * 60 * 1000): Transaction | undefined {
  return list.find(
    (t) =>
      t.type === input.type &&
      t.amount === input.amount &&
      t.category === input.category &&
      t.date === input.date &&
      normalize(t.note) === normalize(input.note) &&
      now - t.createdAt < windowMs,
  );
}

// Chek bo'yicha: bir xil do'kon + sana + summa — vaqtdan qat'i nazar
export const receiptKey = (merchant: string, date: string, total: number) => `${normalize(merchant)}|${date}|${total}`;

// ---------- Qidiruv va filtr ----------

export type TxFilter = {
  query?: string;
  type?: TransactionType | 'all';
  categories?: string[];
  from?: string | null;
  to?: string | null;
  min?: number | null;
  max?: number | null;
};

export function filterTransactions(list: Transaction[], f: TxFilter): Transaction[] {
  const q = normalize(f.query ?? '');
  const qDigits = q.replace(/\s/g, '');
  return list
    .filter((t) => {
      if (f.type && f.type !== 'all' && t.type !== f.type) return false;
      if (f.categories?.length && !f.categories.includes(t.category)) return false;
      if (f.from && t.date < f.from) return false;
      if (f.to && t.date > f.to) return false;
      if (f.min != null && t.amount < f.min) return false;
      if (f.max != null && t.amount > f.max) return false;
      if (q) {
        const hay = normalize(`${t.note} ${getCategory(t.category).label}`);
        if (!hay.includes(q) && !(qDigits && /^\d+$/.test(qDigits) && String(t.amount).includes(qDigits))) return false;
      }
      return true;
    })
    .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

// ---------- CSV eksport ----------

// Excel formula in'ektsiyasidan himoya: =, +, -, @ bilan boshlangan matn oldiga ' qo'yiladi
function cell(v: string | number): string {
  let s = String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(list: Transaction[]): string {
  const header = ['Sana', 'Turi', 'Kategoriya', 'Summa (so‘m)', 'Izoh', 'Manba'];
  const rows = [...list]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt))
    .map((t) => [t.date, t.type === 'daromad' ? 'Daromad' : 'Xarajat', getCategory(t.category).label, t.type === 'daromad' ? t.amount : -t.amount, t.note, t.source ?? 'qolda'].map(cell).join(','));
  return `﻿${[header.map(cell).join(','), ...rows].join('\r\n')}\r\n`; // BOM — Excel o'zbek harflarini to'g'ri ochadi
}

// ---------- Moliyaviy kalendar ----------

export type CalendarDay = { date: string; income: number; expense: number; recurring: RecurringRule[]; debtsDue: Debt[] };

export function calendarMonth(list: Transaction[], rules: RecurringRule[], debts: Debt[], year: number, month: number, todayISO: string): Map<string, CalendarDay> {
  const from = toISODate(new Date(year, month, 1));
  const to = toISODate(new Date(year, month + 1, 0));
  const days = new Map<string, CalendarDay>();
  const get = (date: string) => days.get(date) ?? days.set(date, { date, income: 0, expense: 0, recurring: [], debtsDue: [] }).get(date)!;
  for (const t of list) {
    if (!inRange(t, from, to)) continue;
    const d = get(t.date);
    if (t.type === 'daromad') d.income += t.amount;
    else d.expense += t.amount;
  }
  // Kelajakdagi takroriy to'lovlar (bugundan keyin) — rejadagi
  for (const r of rules.filter((x) => x.active)) for (const date of occurrences(r, from > todayISO ? from : addDaysISO(1, fromISODate(todayISO)), to)) get(date).recurring.push(r);
  for (const d of debts) if (d.dueDate && inRange({ date: d.dueDate } as Transaction, from, to) && debtRemaining(d) > 0) get(d.dueDate).debtsDue.push(d);
  return days;
}
