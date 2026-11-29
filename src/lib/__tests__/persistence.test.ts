// SAQLASH TIZIMI TESTLARI: versiyalash, migratsiya, buzilgan ma'lumotdan himoya, zaxira nusxa.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';

import { CHAT_MIGRATIONS, useChatStore } from '@/features/ai/store';
import { useFinanceStore } from '@/features/finance/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { createBackup, getAutoSnapshot, restoreBackup, validateBackup } from '@/lib/backup';
import { runMigrations } from '@/lib/persist';
import { __setEngineForTests, appStorage, flushPendingWrites, listRescuedKeys, STORAGE_KEYS } from '@/lib/storage';

// (jest.mock chaqiruvlari import'lardan oldin avtomatik bajariladi)
// Fayl/ulashish modullari bu testlarda kerak emas (ular faqat telefonda ishlaydi)
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));

beforeEach(async () => {
  await flushPendingWrites();
  __setEngineForTests(null); // kutilayotgan yozuvlar tozalanadi, ombor qayta tanlanadi
  await AsyncStorage.clear();
});

describe('Migratsiyalar', () => {
  test('ketma-ket bajariladi: 1 → 2 → 3', () => {
    const result = runMigrations({ a: 1 }, 1, 3, {
      2: (s) => ({ ...s, b: 2 }),
      3: (s) => ({ ...s, c: (s.b as number) + 1 }),
    });
    expect(result).toEqual({ a: 1, b: 2, c: 3 });
  });

  test('joriy versiyadan eski migratsiyalar qayta bajarilmaydi', () => {
    const step = jest.fn((s: Record<string, unknown>) => s);
    runMigrations({}, 2, 3, { 2: step, 3: (s) => s });
    expect(step).not.toHaveBeenCalled();
  });

  test('chat v1 (Claude davri) → v2: xabarlar saqlanadi, apiHistory olib tashlanadi', () => {
    const v1 = { messages: [{ id: '1', role: 'user', text: 'Salom', createdAt: 1 }], apiHistory: [{ role: 'user' }] };
    expect(runMigrations(v1, 1, 2, CHAT_MIGRATIONS)).toEqual({ messages: v1.messages });
  });

  test('chat v1 ma’lumoti haqiqiy store orqali ochilganda xabarlar yo‘qolmaydi (v3 suhbatlar)', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEYS.chat,
      JSON.stringify({ version: 1, state: { messages: [{ id: 'm', role: 'user', text: 'Eski xabar', createdAt: 1 }], apiHistory: [] } }),
    );
    await useChatStore.persist.rehydrate();
    const { conversations, activeId } = useChatStore.getState();
    expect(conversations).toHaveLength(1); // v1 → v2 → v3: bitta suhbatga ko'chdi
    expect(activeId).toBe(conversations[0].id);
    expect(conversations[0].messages.map((m) => m.text)).toEqual(['Eski xabar']);
  });
});

describe('Mavjud ma’lumotlar saqlanadi', () => {
  test('oldingi versiyada saqlangan darslar yangi tizimda o‘zgarmasdan ochiladi', async () => {
    const lessons = [{ id: 'x', day: 2, start: '09:00', end: '10:20', subject: 'Fizika', room: '1', teacher: 'T', type: 'Seminar' }];
    await AsyncStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify({ version: 1, state: { lessons } }));
    await useScheduleStore.persist.rehydrate();
    expect(useScheduleStore.getState().lessons).toEqual(lessons);
    expect(useScheduleStore.getState().hasHydrated).toBe(true);
  });
});

describe('Buzilgan ma’lumotdan himoya', () => {
  test('JSON buzilgan bo‘lsa, asl matn xavfsiz nusxaga ko‘chiriladi', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.finance, '{"state":{"transactions":[{"amount":5');
    const value = await appStorage.getItem(STORAGE_KEYS.finance);
    expect(value).toBeNull();
    const rescued = await listRescuedKeys();
    expect(rescued).toHaveLength(1);
    const saved = JSON.parse((await AsyncStorage.getItem(rescued[0]))!);
    expect(saved.raw).toContain('"amount":5');
  });
});

describe('Zaxira nusxa', () => {
  test('to‘liq aylanish: zaxira → o‘chirish → tiklash', async () => {
    useStudyStore.getState().addTask({ title: 'Referat', subject: '', dueDate: null, priority: 'orta', note: '' });
    useFinanceStore.getState().addTransaction({ type: 'xarajat', amount: 25000, category: 'ovqat', date: '2026-11-28', note: 'tushlik' });
    await flushPendingWrites(); // kechiktirilgan yozuvlar saqlanadi

    const backup = await createBackup();
    expect(validateBackup(backup)).toBeNull();

    useStudyStore.getState().clearAll();
    useFinanceStore.getState().clearAll();
    await flushPendingWrites();
    expect(useStudyStore.getState().tasks).toHaveLength(0);

    await restoreBackup(backup);
    expect(useStudyStore.getState().tasks.map((t) => t.title)).toEqual(['Referat']);
    expect(useFinanceStore.getState().transactions[0].amount).toBe(25000);
  });

  test('tiklashdan oldin joriy holat avtomatik saqlanadi', async () => {
    useStudyStore.getState().addTask({ title: 'Joriy vazifa', subject: '', dueDate: null, priority: 'orta', note: '' });
    await flushPendingWrites();
    const empty = { app: 'PersonalStudyOS' as const, format: 1, createdAt: new Date().toISOString(), sections: {} };
    await restoreBackup(empty);
    const snap = await getAutoSnapshot();
    expect(JSON.stringify(snap?.sections.study)).toContain('Joriy vazifa');
  });

  test('noto‘g‘ri fayllar rad etiladi', () => {
    expect(validateBackup(null)).toMatch(/zaxirasi emas/);
    expect(validateBackup({ app: 'Boshqa' })).toMatch(/zaxirasi emas/);
    expect(validateBackup({ app: 'PersonalStudyOS', format: 99, sections: {} })).toMatch(/yangiroq/);
    expect(validateBackup({ app: 'PersonalStudyOS', format: 1, sections: { study: { version: 'x' } } })).toMatch(/buzilgan/);
  });
});
