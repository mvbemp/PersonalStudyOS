// KUNNING BAND VA BO'SH VAQTLARI — joriy ma'lumotlar (darslar, vazifalar, rejalar) asosida.
// AI agent, imtihonga tayyorgarlik rejasi va boshqa bo'limlar shu yerdan foydalanadi.

import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { todayISO } from '@/lib/dates';
import { usePlannerStore } from './store';
import { findFreeSlots, getOccurrences } from './utils';

export function freeSlotsFor(date: string) {
  const data = { lessons: useScheduleStore.getState().lessons, tasks: useStudyStore.getState().tasks, events: usePlannerStore.getState().events };
  const items = getOccurrences(date, date, data);
  const now = new Date();
  const nowMinutes = date === todayISO() ? now.getHours() * 60 + now.getMinutes() : undefined;
  return { items, free: findFreeSlots(items, { nowMinutes }) };
}
