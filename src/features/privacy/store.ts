// MAXFIYLIK MARKAZI — AI agent ruxsat darajalari va AI so'rovlari jurnali.
//
// Ma'lumot turlariga ruxsatlar (hujjat, moliya, xotira) o'z bo'limlarida saqlanadi —
// Maxfiylik markazi ularni bitta ekranda ko'rsatadi va boshqaradi (ko'chirilmaydi,
// shuning uchun eski ma'lumot va xatti-harakat o'zgarmaydi).
//
// Jurnalga so'rov MATNI yozilmaydi — faqat vaqt, qaysi funksiya va qaysi turdagi ma'lumot ketgani.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';

export type AgentLevel = 'read' | 'create' | 'edit' | 'delete' | 'finance';

export const AGENT_LEVELS: { value: AgentLevel; label: string; description: string }[] = [
  { value: 'read', label: 'O‘qish', description: 'Jadval, vazifalar, kalendar, konspekt va hujjatlarni ko‘rish' },
  { value: 'create', label: 'Yangi yozuv yaratish', description: 'Dars, vazifa, reja, konspekt, kartochka qo‘shish' },
  { value: 'edit', label: 'Tahrirlash', description: 'Mavjud yozuvni o‘zgartirish yoki bajarildi deb belgilash (tasdiq bilan)' },
  { value: 'delete', label: 'O‘chirish', description: 'Yozuvni o‘chirish — har doim tasdiq so‘raladi' },
  { value: 'finance', label: 'Moliya amallari', description: 'Xarajat/daromad yozish, moliyaviy hisobot' },
];

export const DEFAULT_LEVELS: Record<AgentLevel, boolean> = { read: true, create: true, edit: true, delete: true, finance: true };

export type AiRequestEntry = {
  id: string;
  at: number;
  feature: string; // "AI chat", "Konspekt", "Oylik tahlil" ...
  data: string[]; // yuborilgan ma'lumot turlari: "Moliya", "Hujjat", "Rasm" ...
  model?: string;
  ok: boolean;
};

const MAX_LOG = 50;

type PrivacyState = {
  agentLevels: Record<AgentLevel, boolean>;
  requestLog: AiRequestEntry[];
  setAgentLevel: (level: AgentLevel, on: boolean) => void;
  logRequest: (entry: Omit<AiRequestEntry, 'id' | 'at'>) => void;
  clearLog: () => void;
};

export const usePrivacyStore = create<PrivacyState>()(
  persist(
    (set) => ({
      agentLevels: DEFAULT_LEVELS,
      requestLog: [],
      setAgentLevel: (level, on) => set((s) => ({ agentLevels: { ...s.agentLevels, [level]: on } })),
      logRequest: (entry) =>
        set((s) => ({ requestLog: [{ ...entry, data: [...new Set(entry.data)], id: createId(), at: Date.now() }, ...s.requestLog].slice(0, MAX_LOG) })),
      clearLog: () => set({ requestLog: [] }),
    }),
    persistOptions<PrivacyState>({ name: STORAGE_KEYS.privacy, version: 1, migrations: {} }),
  ),
);

// Jest va boshqa sof joylar uchun: store'ga tegmasdan yozish (xato bo'lsa — jim)
export function logAiRequest(entry: Omit<AiRequestEntry, 'id' | 'at'>): void {
  try {
    usePrivacyStore.getState().logRequest(entry);
  } catch {
    // jurnal ixtiyoriy
  }
}
