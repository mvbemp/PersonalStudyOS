// AI AMALLARI TARIXI — AI ilova ustida nima qilgani (yoki qilmoqchi bo'lgani) yozib boriladi.
// Sozlamalar → "AI amallari tarixi" ekranida ko'rinadi.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';

export type ActionStatus =
  | 'bajarildi' // amal muvaffaqiyatli bajarildi
  | 'rad etildi' // foydalanuvchi tasdiqlamadi (o'chirish)
  | 'takror' // bir xil amal qayta urinildi — bloklandi
  | 'xato' // ilova amalni rad etdi (noto'g'ri ma'lumot, topilmadi va h.k.)
  | 'bekor qilindi'; // foydalanuvchi "Bekor qilish" ni bosdi

export type ActionLogEntry = {
  id: string;
  at: number; // vaqt (millisekund)
  tool: string; // amal nomi, masalan "add_task"
  status: ActionStatus;
  text: string; // odamga tushunarli tavsif
};

const MAX_ENTRIES = 300; // xotira to'lib ketmasligi uchun eng eski yozuvlar o'chadi

type ActionLogState = {
  entries: ActionLogEntry[];
  add: (entry: Omit<ActionLogEntry, 'id' | 'at'>) => void;
  clear: () => void;
};

export const useActionLogStore = create<ActionLogState>()(
  persist(
    (set) => ({
      entries: [],
      add: (entry) =>
        set((s) => ({
          entries: [{ ...entry, id: createId(), at: Date.now() }, ...s.entries].slice(0, MAX_ENTRIES),
        })),
      clear: () => set({ entries: [] }),
    }),
    persistOptions<ActionLogState>({ name: STORAGE_KEYS.aiLog, version: 1 }),
  ),
);
