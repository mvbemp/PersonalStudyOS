// SAMARADORLIK MARKAZI — maqsadlar, odatlar va kunlik hisobot sozlamalari (turlari).

import type { IconName } from '@/constants/modules';
import type { Tone } from '@/theme/palette';

export type GoalScope = 'kun' | 'hafta' | 'shaxsiy';

export const GOAL_SCOPES: { value: GoalScope; label: string }[] = [
  { value: 'kun', label: 'Bugun' },
  { value: 'hafta', label: 'Shu hafta' },
  { value: 'shaxsiy', label: 'Shaxsiy' },
];

export type Goal = {
  id: string;
  title: string;
  scope: GoalScope;
  period: string; // kun → "2026-11-30"; hafta → haftaning dushanbasi; shaxsiy → ""
  deadline: string | null; // shaxsiy maqsad muddati
  progress: number; // 0..100 (shaxsiy maqsad uchun; kun/hafta — done bilan)
  done: boolean;
  createdAt: number;
  completedAt: number | null;
};

export type Habit = {
  id: string;
  title: string;
  icon: IconName;
  tone: Tone;
  days: number[]; // qaysi hafta kunlari: 0=Yakshanba … 6=Shanba (bo'sh emas)
  createdAt: number;
  archived: boolean;
};

export const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

export const HABIT_PRESETS: { title: string; icon: IconName; tone: Tone }[] = [
  { title: 'Kitob o‘qish', icon: 'book-outline', tone: 'amber' },
  { title: 'Ingliz tili', icon: 'language-outline', tone: 'blue' },
  { title: 'Sport', icon: 'barbell-outline', tone: 'green' },
  { title: 'Erta turish', icon: 'sunny-outline', tone: 'amber' },
  { title: 'Takrorlash (kartochkalar)', icon: 'albums-outline', tone: 'violet' },
  { title: 'Telefonsiz 1 soat', icon: 'phone-portrait-outline', tone: 'red' },
];

export const HABIT_ICONS: IconName[] = ['checkmark-circle-outline', 'book-outline', 'language-outline', 'barbell-outline', 'sunny-outline', 'water-outline', 'moon-outline', 'albums-outline', 'code-slash-outline', 'musical-notes-outline', 'walk-outline', 'heart-outline'];

export type BriefingPrefs = {
  morning: string | null; // "07:30" yoki null (eslatma o'chiq)
  evening: string | null; // "21:00" yoki null
  includeFinance: boolean; // hisobotda moliya qismi (faqat telefonda; AI'ga — moliya ruxsati bilan)
};

export const DEFAULT_BRIEFING: BriefingPrefs = { morning: null, evening: null, includeFinance: false };
