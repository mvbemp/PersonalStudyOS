// ODATLAR VA STREAK — toza funksiyalar (sana — mahalliy kun, "YYYY-MM-DD").
//
// Streak qoidasi: faqat odat REJALASHTIRILGAN kunlar sanaladi (masalan, faqat Du/Cho/Ju).
// Bugun hali bajarilmagan bo'lsa, streak uzilmaydi (kun tugamagan) — kechagi holatdan sanaladi.

import { addDaysISO, fromISODate } from '@/lib/dates';
import type { Habit } from './types';

const prevDay = (iso: string) => addDaysISO(-1, fromISODate(iso));

export function weekStartISO(iso: string): string {
  const d = fromISODate(iso);
  return addDaysISO(-((d.getDay() + 6) % 7), d); // dushanba
}

export function isScheduled(habit: Pick<Habit, 'days'>, iso: string): boolean {
  return habit.days.includes(fromISODate(iso).getDay());
}

export function currentStreak(habit: Pick<Habit, 'days' | 'createdAt'>, done: readonly string[], today: string): number {
  const set = new Set(done);
  const created = new Date(habit.createdAt);
  const start = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-${String(created.getDate()).padStart(2, '0')}`;
  let cursor = today;
  // bugun rejada bo'lsa-yu hali bajarilmagan bo'lsa — kechadan boshlaymiz
  if (!set.has(today)) cursor = prevDay(today);
  let count = 0;
  for (let guard = 0; guard < 800 && cursor >= start; guard++) {
    if (!isScheduled(habit, cursor)) {
      cursor = prevDay(cursor);
      continue;
    }
    if (!set.has(cursor)) break;
    count++;
    cursor = prevDay(cursor);
  }
  // Bugun ham bajarilgan bo'lsa (yuqorida hisobga olinmagan holat yo'q) — tayyor
  return count;
}

export function bestStreak(habit: Pick<Habit, 'days'>, done: readonly string[]): number {
  const sorted = [...new Set(done)].sort();
  if (sorted.length === 0) return 0;
  const set = new Set(sorted);
  let best = 0;
  let run = 0;
  for (let cursor = sorted[0]; cursor <= sorted[sorted.length - 1]; cursor = addDaysISO(1, fromISODate(cursor))) {
    if (!isScheduled(habit, cursor)) continue;
    run = set.has(cursor) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

// Oxirgi `days` kun ichida: rejadagi kunlarning necha foizi bajarilgan
export function completionRate(habit: Pick<Habit, 'days'>, done: readonly string[], today: string, days = 7): { done: number; planned: number; percent: number } {
  const set = new Set(done);
  let planned = 0;
  let ok = 0;
  for (let i = 0; i < days; i++) {
    const iso = addDaysISO(-i, fromISODate(today));
    if (!isScheduled(habit, iso)) continue;
    planned++;
    if (set.has(iso)) ok++;
  }
  return { done: ok, planned, percent: planned ? Math.round((ok / planned) * 100) : 0 };
}

export function habitsForDay(habits: Habit[], iso: string): Habit[] {
  return habits.filter((h) => !h.archived && isScheduled(h, iso));
}
