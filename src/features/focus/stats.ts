// O'QISH VAQTI STATISTIKASI — toza funksiyalar.

import { addDaysISO, fromISODate, toISODate } from '@/lib/dates';
import type { FocusSession } from './store';

const dayOf = (s: FocusSession) => toISODate(new Date(s.startedAt));

export function minutesOn(sessions: FocusSession[], iso: string): number {
  return sessions.filter((s) => dayOf(s) === iso).reduce((sum, s) => sum + s.minutes, 0);
}

// Oxirgi 7 kun (bugun oxirida) — ustunli diagramma uchun
export function lastDays(sessions: FocusSession[], now: Date = new Date(), count = 7): { date: string; minutes: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const date = addDaysISO(i - (count - 1), now);
    return { date, minutes: minutesOn(sessions, date) };
  });
}

// Fanlar bo'yicha (kattasidan), [from, to] oralig'ida
export function bySubject(sessions: FocusSession[], fromISO: string, toISO: string): { subject: string; minutes: number }[] {
  const totals = new Map<string, number>();
  for (const s of sessions) {
    const d = dayOf(s);
    if (d < fromISO || d > toISO) continue;
    const key = s.subject || 'Fansiz';
    totals.set(key, (totals.get(key) ?? 0) + s.minutes);
  }
  return [...totals.entries()].map(([subject, minutes]) => ({ subject, minutes })).sort((a, b) => b.minutes - a.minutes);
}

// Ketma-ket o'qilgan kunlar (bugun hali o'qilmagan bo'lsa — kechadan boshlab sanaladi)
export function streak(sessions: FocusSession[], now: Date = new Date()): number {
  const days = new Set(sessions.filter((s) => s.minutes > 0).map(dayOf));
  let cursor = toISODate(now);
  if (!days.has(cursor)) cursor = addDaysISO(-1, fromISODate(cursor));
  let count = 0;
  while (days.has(cursor)) {
    count++;
    cursor = addDaysISO(-1, fromISODate(cursor));
  }
  return count;
}
