// SAMARADORLIK STORE — maqsadlar, odatlar (va bajarilgan kunlar), kunlik hisobot sozlamalari.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { todayISO } from '@/lib/dates';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import { weekStartISO } from './habits';
import { DEFAULT_BRIEFING, type BriefingPrefs, type Goal, type GoalScope, type Habit } from './types';

type GoalInput = { title: string; scope: GoalScope; deadline?: string | null; period?: string };
type HabitInput = Pick<Habit, 'title' | 'icon' | 'tone' | 'days'>;

type ProductivityState = {
  goals: Goal[];
  habits: Habit[];
  habitLog: Record<string, string[]>; // habitId → bajarilgan kunlar ("YYYY-MM-DD"), saralangan
  briefing: BriefingPrefs;
  addGoal: (input: GoalInput) => string | null;
  toggleGoal: (id: string) => void;
  setGoalProgress: (id: string, progress: number) => void;
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'title' | 'deadline'>>) => void;
  deleteGoal: (id: string) => void;
  addHabit: (input: HabitInput) => string | null;
  updateHabit: (id: string, patch: Partial<HabitInput & { archived: boolean }>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDay: (id: string, iso?: string) => void;
  setBriefing: (patch: Partial<BriefingPrefs>) => void;
};

export function periodFor(scope: GoalScope, iso: string = todayISO()): string {
  return scope === 'kun' ? iso : scope === 'hafta' ? weekStartISO(iso) : '';
}

export const useProductivityStore = create<ProductivityState>()(
  persist(
    (set, get) => ({
      goals: [],
      habits: [],
      habitLog: {},
      briefing: DEFAULT_BRIEFING,
      addGoal: ({ title, scope, deadline = null, period }) => {
        const t = title.replace(/\s+/g, ' ').trim().slice(0, 120);
        if (!t) return null;
        const p = period ?? periodFor(scope);
        // Takror himoyasi: shu davrda xuddi shu nomli maqsad bo'lsa — qo'shilmaydi
        if (get().goals.some((g) => g.scope === scope && g.period === p && g.title.toLowerCase() === t.toLowerCase())) return null;
        const id = createId();
        set((s) => ({ goals: [{ id, title: t, scope, period: p, deadline, progress: 0, done: false, createdAt: Date.now(), completedAt: null }, ...s.goals] }));
        return id;
      },
      toggleGoal: (id) =>
        set((s) => ({
          goals: s.goals.map((g) => (g.id === id ? { ...g, done: !g.done, progress: !g.done ? 100 : g.scope === 'shaxsiy' ? Math.min(g.progress, 90) : 0, completedAt: !g.done ? Date.now() : null } : g)),
        })),
      setGoalProgress: (id, progress) =>
        set((s) => ({
          goals: s.goals.map((g) => {
            if (g.id !== id) return g;
            const p = Math.max(0, Math.min(100, Math.round(progress)));
            return { ...g, progress: p, done: p >= 100, completedAt: p >= 100 ? (g.completedAt ?? Date.now()) : null };
          }),
        })),
      updateGoal: (id, patch) => set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch, title: (patch.title ?? g.title).trim().slice(0, 120) || g.title } : g)) })),
      deleteGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      addHabit: (input) => {
        const t = input.title.replace(/\s+/g, ' ').trim().slice(0, 60);
        if (!t || input.days.length === 0) return null;
        if (get().habits.some((h) => !h.archived && h.title.toLowerCase() === t.toLowerCase())) return null;
        const id = createId();
        set((s) => ({ habits: [...s.habits, { ...input, title: t, days: [...new Set(input.days)].sort(), id, createdAt: Date.now(), archived: false }] }));
        return id;
      },
      updateHabit: (id, patch) => set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
      deleteHabit: (id) =>
        set((s) => {
          const habitLog = { ...s.habitLog };
          delete habitLog[id];
          return { habits: s.habits.filter((h) => h.id !== id), habitLog };
        }),
      toggleHabitDay: (id, iso = todayISO()) =>
        set((s) => {
          const days = s.habitLog[id] ?? [];
          const next = days.includes(iso) ? days.filter((d) => d !== iso) : [...days, iso].sort();
          return { habitLog: { ...s.habitLog, [id]: next.slice(-400) } }; // ~1 yildan ortig'i saqlanmaydi
        }),
      setBriefing: (patch) => set((s) => ({ briefing: { ...s.briefing, ...patch } })),
    }),
    persistOptions<ProductivityState>({ name: STORAGE_KEYS.productivity, version: 1, migrations: {} }),
  ),
);
