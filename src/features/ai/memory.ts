// AI XOTIRASI — talabaning fanlari, maqsadlari va o'qish uslubi.
//
//  • Standart holatda O'CHIQ. Foydalanuvchi yoqmaguncha AI hech narsa eslab qolmaydi.
//  • Yoqilgan bo'lsa ham, AI har bir yangi yozuv uchun ruxsat so'raydi (tasdiq oynasi).
//  • Foydalanuvchi hammasini ko'radi, tahrirlaydi, o'chiradi (AI sozlamalari → Xotira).
//  • Modelga butun xotira emas — faqat savolga ALOQADOR qismi yuboriladi (token tejash).

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { normalize } from '@/lib/search';
import { STORAGE_KEYS } from '@/lib/storage';

export const MEMORY_KINDS = [
  { value: 'fan', label: 'Fan' },
  { value: 'maqsad', label: 'Maqsad' },
  { value: 'uslub', label: 'O‘qish uslubi' },
  { value: 'boshqa', label: 'Boshqa' },
] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number]['value'];

export type MemoryItem = { id: string; kind: MemoryKind; text: string; createdAt: number; updatedAt: number };

export const MEMORY_TEXT_MAX = 200;
export const MEMORY_MAX_ITEMS = 50;

type MemoryState = {
  enabled: boolean;
  items: MemoryItem[];
  setEnabled: (v: boolean) => void;
  add: (kind: MemoryKind, text: string) => { ok: boolean; error?: string };
  update: (id: string, kind: MemoryKind, text: string) => void;
  remove: (id: string) => void;
  clear: () => void;
};

export const useMemoryStore = create<MemoryState>()(
  persist(
    (set, get) => ({
      enabled: false,
      items: [],
      setEnabled: (enabled) => set({ enabled }),
      add: (kind, raw) => {
        const text = raw.trim().slice(0, MEMORY_TEXT_MAX);
        if (!text) return { ok: false, error: 'Bo‘sh yozuv' };
        if (get().items.length >= MEMORY_MAX_ITEMS) return { ok: false, error: `Xotira to‘lgan (${MEMORY_MAX_ITEMS} ta). Eskilarini o‘chiring.` };
        if (get().items.some((i) => normalize(i.text) === normalize(text))) return { ok: false, error: 'Bu allaqachon eslab qolingan' };
        set((s) => ({ items: [...s.items, { id: createId(), kind, text, createdAt: Date.now(), updatedAt: Date.now() }] }));
        return { ok: true };
      },
      update: (id, kind, text) =>
        set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, kind, text: text.trim().slice(0, MEMORY_TEXT_MAX), updatedAt: Date.now() } : i)) })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    persistOptions<MemoryState>({ name: STORAGE_KEYS.memory, version: 1 }),
  ),
);

// ---------- Faqat kerakli kontekst ----------

const words = (s: string) =>
  normalize(s)
    .split(/[^a-z0-9'а-яўқғҳ]+/i)
    .filter((w) => w.length >= 3)
    .map((w) => w.slice(0, 5)); // oddiy "o'zak": matematika/matematikadan → matem

// Savolga aloqador xotira yozuvlari (byudjet ichida). O'qish uslubi doim kiradi (qisqa va har javobga ta'sir qiladi).
export function selectRelevantMemory(items: MemoryItem[], query: string, budgetChars = 600): MemoryItem[] {
  if (items.length === 0) return [];
  const q = new Set(words(query));
  const scored = items
    .map((item) => {
      const overlap = words(item.text).filter((w) => q.has(w)).length;
      // maqsad — teng ballda biroz oldinda, lekin faqat savolga aloqador bo'lsa
      const score = item.kind === 'uslub' ? 100 : overlap > 0 ? overlap * 10 + (item.kind === 'maqsad' ? 1 : 0) : 0;
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const picked: MemoryItem[] = [];
  let used = 0;
  for (const { item } of scored) {
    if (used + item.text.length > budgetChars) continue;
    picked.push(item);
    used += item.text.length;
  }
  return picked;
}

export function formatMemoryForPrompt(items: MemoryItem[]): string {
  if (items.length === 0) return '';
  const label = (k: MemoryKind) => MEMORY_KINDS.find((x) => x.value === k)!.label;
  return `Talaba haqida (uning ruxsati bilan eslab qolingan, faqat aloqadorlari):\n${items.map((i) => `- ${label(i.kind)}: ${i.text}`).join('\n')}`;
}
