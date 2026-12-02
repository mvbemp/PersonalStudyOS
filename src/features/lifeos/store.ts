// LIFE OS STORE'LARI:
//   pso.hayot       — yoqilgan modullar, kundalik, xaridlar, loyihalar, muhim sanalar
//   pso.salomatlik  — sport, suv, uyqu (sog'liq — alohida; AI'ga hech qachon yuborilmaydi)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { todayISO } from '@/lib/dates';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { ImportantDate, JournalEntry, LifeModule, Project, ShopItem, SleepLog, WaterPrefs, Workout } from './types';

const clean = (t: string, n: number) => t.replace(/\s+/g, ' ').trim().slice(0, n);

type LifeState = {
  modules: Partial<Record<LifeModule, boolean>>; // standart holatda hammasi o'chiq
  journal: JournalEntry[];
  shopping: ShopItem[];
  projects: Project[];
  dates: ImportantDate[];
  setModule: (m: LifeModule, on: boolean) => void;
  addJournal: (e: Pick<JournalEntry, 'date' | 'mood' | 'text'>) => string | null;
  deleteJournal: (id: string) => void;
  addShop: (title: string, qty?: string, price?: number | null) => string | null;
  toggleShop: (id: string) => void;
  deleteShop: (id: string) => void;
  clearBought: () => void;
  addProject: (title: string, deadline?: string | null) => string | null;
  updateProject: (id: string, patch: Partial<Omit<Project, 'id' | 'createdAt'>>) => void;
  deleteProject: (id: string) => void;
  addDate: (d: Pick<ImportantDate, 'title' | 'date' | 'yearly' | 'remindDays'>) => string | null;
  deleteDate: (id: string) => void;
};

export const useLifeStore = create<LifeState>()(
  persist(
    (set, get) => ({
      modules: {},
      journal: [],
      shopping: [],
      projects: [],
      dates: [],
      setModule: (m, on) => set((s) => ({ modules: { ...s.modules, [m]: on } })),
      addJournal: ({ date, mood, text }) => {
        const t = text.trim().slice(0, 5000);
        if (!t) return null;
        const id = createId();
        set((s) => ({ journal: [{ id, date, mood, text: t, createdAt: Date.now() }, ...s.journal] }));
        return id;
      },
      deleteJournal: (id) => set((s) => ({ journal: s.journal.filter((e) => e.id !== id) })),
      addShop: (title, qty = '', price = null) => {
        const t = clean(title, 80);
        if (!t) return null;
        if (get().shopping.some((i) => !i.done && i.title.toLowerCase() === t.toLowerCase())) return null;
        if (price !== null && (!Number.isInteger(price) || price < 0 || price > 1e12)) return null;
        const id = createId();
        set((s) => ({ shopping: [...s.shopping, { id, title: t, qty: clean(qty, 30), price, done: false, createdAt: Date.now() }] }));
        return id;
      },
      toggleShop: (id) => set((s) => ({ shopping: s.shopping.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) })),
      deleteShop: (id) => set((s) => ({ shopping: s.shopping.filter((i) => i.id !== id) })),
      clearBought: () => set((s) => ({ shopping: s.shopping.filter((i) => !i.done) })),
      addProject: (title, deadline = null) => {
        const t = clean(title, 80);
        if (!t) return null;
        const id = createId();
        set((s) => ({ projects: [{ id, title: t, note: '', status: 'reja', progress: 0, deadline, createdAt: Date.now() }, ...s.projects] }));
        return id;
      },
      updateProject: (id, patch) =>
        set((s) => ({
          projects: s.projects.map((p) => {
            if (p.id !== id) return p;
            const progress = Math.max(0, Math.min(100, Math.round(patch.progress ?? p.progress)));
            const status = patch.status ?? (progress >= 100 ? 'tugadi' : progress > 0 && p.status === 'reja' ? 'jarayonda' : p.status);
            return { ...p, ...patch, progress, status };
          }),
        })),
      deleteProject: (id) => set((s) => ({ projects: s.projects.filter((p) => p.id !== id) })),
      addDate: ({ title, date, yearly, remindDays }) => {
        const t = clean(title, 80);
        if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
        const id = createId();
        set((s) => ({ dates: [...s.dates, { id, title: t, date, yearly, remindDays, createdAt: Date.now() }] }));
        return id;
      },
      deleteDate: (id) => set((s) => ({ dates: s.dates.filter((d) => d.id !== id) })),
    }),
    persistOptions<LifeState>({ name: STORAGE_KEYS.life, version: 1, migrations: {} }),
  ),
);

type HealthState = {
  workouts: Workout[];
  sleep: SleepLog[];
  water: WaterPrefs;
  waterLog: Record<string, number>; // sana → stakanlar
  addWorkout: (w: Omit<Workout, 'id'>) => string | null;
  deleteWorkout: (id: string) => void;
  addSleep: (l: Omit<SleepLog, 'id'>) => string | null;
  deleteSleep: (id: string) => void;
  setWater: (patch: Partial<WaterPrefs>) => void;
  drink: (delta: 1 | -1, date?: string) => void;
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const useHealthStore = create<HealthState>()(
  persist(
    (set) => ({
      workouts: [],
      sleep: [],
      water: { goal: 8, glassMl: 250, reminders: [] },
      waterLog: {},
      addWorkout: (w) => {
        if (!clean(w.kind, 40) || !Number.isInteger(w.minutes) || w.minutes <= 0 || w.minutes > 600) return null;
        const id = createId();
        set((s) => ({ workouts: [{ ...w, kind: clean(w.kind, 40), note: clean(w.note, 200), id }, ...s.workouts] }));
        return id;
      },
      deleteWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      addSleep: (l) => {
        if (!TIME.test(l.bed) || !TIME.test(l.wake)) return null;
        const id = createId();
        // Bir kunga bitta yozuv — yangisi eskisini almashtiradi
        set((s) => ({ sleep: [{ ...l, id }, ...s.sleep.filter((x) => x.date !== l.date)] }));
        return id;
      },
      deleteSleep: (id) => set((s) => ({ sleep: s.sleep.filter((x) => x.id !== id) })),
      setWater: (patch) =>
        set((s) => ({
          water: { ...s.water, ...patch, goal: Math.max(1, Math.min(20, patch.goal ?? s.water.goal)), reminders: (patch.reminders ?? s.water.reminders).filter((t) => TIME.test(t)).slice(0, 8) },
        })),
      drink: (delta, date = todayISO()) => set((s) => ({ waterLog: { ...s.waterLog, [date]: Math.max(0, Math.min(30, (s.waterLog[date] ?? 0) + delta)) } })),
    }),
    persistOptions<HealthState>({ name: STORAGE_KEYS.health, version: 1, migrations: {} }),
  ),
);
