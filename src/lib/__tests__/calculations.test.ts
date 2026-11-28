// MUHIM HISOB-KITOBLAR TESTLARI
// Ishga tushirish: npm test

import { describe, expect, test } from '@jest/globals';

import { expensesByCategory, filterByMonth, getBalance, groupByDate, sumByType } from '@/features/finance/utils';
import type { Transaction } from '@/features/finance/types';
import type { Lesson } from '@/features/schedule/types';
import { findConflict, getLessonStatus, getLessonsForDay, isValidTime, toMinutes, validateLesson } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import { getUrgentTasks, groupActiveTasks, sortTasks } from '@/features/study/utils';
import { addDaysISO, daysBetween, displayToISO, isoToDisplay, toISODate } from '@/lib/dates';
import { formatAmountInput, formatMoney, parseAmountInput } from '@/lib/money';

const lesson = (o: Partial<Lesson>): Lesson => ({
  id: 'l', day: 1, start: '08:30', end: '09:50', subject: 'Fan', room: '', teacher: '', type: 'Seminar', ...o,
});
const task = (o: Partial<Task>): Task => ({
  id: 't', title: 'V', kind: 'vazifa', subject: '', dueDate: null, priority: 'orta', note: '', done: false, createdAt: 0, completedAt: null, ...o,
});
const tx = (o: Partial<Transaction>): Transaction => ({
  id: 'x', type: 'xarajat', amount: 1000, category: 'ovqat', date: '2026-11-28', note: '', createdAt: 0, ...o,
});

describe('Dars jadvali', () => {
  test('vaqt formati', () => {
    expect(isValidTime('08:30')).toBe(true);
    expect(isValidTime('8:30')).toBe(false);
    expect(isValidTime('24:00')).toBe(false);
    expect(toMinutes('10:30')).toBe(630);
  });

  test('kun bo‘yicha tartiblash', () => {
    const list = [lesson({ id: 'b', start: '10:00', end: '11:00' }), lesson({ id: 'a' }), lesson({ id: 'c', day: 2 })];
    expect(getLessonsForDay(list, 1).map((l) => l.id)).toEqual(['a', 'b']);
  });

  test('dars holati', () => {
    const l = lesson({ start: '10:00', end: '11:00' });
    expect(getLessonStatus(l, toMinutes('09:59'))).toBe('kutilmoqda');
    expect(getLessonStatus(l, toMinutes('10:00'))).toBe('hozir');
    expect(getLessonStatus(l, toMinutes('11:00'))).toBe('tugadi');
  });

  test('to‘qnashuv: ustma-ust tushsa — xato, chegarada — yo‘q', () => {
    const existing = [lesson({ id: 'm', subject: 'Matematika', start: '10:30', end: '11:50' })];
    const base = { day: 1, subject: 'Kimyo', room: '', teacher: '', type: 'Seminar' as const };
    expect(findConflict(existing, { ...base, start: '11:00', end: '12:00' })?.id).toBe('m');
    expect(findConflict(existing, { ...base, start: '11:50', end: '12:30' })).toBeUndefined();
    expect(findConflict(existing, { ...base, day: 2, start: '11:00', end: '12:00' })).toBeUndefined();
    // tahrirlashda darsning o'zi bilan to'qnashmaydi
    expect(findConflict(existing, { ...base, start: '10:30', end: '11:50' }, 'm')).toBeUndefined();
  });

  test('forma tekshiruvi', () => {
    const base = { day: 1, subject: 'Kimyo', room: '', teacher: '', type: 'Seminar' as const, start: '12:00', end: '13:00' };
    expect(validateLesson(base, [])).toBeNull();
    expect(validateLesson({ ...base, subject: '  ' }, [])).toMatch(/Fan nomini/);
    expect(validateLesson({ ...base, end: '11:00' }, [])).toMatch(/keyin/);
  });
});

describe('Vazifalar', () => {
  const today = toISODate(new Date());

  test('muddati yaqin va muhim vazifa tepada, muddatsiz pastda', () => {
    const sorted = sortTasks([
      task({ id: 'none' }),
      task({ id: 'late-low', dueDate: addDaysISO(3), priority: 'past' }),
      task({ id: 'soon-high', dueDate: addDaysISO(1), priority: 'yuqori' }),
      task({ id: 'soon-low', dueDate: addDaysISO(1), priority: 'past' }),
    ]);
    expect(sorted.map((t) => t.id)).toEqual(['soon-high', 'soon-low', 'late-low', 'none']);
  });

  test('guruhlash', () => {
    const groups = groupActiveTasks([
      task({ id: 'o', dueDate: addDaysISO(-2) }),
      task({ id: 'b', dueDate: today }),
      task({ id: 'e', dueDate: addDaysISO(1) }),
      task({ id: 'h', dueDate: addDaysISO(5) }),
      task({ id: 'k', dueDate: addDaysISO(30) }),
      task({ id: 'm' }),
    ]);
    expect(groups.map((g) => [g.key, g.tasks.map((t) => t.id).join()])).toEqual([
      ['overdue', 'o'], ['today', 'b'], ['tomorrow', 'e'], ['week', 'h'], ['later', 'k'], ['none', 'm'],
    ]);
  });

  test('bosh sahifa: faqat bugungi va muddati o‘tgan, bajarilmagan', () => {
    const urgent = getUrgentTasks([
      task({ id: 'a', dueDate: today }),
      task({ id: 'b', dueDate: addDaysISO(-1) }),
      task({ id: 'c', dueDate: addDaysISO(1) }),
      task({ id: 'd', dueDate: today, done: true }),
      task({ id: 'e' }),
    ]);
    expect(urgent.map((t) => t.id).sort()).toEqual(['a', 'b']);
  });
});

describe('Moliya', () => {
  const list = [
    tx({ id: '1', type: 'daromad', amount: 1_500_000, category: 'stipendiya', date: '2026-11-01' }),
    tx({ id: '2', amount: 25_000, category: 'ovqat', date: '2026-11-28' }),
    tx({ id: '3', amount: 5_000, category: 'transport', date: '2026-11-27' }),
    tx({ id: '4', amount: 100_000, category: 'kiyim', date: '2026-10-15' }),
  ];

  test('balans — barcha oylar bo‘yicha', () => {
    expect(getBalance(list)).toBe(1_500_000 - 25_000 - 5_000 - 100_000);
  });

  test('oy bo‘yicha yig‘indi', () => {
    const nov = filterByMonth(list, '2026-11');
    expect(nov).toHaveLength(3);
    expect(sumByType(nov)).toEqual({ income: 1_500_000, expense: 30_000 });
  });

  test('kategoriyalar kattasidan kichigiga', () => {
    const byCat = expensesByCategory(filterByMonth(list, '2026-11'));
    expect(byCat.map((c) => [c.category.key, c.total])).toEqual([['ovqat', 25_000], ['transport', 5_000]]);
  });

  test('sana bo‘yicha guruhlash, yangisi tepada', () => {
    expect(groupByDate(list).map((g) => g.date)).toEqual(['2026-11-28', '2026-11-27', '2026-11-01', '2026-10-15']);
  });
});

describe('Pul va sana formatlari', () => {
  test('pul', () => {
    expect(formatMoney(1_250_000)).toBe('1 250 000 so‘m');
    expect(formatMoney(-25_000)).toBe('−25 000 so‘m');
    expect(formatAmountInput('1a25 0000')).toBe('1 250 000');
    expect(formatAmountInput('000')).toBe('0');
    expect(parseAmountInput('1 250 000')).toBe(1_250_000);
  });

  test('sana', () => {
    expect(displayToISO('28.11.2026')).toBe('2026-11-28');
    expect(displayToISO('31.02.2026')).toBeNull(); // bunday sana yo'q
    expect(displayToISO('2026-11-28')).toBeNull();
    expect(isoToDisplay('2026-12-01')).toBe('01.12.2026');
    expect(daysBetween('2026-11-28', '2026-12-01')).toBe(3);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2); // yozgi vaqtga o'tishda ham to'g'ri
  });
});
