// SMART PLANNER STORE — shaxsiy rejalar (takrorlanuvchilar ham). Faqat telefonda saqlanadi.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import type { PlanEvent, PlanEventInput } from './types';

type PlannerState = {
  events: PlanEvent[];
  addEvent: (input: PlanEventInput) => void;
  addEvents: (inputs: PlanEventInput[]) => void; // AI rejasi uchun — bir yo'la
  updateEvent: (id: string, input: PlanEventInput) => void;
  deleteEvent: (id: string) => void;
  clearAll: () => void;
};

const make = (input: PlanEventInput): PlanEvent => ({
  ...input,
  source: input.source ?? 'user',
  id: createId(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

export const usePlannerStore = create<PlannerState>()(
  persist(
    (set) => ({
      events: [],
      addEvent: (input) => set((s) => ({ events: [...s.events, make(input)] })),
      addEvents: (inputs) => set((s) => ({ events: [...s.events, ...inputs.map(make)] })),
      updateEvent: (id, input) =>
        set((s) => ({
          events: s.events.map((e) => (e.id === id ? { ...e, ...input, source: e.source, updatedAt: Date.now() } : e)),
        })),
      deleteEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
      clearAll: () => set({ events: [] }),
    }),
    persistOptions<PlannerState>({ name: STORAGE_KEYS.planner, version: 1 }),
  ),
);

export function usePlanEvent(id: string | undefined): PlanEvent | undefined {
  return usePlannerStore((s) => (id ? s.events.find((e) => e.id === id) : undefined));
}
