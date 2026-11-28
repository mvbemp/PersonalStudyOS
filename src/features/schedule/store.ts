// DARS JADVALI STORE — jadvalning "miyasi".
//
// Bu yerda:
//  • lessons — barcha darslar ro'yxati
//  • addLesson / updateLesson / deleteLesson / clearAll — ular bilan ishlash amallari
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

type ScheduleState = {
  lessons: Lesson[];
  hasHydrated: boolean; // xotiradan o'qib bo'lindimi? (o'qilguncha ekranda eski ma'lumot chaqnamasligi uchun)

  addLesson: (input: LessonInput) => string; // yangi darsning id si
  updateLesson: (id: string, input: LessonInput) => void;
  deleteLesson: (id: string) => void;
  clearAll: () => void;
};

export const useScheduleStore = create<ScheduleState>()(
  persist(
    (set) => ({
      lessons: sampleLessons, // birinchi ochilishda namuna darslar
      hasHydrated: false,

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
    }),
    persistOptions<ScheduleState, { lessons: Lesson[] }>({
      name: STORAGE_KEYS.schedule,
      version: 1,
      // Faqat darslarni saqlaymiz (hasHydrated — vaqtinchalik belgi, saqlanmaydi)
      partialize: (state) => ({ lessons: state.lessons }),
      onHydrated: () => useScheduleStore.setState({ hasHydrated: true }),
    }),
  ),
);

// Bitta darsni ID bo'yicha topish (tahrirlash ekrani uchun)
export function useLesson(id: string | undefined): Lesson | undefined {
  return useScheduleStore((s) => (id ? s.lessons.find((l) => l.id === id) : undefined));
}
