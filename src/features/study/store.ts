// MENING O'QISHIM STORE — vazifalar ro'yxati va ular bilan ishlash amallari.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions, type Migrations } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { Task, TaskInput } from './types';

// Vazifalar ma'lumotlari migratsiyalari
export const STUDY_MIGRATIONS: Migrations = {
  // v1 → v2: vazifa turi qo'shildi — eski yozuvlar oddiy "vazifa" bo'ladi
  2: (s) => ({
    ...s,
    tasks: (Array.isArray(s.tasks) ? s.tasks : []).map((t: Record<string, unknown>) => ({ ...t, kind: t.kind ?? 'vazifa' })),
  }),
};

type StudyState = {
  tasks: Task[];
  addTask: (input: TaskInput) => string; // yangi vazifaning id si
  updateTask: (id: string, input: TaskInput) => void;
  toggleTask: (id: string) => void; // bajarildi ↔ bajarilmadi
  deleteTask: (id: string) => void;
  clearCompleted: () => void;
  clearAll: () => void;
};

export const useStudyStore = create<StudyState>()(
  persist(
    (set) => ({
      tasks: [],

      addTask: (input) => {
        const id = createId();
        set((s) => ({
          tasks: [...s.tasks, { ...input, kind: input.kind ?? 'vazifa', id, done: false, createdAt: Date.now(), completedAt: null }],
        }));
        return id;
      },

      updateTask: (id, input) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...input, kind: input.kind ?? t.kind } : t)) })),

      toggleTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, done: !t.done, completedAt: t.done ? null : Date.now() } : t,
          ),
        })),

      deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      clearCompleted: () => set((s) => ({ tasks: s.tasks.filter((t) => !t.done) })),
      clearAll: () => set({ tasks: [] }),
    }),
    persistOptions<StudyState>({ name: STORAGE_KEYS.study, version: 2, migrations: STUDY_MIGRATIONS }),
  ),
);

export function useTask(id: string | undefined): Task | undefined {
  return useStudyStore((s) => (id ? s.tasks.find((t) => t.id === id) : undefined));
}
