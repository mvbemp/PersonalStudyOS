// XAVFSIZLIK TESTLARI: biometrik qulf mantig'i, sozlamalar migratsiyasi, kalitni yashirish.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { describe, expect, test } from '@jest/globals';
import { SETTINGS_MIGRATIONS, useSettingsStore } from '@/features/settings/store';
import { RELOCK_AFTER_MS, shouldRelock } from '@/lib/biometric';
import { runMigrations } from '@/lib/persist';
import { maskApiKey } from '@/lib/secureKey';
import { STORAGE_KEYS } from '@/lib/storage';

describe('Biometrik qulf', () => {
  const now = 1_000_000;
  test('qulf o‘chiq bo‘lsa — hech qachon qulflanmaydi', () => {
    expect(shouldRelock(false, now - 10 * RELOCK_AFTER_MS, now)).toBe(false);
  });
  test('qisqa vaqt fonda turilsa — qulflanmaydi', () => {
    expect(shouldRelock(true, now - 5_000, now)).toBe(false);
  });
  test('30 soniyadan ko‘p fonda turilsa — qayta qulflanadi', () => {
    expect(shouldRelock(true, now - RELOCK_AFTER_MS, now)).toBe(true);
  });
  test('fonga o‘tilmagan bo‘lsa — qulflanmaydi', () => {
    expect(shouldRelock(true, null, now)).toBe(false);
  });
});

describe('Sozlamalar migratsiyasi v1 → v2', () => {
  test('eski sozlamalar saqlanadi, qulf o‘chiq holda qo‘shiladi', () => {
    expect(runMigrations({ name: 'Jasur', aiLanguage: 'ru' }, 1, 2, SETTINGS_MIGRATIONS)).toEqual({
      name: 'Jasur',
      aiLanguage: 'ru',
      biometricLock: false,
    });
  });

  test('haqiqiy store orqali: v1 da saqlangan ism yo‘qolmaydi', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify({ version: 1, state: { name: 'Jasur', aiLanguage: 'uz' } }));
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().name).toBe('Jasur');
    expect(useSettingsStore.getState().biometricLock).toBe(false);
  });
});

describe('API kalitni ko‘rsatish', () => {
  test('ekranda faqat boshi va oxiri ko‘rinadi', () => {
    const fakeKey = 'AQ.SOXTA-TEST-KALIT-1234567890abcdefghijklmnopqrstuv';
    const masked = maskApiKey(fakeKey);
    expect(masked).not.toContain(fakeKey.slice(10, 40));
    expect(masked.length).toBeLessThan(15);
  });
});
