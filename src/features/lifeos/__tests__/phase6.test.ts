// 3.0 · BOSQICH 6 TESTLARI: Smart Finance Pro (hamyonlar, o'tkazmalar ikki marta sanalmaydi, obunalar,
// prognoz, v2→v3 migratsiya) va Life OS (muhim sanalar, uyqu, sport, kundalik, xaridlar, sog'liq store).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, test } from '@jest/globals';
import { totals } from '@/features/finance/analytics';
import { DEFAULT_WALLET, FINANCE_MIGRATIONS, useFinanceStore } from '@/features/finance/store';
import type { RecurringRule, Transaction, Transfer, Wallet } from '@/features/finance/types';
import { getBalance } from '@/features/finance/utils';
import { forecastMonth, forecastNextMonths, subscriptionSummary, totalBalance, validateTransfer, walletBalances } from '@/features/finance/wallets';
import { moodTrend, nextOccurrence, shoppingTotal, sleepMinutes, sleepStats, upcomingDates, workoutWeek } from '@/features/lifeos/life';
import { useHealthStore, useLifeStore } from '@/features/lifeos/store';
import { runMigrations } from '@/lib/persist';

const tx = (o: Partial<Transaction>): Transaction => ({ id: Math.random().toString(36), type: 'xarajat', amount: 10_000, category: 'ovqat', date: '2026-11-10', note: '', createdAt: 0, ...o });
const W = (id: string, initialBalance = 0): Wallet => ({ id, name: id, kind: 'naqd', initialBalance, archived: false, createdAt: 0 });
const rule = (o: Partial<RecurringRule>): RecurringRule => ({ id: 'r', type: 'xarajat', amount: 50_000, category: 'aloqa', note: 'Internet', frequency: 'oylik', startDate: '2026-01-05', endDate: null, active: true, createdAt: 0, ...o });

describe('Hamyonlar va o‘tkazmalar', () => {
  const wallets = [W('asosiy', 100_000), W('karta', 500_000)];
  const txs = [tx({ amount: 20_000 }), tx({ type: 'daromad', amount: 300_000, walletId: 'karta' })];
  const transfers: Transfer[] = [{ id: 't', from: 'karta', to: 'asosiy', amount: 150_000, date: '2026-11-11', note: '', createdAt: 0 }];

  test('har hamyon qoldig‘i', () => {
    const b = walletBalances(wallets, txs, transfers);
    expect(b.get('asosiy')).toBe(100_000 - 20_000 + 150_000);
    expect(b.get('karta')).toBe(500_000 + 300_000 - 150_000);
  });

  test('o‘tkazma umumiy qoldiq va hisobotlarni o‘zgartirmaydi (ikki marta sanalmaydi)', () => {
    expect(totalBalance(wallets, txs, transfers)).toBe(totalBalance(wallets, txs, []));
    expect(totalBalance(wallets, txs, [])).toBe(600_000 + getBalance(txs));
    expect(totals(txs)).toMatchObject({ income: 300_000, expense: 20_000 });
  });

  test('o‘tkazma tekshiruvi', () => {
    expect(validateTransfer({ from: 'asosiy', to: 'asosiy', amount: 1 }, wallets)).toContain('o‘ziga');
    expect(validateTransfer({ from: 'asosiy', to: 'yoq', amount: 1 }, wallets)).not.toBeNull();
    expect(validateTransfer({ from: 'asosiy', to: 'karta', amount: 1.5 }, wallets)).not.toBeNull();
    expect(validateTransfer({ from: 'asosiy', to: 'karta', amount: 0 }, wallets)).not.toBeNull();
    expect(validateTransfer({ from: 'asosiy', to: 'karta', amount: 5000 }, wallets)).toBeNull();
  });
});

describe('Moliya store v2 → v3', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('eski yozuvlar o‘zgarmaydi, «Asosiy hamyon» qo‘shiladi, umumiy qoldiq bir xil', () => {
    const old = { transactions: [tx({ amount: 5000 }), tx({ type: 'daromad', amount: 90_000 })], budget: { monthlyLimit: null, categoryLimits: {}, warnAt: 0.8 }, goals: [], debts: [], recurring: [], aiConsent: true, analyses: {} };
    const s = runMigrations(old, 2, 3, FINANCE_MIGRATIONS) as any;
    expect(s.transactions).toEqual(old.transactions);
    expect(s.aiConsent).toBe(true);
    expect(s.wallets).toEqual([DEFAULT_WALLET]);
    expect(s.transfers).toEqual([]);
    expect(totalBalance(s.wallets, s.transactions, s.transfers)).toBe(getBalance(old.transactions));
  });

  test('hamyon qo‘shish, o‘tkazma, ishlatilgan hamyon o‘chirilmaydi', () => {
    useFinanceStore.setState({ transactions: [], wallets: [DEFAULT_WALLET], transfers: [] });
    const st = useFinanceStore.getState();
    const card = st.addWallet({ name: 'Uzcard', kind: 'karta', initialBalance: 200_000 })!;
    expect(st.addWallet({ name: 'uzcard', kind: 'karta', initialBalance: 0 })).toBeNull();
    expect(st.addTransfer({ from: card, to: 'asosiy', amount: 50_000, date: '2026-11-30', note: 'naqdlash' })).toBeTruthy();
    expect(st.addTransfer({ from: card, to: card, amount: 1, date: '2026-11-30', note: '' })).toBeNull();
    expect(st.deleteWallet(card)).toBe(false);
    expect(st.deleteWallet('asosiy')).toBe(false);
    const b = walletBalances(useFinanceStore.getState().wallets, [], useFinanceStore.getState().transfers);
    expect(b.get(card)).toBe(150_000);
    expect(b.get('asosiy')).toBe(50_000);
  });
});

describe('Obunalar va prognoz', () => {
  test('obunalar: oylikka keltiriladi, faol bo‘lmagan va daromad hisobga olinmaydi', () => {
    const s = subscriptionSummary([rule({ id: 'a' }), rule({ id: 'b', frequency: 'yillik', amount: 1_200_000 }), rule({ id: 'c', active: false }), rule({ id: 'd', type: 'daromad' })], '2026-11-30');
    expect(s.items.map((i) => i.rule.id)).toEqual(['b', 'a']); // qimmati birinchi
    expect(s.monthly).toBe(150_000);
    expect(s.yearly).toBe(1_800_000);
    expect(s.items.find((i) => i.rule.id === 'a')!.next).toBe('2026-12-05');
  });

  test('oy oxiri prognozi: o‘rtacha kunlik + qolgan takroriylar (taxmin)', () => {
    const txs = [tx({ date: '2026-11-01', amount: 100_000 }), tx({ date: '2026-11-05', amount: 50_000 }), tx({ date: '2026-11-05', amount: 50_000, recurringId: 'r' }), tx({ type: 'daromad', date: '2026-11-02', amount: 2_000_000 })];
    const f = forecastMonth(txs, [rule({ startDate: '2026-01-25', amount: 80_000 })], '2026-11-10');
    expect(f.spent).toBe(200_000);
    expect(f.dailyAvg).toBe(15_000); // 150 000 / 10 kun (takroriy hisobga olinmaydi)
    expect(f.daysLeft).toBe(20);
    expect(f.upcomingRecurring).toBe(80_000); // 25-noyabr
    expect(f.projectedExpense).toBe(200_000 + 15_000 * 20 + 80_000);
    expect(f.projectedNet).toBe(2_000_000 - f.projectedExpense);
    expect(f.confidence).toBe('past'); // 5 dan kam yozuv
  });

  test('keyingi oylar: oxirgi 3 oy o‘rtachasi + takroriylar', () => {
    const txs = [tx({ date: '2026-08-10', amount: 300_000 }), tx({ date: '2026-09-10', amount: 300_000 }), tx({ date: '2026-10-10', amount: 300_000 })];
    const n = forecastNextMonths(txs, [rule({ amount: 50_000 })], '2026-11-15', 2);
    expect(n).toEqual([
      { month: '2026-12', income: 0, expense: 300_000 + 50_000 },
      { month: '2027-01', income: 0, expense: 300_000 + 50_000 },
    ]);
  });
});

describe('Life OS', () => {
  test('muhim sanalar: yillik takror, 29-fevral, o‘tgan bir martalik', () => {
    expect(nextOccurrence({ date: '2004-12-05', yearly: true }, '2026-11-30')).toBe('2026-12-05');
    expect(nextOccurrence({ date: '2004-03-01', yearly: true }, '2026-11-30')).toBe('2027-03-01');
    expect(nextOccurrence({ date: '2004-02-29', yearly: true }, '2026-11-30')).toBe('2027-02-28');
    expect(nextOccurrence({ date: '2026-11-01', yearly: false }, '2026-11-30')).toBeNull();
    const up = upcomingDates(
      [
        { id: 'a', title: 'Onamning tug‘ilgan kuni', date: '1975-12-05', yearly: true, remindDays: 3, createdAt: 0 },
        { id: 'b', title: 'Uzoq', date: '2027-06-01', yearly: false, remindDays: null, createdAt: 0 },
      ],
      '2026-11-30',
    );
    expect(up).toHaveLength(1);
    expect(up[0]).toMatchObject({ days: 5, years: 51 });
  });

  test('uyqu yarim tundan o‘tsa ham to‘g‘ri; o‘rtacha', () => {
    expect(sleepMinutes('23:30', '07:00')).toBe(450);
    expect(sleepMinutes('01:00', '08:30')).toBe(450);
    const s = sleepStats(
      [
        { id: '1', date: '2026-11-29', bed: '23:00', wake: '07:00', quality: 4 },
        { id: '2', date: '2026-11-30', bed: '00:00', wake: '06:00', quality: 2 },
        { id: '3', date: '2026-10-01', bed: '22:00', wake: '10:00', quality: 5 },
      ],
      '2026-11-30',
    );
    expect(s).toEqual({ avgMinutes: 420, avgQuality: 3, nights: 2 });
  });

  test('sport, kayfiyat, xaridlar', () => {
    expect(workoutWeek([{ id: 'a', date: '2026-11-28', kind: 'Yugurish', minutes: 30, note: '' }, { id: 'b', date: '2026-11-01', kind: 'X', minutes: 60, note: '' }], '2026-11-30')).toEqual({ minutes: 30, sessions: 1 });
    const trend = moodTrend([{ id: '1', date: '2026-11-30', mood: 4, text: 'a', createdAt: 0 }, { id: '2', date: '2026-11-30', mood: 2, text: 'b', createdAt: 0 }], '2026-11-30', 3);
    expect(trend).toEqual([
      { date: '2026-11-28', mood: null },
      { date: '2026-11-29', mood: null },
      { date: '2026-11-30', mood: 3 },
    ]);
    expect(shoppingTotal([{ price: 10_000, done: true }, { price: 5000, done: false }, { price: null, done: true }])).toEqual({ planned: 15_000, bought: 10_000 });
  });

  test('store: modullar standart o‘chiq, takror himoyasi, loyiha progressi, suv chegarasi', () => {
    useLifeStore.setState({ modules: {}, shopping: [], projects: [], journal: [], dates: [] });
    const st = useLifeStore.getState();
    expect(st.modules.kundalik).toBeUndefined();
    expect(st.addShop('Non')).toBeTruthy();
    expect(st.addShop('non')).toBeNull();
    expect(st.addShop('Sut', '1 l', -5)).toBeNull();
    const p = st.addProject('Portfolio sayt')!;
    st.updateProject(p, { progress: 40 });
    expect(useLifeStore.getState().projects[0]).toMatchObject({ progress: 40, status: 'jarayonda' });
    st.updateProject(p, { progress: 140 });
    expect(useLifeStore.getState().projects[0]).toMatchObject({ progress: 100, status: 'tugadi' });
    expect(st.addJournal({ date: '2026-11-30', mood: 4, text: '   ' })).toBeNull();
    expect(st.addDate({ title: 'Imtihon', date: '30.11.2026', yearly: false, remindDays: null })).toBeNull();

    useHealthStore.setState({ waterLog: {}, sleep: [] });
    const h = useHealthStore.getState();
    h.drink(-1, '2026-11-30');
    expect(useHealthStore.getState().waterLog['2026-11-30']).toBe(0);
    h.drink(1, '2026-11-30');
    h.drink(1, '2026-11-30');
    expect(useHealthStore.getState().waterLog['2026-11-30']).toBe(2);
    expect(h.addSleep({ date: '2026-11-30', bed: '25:00', wake: '07:00', quality: 3 })).toBeNull();
    h.addSleep({ date: '2026-11-30', bed: '23:00', wake: '07:00', quality: 3 });
    h.addSleep({ date: '2026-11-30', bed: '22:00', wake: '06:00', quality: 5 });
    expect(useHealthStore.getState().sleep).toHaveLength(1); // bir kunga bitta
  });
});

describe('Life OS eslatmalari', () => {
  test('suv (har kuni) va muhim sana (oldindan va o‘sha kuni)', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { buildNotificationPlan } = require('@/features/planner/notifications') as typeof import('@/features/planner/notifications');
    const prefs = { enabled: true, lessonMinutes: 0, tasks: false, exams: false, time: '09:00' };
    const now = new Date('2026-11-30T08:00:00');
    const plan = buildNotificationPlan({ lessons: [], tasks: [], events: [], life: { water: ['10:00', '15:00'], dates: [{ id: 'd', title: 'Onamning tug‘ilgan kuni', date: '2026-12-05', remindDays: 3 }] } }, prefs, now);
    expect(plan.filter((n) => n.id.includes(':suv:')).map((n) => n.trigger)).toEqual([
      { kind: 'daily', hour: 10, minute: 0 },
      { kind: 'daily', hour: 15, minute: 0 },
    ]);
    const dates = plan.filter((n) => n.id.includes(':sana:'));
    expect(dates.map((n) => new Date(n.nextAt).getDate())).toEqual([2, 5]);
    expect(dates[1].title).toContain('Bugun');
    expect(dates.every((n) => n.url === '/hayot/sanalar')).toBe(true);
  });
});
