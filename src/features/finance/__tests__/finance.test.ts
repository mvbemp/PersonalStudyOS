// SMART FINANCE 2.0 TESTLARI — hisob-kitob, byudjet, takroriy to'lovlar, qarz, jamg'arma,
// qidiruv, CSV, takrordan himoya, migratsiya va AI (soxta Gemini bilan).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import { budgetStatus, debtRemaining, debtSummary, dueRecurring, filterTransactions, findDuplicate, goalPlan, limitWarnings, occurrences, periodFor, seriesFor, toCSV, totals } from '@/features/finance/analytics';
import { aiCategorize, analyzeMonth, guessCategory, validateReceipt } from '@/features/finance/aiFinance';
import { runRecurringSync } from '@/features/finance/FinanceSync';
import { DEFAULT_BUDGET, FINANCE_MIGRATIONS, useFinanceStore } from '@/features/finance/store';
import type { Transaction } from '@/features/finance/types';
import * as confirmModule from '@/lib/confirm';
import { runMigrations } from '@/lib/persist';
import { formatCompact, isValidAmount } from '@/lib/money';

jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-document-picker', () => ({}));

const tx = (p: Partial<Transaction>): Transaction => ({ id: Math.random().toString(36), type: 'xarajat', amount: 10000, category: 'ovqat', date: '2026-11-10', note: '', createdAt: 0, ...p });
let reqs: any[] = [];
let reply: unknown = {};

beforeEach(async () => {
  reqs = [];
  await AsyncStorage.clear();
  await SecureStore.setItemAsync('pso.geminiApiKey', 'AQ.TEST-KALIT-0000000000000000000000');
  useFinanceStore.setState({ transactions: [], budget: DEFAULT_BUDGET, goals: [], debts: [], recurring: [], aiConsent: false, analyses: {} });
  (globalThis as any).fetch = jest.fn(async (_url: string, init: any) => {
    reqs.push(JSON.parse(init.body));
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] }, finishReason: 'STOP' }] }) } as unknown as Response;
  });
});

describe('Ishonchli pul hisobi', () => {
  test('faqat butun, musbat, chegaradagi summa', () => {
    expect(isValidAmount(25000)).toBe(true);
    expect(isValidAmount(0.1 + 0.2)).toBe(false);
    expect(isValidAmount(-5)).toBe(false);
    expect(isValidAmount(1e13)).toBe(false);
    expect(() => useFinanceStore.getState().addTransaction({ type: 'xarajat', amount: 10.5, category: 'ovqat', date: '2026-11-01', note: '' })).toThrow();
    expect(useFinanceStore.getState().transactions).toHaveLength(0);
  });
  test('yig‘indi aniq', () => {
    expect(totals([tx({ amount: 1 }), tx({ amount: 999_999_999_999, type: 'daromad' })])).toEqual({ income: 999_999_999_999, expense: 1, net: 999_999_999_998 });
    expect(formatCompact(1_250_000)).toBe('1,3 mln');
  });
});

describe('Migratsiya v1 → v2', () => {
  test('eski yozuvlar o‘zgarmaydi, yangi bo‘limlar qo‘shiladi', () => {
    const old = { transactions: [tx({ id: 'a', amount: 7777 })] };
    const v2 = runMigrations(old, 1, 2, FINANCE_MIGRATIONS) as any;
    expect(v2.transactions).toEqual(old.transactions);
    expect(v2).toMatchObject({ budget: DEFAULT_BUDGET, goals: [], debts: [], recurring: [], aiConsent: false });
  });
});

describe('Hisobot davrlari', () => {
  test('hafta dushanbadan, oy va yil chegaralari', () => {
    expect(periodFor('hafta', '2026-11-29')).toMatchObject({ from: '2026-11-23', to: '2026-11-29' });
    expect(periodFor('oy', '2026-11-29', -1)).toMatchObject({ from: '2026-10-01', to: '2026-10-31', label: 'Oktabr 2026' });
    expect(periodFor('yil', '2026-11-29')).toMatchObject({ from: '2026-01-01', to: '2026-12-31' });
    expect(periodFor('kun', '2026-11-29', 1).from).toBe('2026-11-30');
  });
  test('grafik ustunlari', () => {
    const list = [tx({ date: '2026-11-24', amount: 5000 }), tx({ date: '2026-11-24', amount: 3000, type: 'daromad' }), tx({ date: '2026-10-01', amount: 100 })];
    const week = seriesFor(list, periodFor('hafta', '2026-11-29'));
    expect(week).toHaveLength(7);
    expect(week[1]).toMatchObject({ label: 'Se', expense: 5000, income: 3000 });
    const year = seriesFor(list, periodFor('yil', '2026-11-29'));
    expect(year[9].expense).toBe(100);
    expect(year[10].expense).toBe(5000);
  });
});

describe('Byudjet va limitlar', () => {
  const budget = { monthlyLimit: 100000, categoryLimits: { ovqat: 50000 }, warnAt: 0.8 };
  test('holat va daraja', () => {
    const s = budgetStatus([tx({ amount: 45000 }), tx({ amount: 40000, category: 'transport' })], budget, '2026-11');
    expect(s.total).toMatchObject({ spent: 85000, level: 'yaqin', left: 15000 });
    expect(s.categories[0]).toMatchObject({ key: 'ovqat', level: 'yaqin' });
  });
  test('ogohlantirish faqat chegaradan o‘tganda', () => {
    const before = [tx({ amount: 30000 })];
    expect(limitWarnings(before, { type: 'xarajat', amount: 5000, category: 'ovqat', date: '2026-11-11', note: '' }, budget)).toEqual([]);
    const w = limitWarnings(before, { type: 'xarajat', amount: 25000, category: 'ovqat', date: '2026-11-11', note: '' }, budget);
    expect(w).toEqual(['Ovqat: limit oshib ketdi — 55 000 / 50 000 so‘m']);
    expect(limitWarnings(before, { type: 'daromad', amount: 999999, category: 'ish', date: '2026-11-11', note: '' }, budget)).toEqual([]);
    // Aynan limitga teng — 'oshdi' emas
    expect(budgetStatus([tx({ amount: 50000 })], budget, '2026-11').categories[0]).toMatchObject({ level: 'yaqin', left: 0 });
  });
});

describe('Takrorlanuvchi to‘lovlar', () => {
  test('oyning 31-kuni — qisqa oyda oy oxiri', () => {
    expect(occurrences({ frequency: 'oylik', startDate: '2026-01-31', endDate: null }, '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
    expect(occurrences({ frequency: 'haftalik', startDate: '2026-11-02', endDate: '2026-11-20' }, '2026-11-01', '2026-12-31')).toEqual(['2026-11-02', '2026-11-09', '2026-11-16']);
  });
  test('bugungacha yoziladi, ikkinchi marta — yo‘q', () => {
    useFinanceStore.getState().addRecurring({ type: 'xarajat', amount: 50000, category: 'aloqa', note: 'Internet', frequency: 'oylik', startDate: '2026-10-05', endDate: null });
    expect(runRecurringSync('2026-11-29')).toBe(2); // 5-okt va 5-noy
    expect(runRecurringSync('2026-11-29')).toBe(0); // takror yozilmadi
    const list = useFinanceStore.getState().transactions;
    expect(list.map((t) => t.date)).toEqual(['2026-10-05', '2026-11-05']);
    expect(list[0]).toMatchObject({ source: 'takroriy', amount: 50000 });
    // To'xtatilgan qoida yozilmaydi
    useFinanceStore.getState().updateRecurring(useFinanceStore.getState().recurring[0].id, { active: false });
    expect(dueRecurring(useFinanceStore.getState().recurring, [], '2026-12-31')).toEqual([]);
  });
});

describe('Qarz va jamg‘arma', () => {
  test('qarz qoldig‘i va muddati o‘tganlar', () => {
    const s = useFinanceStore.getState();
    const id = s.addDebt({ direction: 'berdim', person: 'Ali', amount: 100000, date: '2026-11-01', dueDate: '2026-11-20', note: '' });
    s.addDebt({ direction: 'oldim', person: 'Vali', amount: 30000, date: '2026-11-01', dueDate: null, note: '' });
    s.addDebtPayment(id, 40000, '2026-11-10');
    s.addDebtPayment(id, -5, '2026-11-10'); // noto'g'ri — e'tiborsiz
    const debts = useFinanceStore.getState().debts;
    expect(debtRemaining(debts[0])).toBe(60000);
    expect(debtSummary(debts, '2026-11-29')).toEqual({ iOwe: 30000, owedToMe: 60000, overdue: 1 });
  });
  test('maqsadga oyiga qancha kerak', () => {
    const s = useFinanceStore.getState();
    const id = s.addGoal({ title: 'Noutbuk', target: 6_000_000, deadline: '2027-05-29' });
    s.contribute(id, 1_000_000, '2026-11-29');
    expect(goalPlan(useFinanceStore.getState().goals[0], '2026-11-29')).toEqual({ saved: 1_000_000, left: 5_000_000, percent: 17, perMonth: 833_334 });
  });
});

describe('Qidiruv, filtr, CSV va takrordan himoya', () => {
  const list = [tx({ note: 'Taksi uyga', category: 'transport', amount: 15000, date: '2026-11-03' }), tx({ note: 'tushlik', amount: 25000, date: '2026-11-05' }), tx({ type: 'daromad', category: 'stipendiya', amount: 600000, date: '2026-11-01' })];
  test('matn, summa, tur, sana', () => {
    expect(filterTransactions(list, { query: 'taksi' }).map((t) => t.amount)).toEqual([15000]);
    expect(filterTransactions(list, { query: 'Transport' })).toHaveLength(1); // kategoriya nomi bo'yicha
    expect(filterTransactions(list, { query: '25 000' })).toHaveLength(1);
    expect(filterTransactions(list, { type: 'xarajat', min: 20000 })).toHaveLength(1);
    expect(filterTransactions(list, { from: '2026-11-02', to: '2026-11-04' })).toHaveLength(1);
  });
  test('CSV: BOM, qochirish va formula in’ektsiyasidan himoya', () => {
    const csv = toCSV([tx({ note: '=HYPERLINK("x")', date: '2026-11-01' }), tx({ note: 'non, choy', type: 'daromad', category: 'oila', date: '2026-11-02' })]);
    expect(csv.startsWith('﻿Sana,Turi')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('2026-11-01,Xarajat,Ovqat,-10000');
    expect(csv).toContain('"non, choy"');
  });
  test('10 daqiqa ichidagi bir xil yozuv — takror', () => {
    const t = tx({ createdAt: 1_000_000, note: 'Non' });
    const input = { type: 'xarajat' as const, amount: 10000, category: 'ovqat', date: '2026-11-10', note: 'non' };
    expect(findDuplicate([t], input, 1_000_000 + 60_000)).toBe(t);
    expect(findDuplicate([t], input, 1_000_000 + 11 * 60_000)).toBeUndefined();
  });
});

describe('Kategoriyalash va chek', () => {
  test('telefonda kalit so‘z bo‘yicha', () => {
    expect(guessCategory('Yandex Go taksi', 'xarajat')).toBe('transport');
    expect(guessCategory('Korzinkadan non', 'xarajat')).toBe('ovqat');
    expect(guessCategory('Oylik maosh', 'daromad')).toBe('ish');
    expect(guessCategory('nimadir', 'xarajat')).toBeNull();
  });

  test('AI: ruxsatsiz so‘rov ketmaydi; ruxsat bilan — faqat ruxsat etilgan kategoriya', async () => {
    const confirmSpy = jest.spyOn(confirmModule, 'confirmAction');
    confirmSpy.mockResolvedValueOnce(false);
    expect((await aiCategorize([{ id: 'a', note: 'x', amount: 1, type: 'xarajat' }])).ok).toBe(false);
    expect(reqs).toHaveLength(0);
    useFinanceStore.getState().setAiConsent(true);
    reply = { results: [{ id: 'a', category: 'transport' }, { id: 'b', category: 'hack' }, { id: 'zzz', category: 'ovqat' }] };
    const r = await aiCategorize([{ id: 'a', note: 'metro', amount: 1400, type: 'xarajat' }, { id: 'b', note: '?', amount: 1, type: 'xarajat' }]);
    expect(r.ok && r.results).toEqual({ a: 'transport' });
    confirmSpy.mockRestore();
  });

  test('oylik tahlilga faqat yig‘ma ma’lumot va qisqa izoh ketadi', async () => {
    useFinanceStore.setState({ aiConsent: true, transactions: [tx({ amount: 50000, note: 'Juda uzun shaxsiy izoh '.repeat(10), date: '2026-11-03' })] });
    reply = { summary: 'Yaxshi oy.', insights: [{ title: 'Ovqat', text: 'Ko‘p' }], recommendations: [{ title: 'Uyda ovqatlaning', text: '…', saving: 100000 }] };
    const r = await analyzeMonth('2026-11');
    expect(r.ok).toBe(true);
    const sent = reqs[0].contents[0].parts.at(-1).text;
    expect(sent).toContain('"expense":50000');
    expect(sent).not.toContain('izoh Juda uzun shaxsiy izoh'); // izoh 40 belgigacha qisqartirilgan
    expect(useFinanceStore.getState().analyses['2026-11'].recommendations[0].saving).toBe(100000);
  });

  test('chek natijasi tekshiriladi', () => {
    expect(validateReceipt({ is_receipt: false, total: 5 })).toBeNull();
    expect(validateReceipt({ is_receipt: true, total: 0 })).toBeNull();
    const d = validateReceipt({ is_receipt: true, total: 45000.4, currency: 'UZS', date: '2030-01-01', merchant: 'Korzinka', category: 'xak', items: [{ name: 'Non', amount: 4000 }] }, '2026-11-29')!;
    expect(d).toMatchObject({ total: 45000, date: '2026-11-29', category: 'boshqa', merchant: 'Korzinka' });
    expect(d.warnings.join(' ')).toMatch(/sana.*shubhali/);
    expect(d.warnings.join(' ')).toMatch(/mos emas/);
    expect(validateReceipt({ is_receipt: true, total: 20, currency: 'USD' }, '2026-11-29')!.warnings[0]).toMatch(/USD/);
  });
});
