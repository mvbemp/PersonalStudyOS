// TELEFON XOTIRASI — barcha bo'limlar ma'lumotni shu orqali saqlaydi.
//
// AsyncStorage — telefondagi kichik "kalit → qiymat" ombori.
// Ilova yopilib, qayta ochilganda ham ma'lumotlar saqlanib qoladi.
// Kelajakda boshqa saqlash usuliga (masalan, server) o'tsak, faqat shu faylni o'zgartiramiz.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

export const appStorage = createJSONStorage(() => AsyncStorage);

// Har bir bo'lim o'z kaliti bilan saqlanadi, aralashib ketmaydi
export const STORAGE_KEYS = {
  schedule: 'pso.schedule',
  study: 'pso.study',
  finance: 'pso.finance',
  documents: 'pso.documents',
  chat: 'pso.chat',
  settings: 'pso.settings',
} as const;
