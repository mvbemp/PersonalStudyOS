// TELEFON XOTIRASI — barcha bo'limlar ma'lumotni shu orqali saqlaydi.
//
// AsyncStorage — telefondagi kichik "kalit → qiymat" ombori.
// Ilova yopilib, qayta ochilganda ham ma'lumotlar saqlanib qoladi.
//
// HIMOYA: agar saqlangan ma'lumot buzilgan bo'lsa (o'qib bo'lmasa), uni o'chirib
// yubormaymiz — avval "pso.xavfsiz-nusxa.*" kalitiga ko'chirib qo'yamiz.
// Shunda keyinroq qo'lda tiklash mumkin bo'ladi.

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PersistStorage, StorageValue } from 'zustand/middleware';

// Har bir bo'lim o'z kaliti bilan saqlanadi, aralashib ketmaydi
export const STORAGE_KEYS = {
  schedule: 'pso.schedule',
  study: 'pso.study',
  finance: 'pso.finance',
  documents: 'pso.documents',
  chat: 'pso.chat',
  settings: 'pso.settings',
  aiLog: 'pso.ai-log',
  planner: 'pso.planner',
  focus: 'pso.focus',
  memory: 'pso.ai-xotira',
  studyDocs: 'pso.oquv-hujjatlar',
  quizzes: 'pso.testlar',
  flashcards: 'pso.kartochkalar',
  academic: 'pso.akademik',
  examPrep: 'pso.imtihon-tayyorlov',
} as const;

export const RESCUE_PREFIX = 'pso.xavfsiz-nusxa.';

// Buzilgan yoki o'qib bo'lmaydigan ma'lumotni alohida kalitga ko'chirib qo'yadi
export async function rescueRawValue(key: string, raw: string, reason: string): Promise<void> {
  try {
    await AsyncStorage.setItem(`${RESCUE_PREFIX}${key}.${Date.now()}`, JSON.stringify({ reason, raw }));
  } catch {
    // xotira to'lgan bo'lsa ham ilova yiqilmasin
  }
}

export const appStorage: PersistStorage<unknown> = {
  getItem: async (name) => {
    const raw = await AsyncStorage.getItem(name);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as StorageValue<unknown>;
    } catch {
      // Buzilgan JSON: asl matnni saqlab qo'yamiz, ilova esa bo'sh holatdan boshlaydi
      await rescueRawValue(name, raw, 'JSON o‘qilmadi');
      return null;
    }
  },
  setItem: async (name, value) => {
    await AsyncStorage.setItem(name, JSON.stringify(value));
  },
  removeItem: async (name) => {
    await AsyncStorage.removeItem(name);
  },
};

// Saqlab qo'yilgan xavfsiz nusxalar soni (Sozlamalarda ko'rsatish uchun)
export async function listRescuedKeys(): Promise<string[]> {
  const keys = await AsyncStorage.getAllKeys();
  return keys.filter((k) => k.startsWith(RESCUE_PREFIX));
}
