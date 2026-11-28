// SOZLAMALAR STORE — foydalanuvchi sozlamalari.
// (AI kaliti bu yerda EMAS — u himoyalangan omborda: src/lib/secureKey.ts)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';

export type AiLanguage = 'uz' | 'ru' | 'en';

export const AI_LANGUAGES: { value: AiLanguage; label: string }[] = [
  { value: 'uz', label: 'O‘zbekcha' },
  { value: 'ru', label: 'Ruscha' },
  { value: 'en', label: 'Inglizcha' },
];

type SettingsState = {
  name: string; // Bosh sahifadagi salomlashish uchun
  aiLanguage: AiLanguage; // AI qaysi tilda javob beradi (standart — o'zbekcha)
  setName: (name: string) => void;
  setAiLanguage: (lang: AiLanguage) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      name: '',
      aiLanguage: 'uz',
      setName: (name) => set({ name }),
      setAiLanguage: (aiLanguage) => set({ aiLanguage }),
    }),
    persistOptions<SettingsState>({ name: STORAGE_KEYS.settings, version: 1 }),
  ),
);
