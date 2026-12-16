// HERO ULANISHI HOLATI (parol bu yerda EMAS — credentials.ts himoyalangan omborda).

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';

export type HeroSyncReport = {
  at: number;
  week: string; // dushanba sanasi
  lessons: number | null; // null — bu bo'lim olinmadi
  exams: number | null;
  homework: number | null;
  scheduleChanged: boolean;
  errors: string[]; // bo'limlar bo'yicha xatolar (masalan, "Uy vazifalari: 403")
};

type HeroState = {
  universityId: string;
  connected: boolean;
  login: string; // ko'rsatish uchun (parol emas)
  autoSync: boolean;
  lastSync: HeroSyncReport | null;
  lastError: string | null;
  diagnostics: string | null; // javoblarning tuzilishi (qiymatlarsiz) — xato bo'lsa dasturchiga yuborish uchun
  set: (patch: Partial<Omit<HeroState, 'set'>>) => void;
};

export const useHeroStore = create<HeroState>()(
  persist(
    (set) => ({
      universityId: 'kokand',
      connected: false,
      login: '',
      autoSync: true,
      lastSync: null,
      lastError: null,
      diagnostics: null,
      set: (patch) => set(patch),
    }),
    persistOptions<HeroState>({ name: STORAGE_KEYS.hero, version: 1 }),
  ),
);
