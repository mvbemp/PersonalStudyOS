// LIFE OS — sof funksiyalar (testlanadi).

import { addDaysISO, daysBetween, fromISODate } from '@/lib/dates';
import { toMinutes } from '@/features/schedule/utils';
import type { ImportantDate, JournalEntry, SleepLog, Workout } from './types';

// Muhim sana: keyingi kelishi (yillik bo'lsa — shu yoki keyingi yil); o'tgan bir martalik — null
export function nextOccurrence(d: Pick<ImportantDate, 'date' | 'yearly'>, today: string): string | null {
  if (!d.yearly) return d.date >= today ? d.date : null;
  const [, m, day] = d.date.split('-').map(Number);
  const y = Number(today.slice(0, 4));
  const fix = (yy: number) => {
    // 29-fevral kabiy yilda bo'lmasa — 28-fevral
    const last = new Date(yy, m, 0).getDate();
    return `${yy}-${String(m).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`;
  };
  const thisYear = fix(y);
  return thisYear >= today ? thisYear : fix(y + 1);
}

export function upcomingDates(list: ImportantDate[], today: string, withinDays = 60): { item: ImportantDate; date: string; days: number; years: number | null }[] {
  return list
    .map((item) => {
      const date = nextOccurrence(item, today);
      if (!date) return null;
      const days = daysBetween(today, date);
      const years = item.yearly ? Number(date.slice(0, 4)) - Number(item.date.slice(0, 4)) : null;
      return days <= withinDays ? { item, date, days, years: years !== null && years > 0 ? years : null } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.days - b.days);
}

// Uyqu davomiyligi (yarim tundan o'tsa ham to'g'ri): "23:30" → "07:00" = 450 daqiqa
export function sleepMinutes(bed: string, wake: string): number {
  const b = toMinutes(bed);
  const w = toMinutes(wake);
  return w > b ? w - b : 24 * 60 - b + w;
}

export function sleepStats(logs: SleepLog[], today: string, days = 7): { avgMinutes: number | null; avgQuality: number | null; nights: number } {
  const from = addDaysISO(-(days - 1), fromISODate(today));
  const recent = logs.filter((l) => l.date >= from && l.date <= today);
  if (!recent.length) return { avgMinutes: null, avgQuality: null, nights: 0 };
  return {
    avgMinutes: Math.round(recent.reduce((n, l) => n + sleepMinutes(l.bed, l.wake), 0) / recent.length),
    avgQuality: Math.round((recent.reduce((n, l) => n + l.quality, 0) / recent.length) * 10) / 10,
    nights: recent.length,
  };
}

export function workoutWeek(workouts: Workout[], today: string): { minutes: number; sessions: number } {
  const from = addDaysISO(-6, fromISODate(today));
  const w = workouts.filter((x) => x.date >= from && x.date <= today);
  return { minutes: w.reduce((n, x) => n + x.minutes, 0), sessions: w.length };
}

export function moodTrend(entries: JournalEntry[], today: string, days = 14): { date: string; mood: number | null }[] {
  return Array.from({ length: days }, (_, i) => {
    const date = addDaysISO(i - (days - 1), fromISODate(today));
    const e = entries.filter((x) => x.date === date);
    return { date, mood: e.length ? Math.round((e.reduce((n, x) => n + x.mood, 0) / e.length) * 10) / 10 : null };
  });
}

export function shoppingTotal(items: { price: number | null; done: boolean }[]): { planned: number; bought: number } {
  let planned = 0;
  let bought = 0;
  for (const i of items) {
    if (i.price === null) continue;
    planned += i.price;
    if (i.done) bought += i.price;
  }
  return { planned, bought };
}
