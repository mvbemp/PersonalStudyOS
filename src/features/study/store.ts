// MENING O'QISHIM STORE — vazifalar ro'yxati va ular bilan ishlash amallari.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { Task, TaskInput } from './types';

type StudyState = {
  tasks: Task[];
  addTask: (input: TaskInput) => void;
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

      addTask: (input) =>
        set((s) => ({
          tasks: [
            ...s.tasks,
            { ...input, id: createId(), done: false, createdAt: Date.now(), completedAt: null },
          ],
        })),

      updateTask: (id, input) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...input } : t)) })),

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
    persistOptions<StudyState>({ name: STORAGE_KEYS.study, version: 1 }),
  ),
);

export function useTask(id: string | undefined): Task | undefined {
  return useStudyStore((s) => (id ? s.tasks.find((t) => t.id === id) : undefined));
}
