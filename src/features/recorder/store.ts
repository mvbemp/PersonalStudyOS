// MA'RUZALAR STORE — yozuvlar ro'yxati (audio fayl Documents/audio da, bu yerda — ma'lumoti).

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import { deleteLectureFile } from './audioFiles';
import type { Lecture } from './types';

type LectureState = {
  lectures: Lecture[];
  consentShown: boolean; // "boshqalarning roziligi" eslatmasi ko'rsatilganmi
  add: (l: Lecture) => void;
  update: (id: string, patch: Partial<Lecture>) => void;
  remove: (id: string) => void;
  setConsentShown: () => void;
};

export const useLectureStore = create<LectureState>()(
  persist(
    (set, get) => ({
      lectures: [],
      consentShown: false,
      add: (l) => set((s) => ({ lectures: [l, ...s.lectures] })),
      update: (id, patch) => set((s) => ({ lectures: s.lectures.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),
      remove: (id) => {
        const l = get().lectures.find((x) => x.id === id);
        if (l) deleteLectureFile(l.uri);
        set((s) => ({ lectures: s.lectures.filter((x) => x.id !== id) }));
      },
      setConsentShown: () => set({ consentShown: true }),
    }),
    persistOptions<LectureState>({ name: STORAGE_KEYS.lectures, version: 1, migrations: {} }),
  ),
);
