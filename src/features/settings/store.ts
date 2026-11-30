// SOZLAMALAR STORE — foydalanuvchi sozlamalari.
// (AI kaliti bu yerda EMAS — u himoyalangan omborda: src/lib/secureKey.ts)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions, type Migrations } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { AccentId } from '@/theme/palette';
import { DEFAULT_AI_NAME, DEFAULT_HOME_LAYOUT, type AiAvatarId, type AiLength, type AiTone, type FontScale, type HomeLayout } from './personalization';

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
  // v6: shaxsiylashtirish va qidiruv tarixi
  accent: AccentId;
  fontScale: FontScale;
  home: HomeLayout;
  aiName: string;
  aiAvatar: AiAvatarId;
  aiLength: AiLength;
  aiTone: AiTone;
  searchHistory: string[];
  setName: (name: string) => void;
  setAiLanguage: (lang: AiLanguage) => void;
  setBiometricLock: (enabled: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setReminders: (patch: Partial<ReminderSettings>) => void;
  setAiModel: (model: string) => void;
  setLook: (patch: Partial<Pick<SettingsState, 'accent' | 'fontScale' | 'home' | 'aiName' | 'aiAvatar' | 'aiLength' | 'aiTone'>>) => void;
  setSearchHistory: (history: string[]) => void;
};

const V6_DEFAULTS = {
  accent: 'kok' as AccentId,
  fontScale: 1 as FontScale,
  home: DEFAULT_HOME_LAYOUT,
  aiName: DEFAULT_AI_NAME,
  aiAvatar: 'robot' as AiAvatarId,
  aiLength: 'odatiy' as AiLength,
  aiTone: 'dostona' as AiTone,
  searchHistory: [] as string[],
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
  // v5 → v6: shaxsiylashtirish (hammasi odatiy qiymat bilan — ko'rinish o'zgarmaydi)
  6: (s) => ({ ...s, ...V6_DEFAULTS }),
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
      ...V6_DEFAULTS,
      setName: (name) => set({ name }),
      setAiLanguage: (aiLanguage) => set({ aiLanguage }),
      setBiometricLock: (biometricLock) => set({ biometricLock }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setReminders: (patch) => set((s) => ({ reminders: { ...s.reminders, ...patch } })),
      setAiModel: (aiModel) => set({ aiModel }),
      setLook: (patch) => set(patch),
      setSearchHistory: (searchHistory) => set({ searchHistory }),
    }),
    persistOptions<SettingsState>({ name: STORAGE_KEYS.settings, version: 6, migrations: SETTINGS_MIGRATIONS }),
  ),
);
