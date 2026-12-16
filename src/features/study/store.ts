// MENING O'QISHIM STORE — vazifalar ro'yxati va ular bilan ishlash amallari.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions, type Migrations } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { ExternalTaskInput, Task, TaskInput } from './types';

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
  // Tashqi manba (Hero) bilan sinxron: prefix bilan boshlanadigan yozuvlar yangilanadi/qo'shiladi;
  // manbada endi yo'q va bajarilmaganlari o'chiriladi. Qo'lda qo'shilgan vazifalarga tegilmaydi.
  syncExternal: (prefix: string, items: ExternalTaskInput[]) => { added: number; updated: number; removed: number };
};

export const useStudyStore = create<StudyState>()(
  persist(
    (set, get) => ({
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

      syncExternal: (prefix, items) => {
        const incoming = new Map(items.map((i) => [i.externalId, i]));
        let added = 0, updated = 0, removed = 0;
        const now = Date.now();
        const kept: Task[] = [];
        for (const t of get().tasks) {
          if (!t.externalId?.startsWith(prefix)) {
            kept.push(t);
            continue;
          }
          const inc = incoming.get(t.externalId);
          if (!inc) {
            if (t.done) kept.push(t); // bajarilganlar tarix uchun qoladi
            else removed++;
            continue;
          }
          incoming.delete(t.externalId);
          const done = t.done || Boolean(inc.done); // foydalanuvchi belgilagan "bajarildi" saqlanadi
          const next: Task = { ...t, title: inc.title, subject: inc.subject, dueDate: inc.dueDate, note: inc.note, kind: inc.kind ?? t.kind, done, completedAt: done ? (t.completedAt ?? now) : null };
          if (JSON.stringify(next) !== JSON.stringify(t)) updated++;
          kept.push(next);
        }
        for (const inc of incoming.values()) {
          const { done, ...input } = inc;
          kept.push({ ...input, kind: input.kind ?? 'vazifa', id: createId(), done: Boolean(done), createdAt: now, completedAt: done ? now : null });
          added++;
        }
        set({ tasks: kept });
        return { added, updated, removed };
      },
    }),
    persistOptions<StudyState>({ name: STORAGE_KEYS.study, version: 2, migrations: STUDY_MIGRATIONS }),
  ),
);

export function useTask(id: string | undefined): Task | undefined {
  return useStudyStore((s) => (id ? s.tasks.find((t) => t.id === id) : undefined));
}
