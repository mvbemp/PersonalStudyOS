// LIFE OS — shaxsiy hayot modullari (ixtiyoriy, har biri sozlamalarda yoqiladi).
// Sog'liq ma'lumotlari (sport, suv, uyqu) alohida store'da, AI'ga yuborilmaydi, tibbiy maslahat berilmaydi.

import type { IconName } from '@/constants/modules';
import type { Tone } from '@/theme/palette';

export const LIFE_MODULES = [
  { id: 'maqsadlar', label: 'Shaxsiy maqsadlar', icon: 'flag-outline', tone: 'violet', health: false },
  { id: 'odatlar', label: 'Odatlar', icon: 'repeat-outline', tone: 'blue', health: false },
  { id: 'kundalik', label: 'Kundalik', icon: 'journal-outline', tone: 'amber', health: false },
  { id: 'goyalar', label: 'G‘oyalar', icon: 'bulb-outline', tone: 'violet', health: false },
  { id: 'xaridlar', label: 'Xaridlar ro‘yxati', icon: 'cart-outline', tone: 'green', health: false },
  { id: 'kitoblar', label: 'Kitoblar', icon: 'book-outline', tone: 'green', health: false },
  { id: 'loyihalar', label: 'Shaxsiy loyihalar', icon: 'rocket-outline', tone: 'pink', health: false },
  { id: 'sanalar', label: 'Muhim sanalar', icon: 'gift-outline', tone: 'red', health: false },
  { id: 'sport', label: 'Sport mashg‘ulotlari', icon: 'barbell-outline', tone: 'green', health: true },
  { id: 'suv', label: 'Suv ichish', icon: 'water-outline', tone: 'cyan', health: true },
  { id: 'uyqu', label: 'Uyqu va dam olish', icon: 'moon-outline', tone: 'violet', health: true },
] as const satisfies readonly { id: string; label: string; icon: IconName; tone: Tone; health: boolean }[];
export type LifeModule = (typeof LIFE_MODULES)[number]['id'];

export type JournalEntry = { id: string; date: string; mood: 1 | 2 | 3 | 4 | 5; text: string; createdAt: number };
export type ShopItem = { id: string; title: string; qty: string; price: number | null; done: boolean; createdAt: number };
export type Project = { id: string; title: string; note: string; status: 'reja' | 'jarayonda' | 'tugadi'; progress: number; deadline: string | null; createdAt: number };
export type ImportantDate = { id: string; title: string; date: string; yearly: boolean; remindDays: number | null; createdAt: number };

export type Workout = { id: string; date: string; kind: string; minutes: number; note: string };
export type SleepLog = { id: string; date: string; bed: string; wake: string; quality: 1 | 2 | 3 | 4 | 5 };
export type WaterPrefs = { goal: number; glassMl: number; reminders: string[] }; // goal — stakan
