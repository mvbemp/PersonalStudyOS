// DARS JADVALI STORE — jadvalning "miyasi".
//
// Bu yerda:
//  • lessons — barcha darslar ro'yxati
//  • addLesson / updateLesson / deleteLesson / clearAll — ular bilan ishlash amallari
//  • replaceWeek / undoReplace — rasmdan o'qilgan yangi haftalik jadvalni qo'yish va qaytarish
//
// "persist" — store'ni telefon xotirasiga avtomatik saqlaydi va
// ilova qayta ochilganda o'qib oladi. Biz qo'lda hech narsa saqlamaymiz.
//
// Ekranlarda ishlatish:
//   const lessons = useScheduleStore((s) => s.lessons);
//   const addLesson = useScheduleStore((s) => s.addLesson);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import { sampleLessons } from './sampleData';
import type { Lesson, LessonInput } from './types';

// Rasmdan jadval o'qish sozlamalari va oxirgi almashtirish (qaytarish uchun eski jadval saqlanadi)
export type PhotoImportState = {
  group: string; // guruh nomi — rasmda bir nechta guruh bo'lsa, AI faqat shuni oladi
  aiConsent: boolean; // jadval rasmini AI'ga yuborishga ruxsat (bir marta so'raladi)
  sundayReminder: boolean; // har yakshanba "yangi hafta jadvalini yuboring" eslatmasi
  lastImportAt: number | null; // oxirgi marta rasmdan yangilangan vaqt
  previous: Lesson[] | null; // almashtirishdan oldingi jadval ("Bekor qilish" uchun)
};

type ScheduleState = {
  lessons: Lesson[];
  hasHydrated: boolean; // xotiradan o'qib bo'lindimi? (o'qilguncha ekranda eski ma'lumot chaqnamasligi uchun)
  photo: PhotoImportState;

  addLesson: (input: LessonInput) => string; // yangi darsning id si
  updateLesson: (id: string, input: LessonInput) => void;
  deleteLesson: (id: string) => void;
  clearAll: () => void;
  // Rasmdan o'qilgan darslarni qo'yadi: days berilsa — faqat shu kunlar almashtiriladi, aks holda butun hafta
  replaceWeek: (inputs: LessonInput[], days?: number[]) => void;
  undoReplace: () => boolean; // oxirgi almashtirishni qaytaradi
  setPhoto: (patch: Partial<PhotoImportState>) => void;
};

const DEFAULT_PHOTO: PhotoImportState = { group: '', aiConsent: false, sundayReminder: true, lastImportAt: null, previous: null };

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set, get) => ({
      lessons: sampleLessons, // birinchi ochilishda namuna darslar
      hasHydrated: false,
      photo: DEFAULT_PHOTO,

      addLesson: (input) => {
        const id = createId();
        set((state) => ({ lessons: [...state.lessons, { ...input, id }] }));
        return id;
      },

      updateLesson: (id, input) =>
        set((state) => ({
          lessons: state.lessons.map((l) => (l.id === id ? { ...input, id } : l)),
        })),

      deleteLesson: (id) =>
        set((state) => ({ lessons: state.lessons.filter((l) => l.id !== id) })),

      clearAll: () => set({ lessons: [] }),

      replaceWeek: (inputs, days) =>
        set((state) => ({
          lessons: [
            ...(days ? state.lessons.filter((l) => !days.includes(l.day)) : []),
            ...inputs.map((input) => ({ ...input, id: createId() })),
          ],
          photo: { ...state.photo, previous: state.lessons, lastImportAt: Date.now() },
        })),

      undoReplace: () => {
        const prev = get().photo.previous;
        if (!prev) return false;
        set((state) => ({ lessons: prev, photo: { ...state.photo, previous: null, lastImportAt: null } }));
        return true;
      },

      setPhoto: (patch) => set((state) => ({ photo: { ...state.photo, ...patch } })),
    }),
    persistOptions<ScheduleState, { lessons: Lesson[]; photo: PhotoImportState }>({
      name: STORAGE_KEYS.schedule,
      version: 2,
      // 2-versiya: rasmdan jadval o'qish sozlamalari qo'shildi
      migrations: { 2: (old) => ({ ...old, photo: DEFAULT_PHOTO }) },
      // Darslar va rasm sozlamalari saqlanadi (hasHydrated — vaqtinchalik belgi, saqlanmaydi)
      partialize: (state) => ({ lessons: state.lessons, photo: state.photo }),
      onHydrated: () => useScheduleStore.setState({ hasHydrated: true }),
    }),
  ),
);

// Bitta darsni ID bo'yicha topish (tahrirlash ekrani uchun)
export function useLesson(id: string | undefined): Lesson | undefined {
  return useScheduleStore((s) => (id ? s.lessons.find((l) => l.id === id) : undefined));
}
