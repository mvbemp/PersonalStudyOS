// YANGI DIZAYN MANTIG'I TESTLARI: qidiruv, imtihon, kunlik progress, migratsiyalar.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { describe, expect, test } from '@jest/globals';
import type { Transaction } from '@/features/finance/types';
import type { Lesson } from '@/features/schedule/types';
import { SETTINGS_MIGRATIONS, useSettingsStore } from '@/features/settings/store';
import { STUDY_MIGRATIONS, useStudyStore } from '@/features/study/store';
import type { Task } from '@/features/study/types';
import { getDailyTaskProgress, getNextExam } from '@/features/study/utils';
import { addDaysISO } from '@/lib/dates';
import { runMigrations } from '@/lib/persist';
import { normalize, searchAll } from '@/lib/search';
import { STORAGE_KEYS } from '@/lib/storage';

const task = (o: Partial<Task>): Task => ({
  id: 't', title: 'V', kind: 'vazifa', subject: '', dueDate: null, priority: 'orta', note: '', done: false, createdAt: 0, completedAt: null, ...o,
});
const lesson: Lesson = { id: 'L', day: 1, start: '08:30', end: '09:50', subject: 'O‘zbekiston tarixi', room: '401', teacher: 'Yusupova', type: 'Seminar' };
const tx: Transaction = { id: 'X', type: 'xarajat', amount: 25000, category: 'ovqat', date: '2026-11-28', note: 'tushlik', createdAt: 0 };

describe('Umumiy qidiruv', () => {
  const data = {
    lessons: [lesson],
    tasks: [task({ id: 'T1', title: 'Referat yozish', subject: 'Falsafa' }), task({ id: 'T2', title: 'Yakuniy', kind: 'imtihon' })],
    transactions: [tx],
    notes: [{ id: 'N', title: 'Integrallar', subject: 'Matematika', body: 'Hosilaga teskari amal', createdAt: 0, updatedAt: 0 }],
    files: [{ id: 'F', name: 'Falsafa_maruza.pdf', uri: '', size: 1, mimeType: null, addedAt: 0 }],
  };

  test('o‘zbek apostroflari farqi hisobga olinmaydi (o‘ = o\' = oʻ)', () => {
    expect(normalize("O'zbekiston")).toBe(normalize('Oʻzbekiston'));
    expect(searchAll("o'zbekiston", data).map((r) => r.id)).toEqual(['L']);
  });

  test('barcha bo‘limlardan topadi', () => {
    expect(searchAll('falsafa', data).map((r) => `${r.kind}:${r.id}`)).toEqual(['vazifa:T1', 'fayl:F']);
    expect(searchAll('tushlik', data)[0].kind).toBe('moliya');
    expect(searchAll('teskari', data)[0].id).toBe('N');
    expect(searchAll('imtihon', data).map((r) => r.id)).toEqual(['T2']);
  });

  test('1 ta harf bilan qidirmaydi', () => {
    expect(searchAll('a', data)).toEqual([]);
  });
});

describe('Bosh sahifa bloklari', () => {
  test('eng yaqin imtihon: o‘tganlari va bajarilganlari hisobga olinmaydi', () => {
    const exam = getNextExam([
      task({ id: 'old', kind: 'imtihon', dueDate: addDaysISO(-1) }),
      task({ id: 'done', kind: 'imtihon', dueDate: addDaysISO(1), done: true }),
      task({ id: 'later', kind: 'imtihon', dueDate: addDaysISO(9) }),
      task({ id: 'soon', kind: 'imtihon', dueDate: addDaysISO(3) }),
      task({ id: 'task', kind: 'vazifa', dueDate: addDaysISO(1) }),
    ]);
    expect(exam?.id).toBe('soon');
  });

  test('kunlik progress: bugun bajarilganlar va bugungi qolganlar', () => {
    const now = new Date();
    const p = getDailyTaskProgress(
      [
        task({ id: 'a', done: true, completedAt: now.getTime() }),
        task({ id: 'b', done: true, completedAt: now.getTime() - 3 * 86_400_000 }), // kecha emas — hisobga olinmaydi
        task({ id: 'c', dueDate: addDaysISO(0) }),
        task({ id: 'd', dueDate: addDaysISO(-2) }),
        task({ id: 'e', dueDate: addDaysISO(5) }),
      ],
      now,
    );
    expect(p).toEqual({ done: 1, total: 3 });
  });
});

describe('Migratsiyalar', () => {
  test('vazifalar v1 → v2: eski vazifalar "vazifa" turiga o‘tadi, ma’lumot saqlanadi', async () => {
    const old = { title: 'Eski referat', subject: '', dueDate: null, priority: 'orta', note: '', done: false, createdAt: 1, completedAt: null, id: 'o' };
    expect(runMigrations({ tasks: [old] }, 1, 2, STUDY_MIGRATIONS)).toEqual({ tasks: [{ ...old, kind: 'vazifa' }] });

    await AsyncStorage.setItem(STORAGE_KEYS.study, JSON.stringify({ version: 1, state: { tasks: [old] } }));
    await useStudyStore.persist.rehydrate();
    expect(useStudyStore.getState().tasks[0]).toMatchObject({ title: 'Eski referat', kind: 'vazifa' });
  });

  test('sozlamalar v2 → v3: ko‘rinish "avtomatik" bo‘ladi', async () => {
    expect(runMigrations({ name: 'J', biometricLock: true }, 2, 3, SETTINGS_MIGRATIONS)).toEqual({ name: 'J', biometricLock: true, themeMode: 'system' });
    await AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify({ version: 1, state: { name: 'Jasur', aiLanguage: 'uz' } }));
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState()).toMatchObject({ name: 'Jasur', biometricLock: false, themeMode: 'system' });
  });
});
