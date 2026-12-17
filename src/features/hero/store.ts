// HERO ULANISHI HOLATI (parol bu yerda EMAS — credentials.ts himoyalangan omborda).

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { HeroCourse, HeroCourseDetail, HeroProfile, HeroSemester, HeroSubjectSummary } from './map';

export type HeroSyncReport = {
  at: number;
  week: string; // dushanba sanasi
  profile?: boolean; // profil olindimi
  lessons: number | null; // null — bu bo'lim olinmadi
  exams: number | null;
  homework: number | null;
  grades?: number | null; // baholar soni
  courses?: number | null; // kurslar soni
  attendance?: number | null; // davomat yozuvlari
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
  profile: HeroProfile | null; // Hero'dagi shaxsiy va o'qish ma'lumotlari (faqat shu qurilmada)
  gradebook: { semester: HeroSemester; subjects: HeroSubjectSummary[] } | null; // fanlar bo'yicha ballar va davomat
  courses: HeroCourse[]; // joriy semestr fanlari (kurslar)
  courseDetails: Record<string, { at: number; detail: HeroCourseDetail }>; // fan sahifasi keshi (ochilganda yuklanadi)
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
      profile: null,
      gradebook: null,
      courses: [],
      courseDetails: {},
      set: (patch) => set(patch),
    }),
    persistOptions<HeroState>({ name: STORAGE_KEYS.hero, version: 1 }),
  ),
);
