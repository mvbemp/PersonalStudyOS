// SOZLAMALAR STORE — foydalanuvchi sozlamalari.
// (AI kaliti bu yerda EMAS — u himoyalangan omborda: src/lib/secureKey.ts)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions, type Migrations } from '@/lib/persist';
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
  biometricLock: boolean; // Face ID / barmoq izi bilan qulflash (v2 da qo'shilgan)
  setName: (name: string) => void;
  setAiLanguage: (lang: AiLanguage) => void;
  setBiometricLock: (enabled: boolean) => void;
};

// Sozlamalar migratsiyalari
export const SETTINGS_MIGRATIONS: Migrations = {
  // v1 → v2: biometrik qulf qo'shildi (eski foydalanuvchilarda o'chiq holda boshlanadi)
  2: (s) => ({ ...s, biometricLock: false }),
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      name: '',
      aiLanguage: 'uz',
      biometricLock: false,
      setName: (name) => set({ name }),
      setAiLanguage: (aiLanguage) => set({ aiLanguage }),
      setBiometricLock: (biometricLock) => set({ biometricLock }),
    }),
    persistOptions<SettingsState>({ name: STORAGE_KEYS.settings, version: 2, migrations: SETTINGS_MIGRATIONS }),
  ),
);
