// YO'L XARITALARI STORE.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { LearningPath, PathTask } from './types';

type PathState = {
  paths: LearningPath[];
  addPath: (p: Omit<LearningPath, 'id' | 'createdAt' | 'updatedAt' | 'planEventIds'>) => string;
  toggleTask: (pathId: string, taskId: string) => void;
  setTasks: (pathId: string, tasks: PathTask[]) => void;
  setDeadline: (pathId: string, deadline: string) => void;
  addPlanEvents: (pathId: string, ids: string[]) => void;
  deletePath: (pathId: string) => void;
};

const patch = (paths: LearningPath[], id: string, fn: (p: LearningPath) => LearningPath) => paths.map((p) => (p.id === id ? { ...fn(p), updatedAt: Date.now() } : p));

export const useLearningPathStore = create<PathState>()(
  persist(
    (set) => ({
      paths: [],
      addPath: (p) => {
        const id = createId();
        set((s) => ({ paths: [{ ...p, id, planEventIds: [], createdAt: Date.now(), updatedAt: Date.now() }, ...s.paths] }));
        return id;
      },
      toggleTask: (pathId, taskId) =>
        set((s) => ({ paths: patch(s.paths, pathId, (p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done, doneAt: t.done ? null : Date.now() } : t)) })) })),
      setTasks: (pathId, tasks) => set((s) => ({ paths: patch(s.paths, pathId, (p) => ({ ...p, tasks })) })),
      setDeadline: (pathId, deadline) => set((s) => ({ paths: patch(s.paths, pathId, (p) => ({ ...p, deadline })) })),
      addPlanEvents: (pathId, ids) => set((s) => ({ paths: patch(s.paths, pathId, (p) => ({ ...p, planEventIds: [...new Set([...p.planEventIds, ...ids])] })) })),
      deletePath: (pathId) => set((s) => ({ paths: s.paths.filter((p) => p.id !== pathId) })),
    }),
    persistOptions<PathState>({ name: STORAGE_KEYS.learningPaths, version: 1, migrations: {} }),
  ),
);
