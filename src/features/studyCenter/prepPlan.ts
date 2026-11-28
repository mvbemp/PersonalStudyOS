// IMTIHONGA TAYYORGARLIK REJASI — telefonning o'zida, AI'siz, darhol tuziladi.
//  • Har kun uchun BO'SH vaqtlar olinadi (darslar, vazifalar, rejalar hisobga olinadi).
//  • Zaif mavzular ko'proq seans oladi: <50% — 3 ta, <75% yoki tekshirilmagan — 2 ta, qolganlari — 1 ta.
//  • Kuniga ko'pi bilan 2 seans, oralarida 15 daqiqa tanaffus; imtihondan oldingi kun — umumiy takrorlash.

import { addDaysISO, daysBetween, fromISODate } from '@/lib/dates';
import { fromMinutes } from '@/features/planner/utils';
import { toMinutes } from '@/features/schedule/utils';
import type { FreeSlot } from '@/features/planner/types';
import type { PrepTopic } from './types';

export type PrepSession = { date: string; start: string; end: string; topic: string };

export const REVIEW_TOPIC = 'Umumiy takrorlash';
export const MAX_SESSIONS = 20;

export function topicWeight(t: PrepTopic): number {
  if (t.mastery === null) return 2;
  if (t.mastery < 50) return 3;
  if (t.mastery < 75) return 2;
  return 1;
}

// Zaif mavzular oldinda, og'irligiga qarab takrorlanadi: [A, B, C, A, B, A]
export function topicQueue(topics: PrepTopic[]): string[] {
  const sorted = [...topics].sort((a, b) => topicWeight(b) - topicWeight(a) || (a.mastery ?? 0) - (b.mastery ?? 0));
  const max = Math.max(0, ...sorted.map(topicWeight));
  const queue: string[] = [];
  for (let round = 0; round < max; round++) for (const t of sorted) if (topicWeight(t) > round) queue.push(t.name);
  return queue;
}

export function buildPrepPlan(opts: {
  topics: PrepTopic[];
  examDate: string;
  startDate: string; // odatda ertaga
  slotsFor: (date: string) => FreeSlot[];
  sessionMinutes?: number;
  maxPerDay?: number;
}): PrepSession[] {
  const { topics, examDate, startDate, slotsFor, sessionMinutes = 50, maxPerDay = 2 } = opts;
  const days = daysBetween(startDate, examDate);
  if (days <= 0 || topics.length === 0) return [];
  const dates = Array.from({ length: days }, (_, i) => addDaysISO(i, fromISODate(startDate)));
  const queue = topicQueue(topics);
  const sessions: PrepSession[] = [];
  let qi = 0;

  dates.forEach((date, dayIndex) => {
    const isLastDay = dayIndex === dates.length - 1 && dates.length >= 2;
    let placed = 0;
    for (const slot of slotsFor(date)) {
      let cursor = toMinutes(slot.start);
      while (placed < (isLastDay ? 1 : maxPerDay) && cursor + sessionMinutes <= toMinutes(slot.end) && sessions.length < MAX_SESSIONS) {
        const topic = isLastDay ? REVIEW_TOPIC : queue[qi++ % queue.length];
        sessions.push({ date, start: fromMinutes(cursor), end: fromMinutes(cursor + sessionMinutes), topic });
        cursor += sessionMinutes + 15;
        placed++;
      }
      if (placed >= maxPerDay || isLastDay) break;
    }
  });
  return sessions;
}
