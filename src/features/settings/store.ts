// SOZLAMALAR STORE — foydalanuvchi sozlamalari.
// (AI kaliti bu yerda EMAS — u himoyalangan omborda: src/lib/secureKey.ts)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions, type Migrations } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';

export type AiLanguage = 'uz' | 'ru' | 'en';
export type ThemeMode = 'system' | 'light' | 'dark';

export type ReminderSettings = {
  enabled: boolean; // umumiy kalit (ruxsat berilgandagina true bo'ladi)
  lessonMinutes: number; // darsdan necha daqiqa oldin: 0 (o'chiq), 5, 15, 30, 60
  tasks: boolean; // vazifa muddati: bir kun oldin va o'sha kuni
  exams: boolean; // imtihondan 3 kun va 1 kun oldin
  time: string; // vazifa/imtihon eslatmalari vaqti, "09:00"
};

export const DEFAULT_REMINDERS: ReminderSettings = { enabled: false, lessonMinutes: 15, tasks: true, exams: true, time: '09:00' };

export const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Avtomatik' },
  { value: 'light', label: 'Yorug‘' },
  { value: 'dark', label: 'Qorong‘i' },
];

export const AI_LANGUAGES: { value: AiLanguage; label: string }[] = [
  { value: 'uz', label: 'O‘zbekcha' },
  { value: 'ru', label: 'Ruscha' },
  { value: 'en', label: 'Inglizcha' },
];

type SettingsState = {
  name: string; // Bosh sahifadagi salomlashish uchun
  aiLanguage: AiLanguage; // AI qaysi tilda javob beradi (standart — o'zbekcha)
  biometricLock: boolean; // Face ID / barmoq izi bilan qulflash (v2 da qo'shilgan)
  themeMode: ThemeMode; // ko'rinish: tizim bo'yicha / yorug' / qorong'i (v3 da qo'shilgan)
  reminders: ReminderSettings; // eslatmalar (v4 da qo'shilgan)
  aiModel: string; // 'auto' yoki aniq model id si (v5 da qo'shilgan)
  setName: (name: string) => void;
  setAiLanguage: (lang: AiLanguage) => void;
  setBiometricLock: (enabled: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setReminders: (patch: Partial<ReminderSettings>) => void;
  setAiModel: (model: string) => void;
};

// Sozlamalar migratsiyalari
export const SETTINGS_MIGRATIONS: Migrations = {
  // v1 → v2: biometrik qulf qo'shildi (eski foydalanuvchilarda o'chiq holda boshlanadi)
  2: (s) => ({ ...s, biometricLock: false }),
  // v2 → v3: ko'rinish rejimi qo'shildi (standart — telefon sozlamasiga mos)
  3: (s) => ({ ...s, themeMode: 'system' }),
  // v3 → v4: eslatmalar sozlamasi (o'chiq holda — ruxsat so'ralgandan keyin yoqiladi)
  4: (s) => ({ ...s, reminders: DEFAULT_REMINDERS }),
  // v4 → v5: AI model tanlovi (standart — Auto Mode)
  5: (s) => ({ ...s, aiModel: 'auto' }),
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      name: '',
      aiLanguage: 'uz',
      biometricLock: false,
      themeMode: 'system',
      reminders: DEFAULT_REMINDERS,
      aiModel: 'auto',
      setName: (name) => set({ name }),
      setAiLanguage: (aiLanguage) => set({ aiLanguage }),
      setBiometricLock: (biometricLock) => set({ biometricLock }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setReminders: (patch) => set((s) => ({ reminders: { ...s.reminders, ...patch } })),
      setAiModel: (aiModel) => set({ aiModel }),
    }),
    persistOptions<SettingsState>({ name: STORAGE_KEYS.settings, version: 5, migrations: SETTINGS_MIGRATIONS }),
  ),
);
