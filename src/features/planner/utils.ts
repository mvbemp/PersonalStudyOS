// SMART PLANNER MANTIG'I — internetsiz ishlaydi, ekransiz (testlarda tekshiriladi).
//  • occursOn        — takrorlanuvchi reja shu kuni bormi
//  • getOccurrences  — darslar + vazifalar + imtihonlar + rejalar → bitta kalendar ro'yxati
//  • findFreeSlots   — kundagi bo'sh vaqtlar
//  • monthMatrix / weekDates — kalendar to'ri

import type { Lesson } from '@/features/schedule/types';
import { toMinutes } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import { addDaysISO, daysBetween, fromISODate, toISODate } from '@/lib/dates';
import type { FreeSlot, Occurrence, PlanEvent } from './types';

const pad = (n: number) => String(n).padStart(2, '0');
export const fromMinutes = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

// Takrorlanuvchi reja berilgan kunda bo'ladimi?
export function occursOn(event: PlanEvent, iso: string): boolean {
  if (iso < event.date) return false;
  switch (event.repeat) {
    case 'none':
      return iso === event.date;
    case 'daily':
      return true;
    case 'weekly':
      return fromISODate(iso).getDay() === fromISODate(event.date).getDay();
    case 'monthly':
      // 31-sanaga qo'yilgan reja 30 kunlik oylarda bo'lmaydi (telefon kalendarlaridagi kabi)
      return fromISODate(iso).getDate() === fromISODate(event.date).getDate();
  }
}

export type PlannerData = { lessons: Lesson[]; tasks: Task[]; events: PlanEvent[] };

// [from, to] oralig'idagi barcha elementlar, sana → vaqt bo'yicha tartiblangan
export function getOccurrences(fromISO: string, toISO: string, data: PlannerData): Occurrence[] {
  const out: Occurrence[] = [];
  for (let iso = fromISO; iso <= toISO; iso = addDaysISO(1, fromISODate(iso))) {
    const weekday = fromISODate(iso).getDay();

    for (const l of data.lessons) {
      if (l.day !== weekday) continue;
      out.push({
        key: `dars:${l.id}:${iso}`,
        type: 'dars',
        refId: l.id,
        title: l.subject,
        subtitle: [l.type, l.room].filter(Boolean).join(' · '),
        date: iso,
        start: l.start,
        end: l.end,
        done: false,
      });
    }

    for (const t of data.tasks) {
      if (t.dueDate !== iso) continue;
      out.push({
        key: `${t.kind}:${t.id}`,
        type: t.kind === 'imtihon' ? 'imtihon' : 'vazifa',
        refId: t.id,
        title: t.title,
        subtitle: t.subject,
        date: iso,
        start: null,
        end: null,
        done: t.done,
      });
    }

    for (const e of data.events) {
      if (!occursOn(e, iso)) continue;
      out.push({
        key: `reja:${e.id}:${iso}`,
        type: 'reja',
        refId: e.id,
        title: e.title,
        subtitle: e.note,
        date: iso,
        start: e.start,
        end: e.end,
        done: false,
      });
    }
  }

  // Kun bo'yi (vaqtsiz) elementlar tepada, keyin vaqt bo'yicha
  return out.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.start === null || b.start === null) return a.start === null ? (b.start === null ? 0 : -1) : 1;
    return toMinutes(a.start) - toMinutes(b.start);
  });
}

// Bo'sh vaqtlar: kun chegarasi ichida band bo'lmagan, kamida `minMinutes` lik oraliqlar.
// Bugungi kun uchun o'tib ketgan vaqt hisobga olinmaydi.
export function findFreeSlots(
  dayOccurrences: Occurrence[],
  { dayStart = '08:00', dayEnd = '22:00', minMinutes = 30, nowMinutes }: { dayStart?: string; dayEnd?: string; minMinutes?: number; nowMinutes?: number } = {},
): FreeSlot[] {
  const busy = dayOccurrences
    .filter((o) => o.start && o.end)
    .map((o) => [toMinutes(o.start!), toMinutes(o.end!)] as const)
    .sort((a, b) => a[0] - b[0]);

  const startLimit = Math.max(toMinutes(dayStart), nowMinutes ?? 0);
  const endLimit = toMinutes(dayEnd);
  const slots: FreeSlot[] = [];
  let cursor = startLimit;

  for (const [s, e] of busy) {
    if (s > cursor) {
      const end = Math.min(s, endLimit);
      if (end - cursor >= minMinutes) slots.push({ start: fromMinutes(cursor), end: fromMinutes(end), minutes: end - cursor });
    }
    cursor = Math.max(cursor, e);
    if (cursor >= endLimit) break;
  }
  if (endLimit - cursor >= minMinutes) slots.push({ start: fromMinutes(cursor), end: fromMinutes(endLimit), minutes: endLimit - cursor });
  return slots;
}

// Ikki vaqt oralig'i ustma-ust tushadimi
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(aEnd) > toMinutes(bStart);
}

// Haftaning kunlari (dushanbadan boshlab) — berilgan sana qaysi haftada bo'lsa
export function weekDates(iso: string): string[] {
  const d = fromISODate(iso);
  const mondayOffset = (d.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDaysISO(i - mondayOffset, d));
}

// Oy to'ri: haftalar ro'yxati, har biri 7 ta sana (oydan tashqaridagilar ham, qo'shni oylardan)
export function monthMatrix(year: number, month: number): string[][] {
  const first = toISODate(new Date(year, month, 1));
  const start = weekDates(first)[0];
  const weeks: string[][] = [];
  let cursor = start;
  do {
    const week = Array.from({ length: 7 }, (_, i) => addDaysISO(i, fromISODate(cursor)));
    weeks.push(week);
    cursor = addDaysISO(7, fromISODate(cursor));
  } while (fromISODate(cursor).getMonth() === month);
  return weeks;
}

// Imtihonlargacha qolgan kunlar (eng yaqindan)
export function examCountdowns(tasks: Task[], today: string): { task: Task; days: number }[] {
  return tasks
    .filter((t) => t.kind === 'imtihon' && !t.done && t.dueDate !== null && t.dueDate >= today)
    .map((t) => ({ task: t, days: daysBetween(today, t.dueDate!) }))
    .sort((a, b) => a.days - b.days);
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} daq`;
  return m === 0 ? `${h} soat` : `${h} soat ${m} daq`;
}
