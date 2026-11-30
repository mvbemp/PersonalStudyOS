// EISENHOWER MATRITSASI — vazifani 4 ta chorakka ajratish (toza funksiya).
//
//   Muhim = yuqori muhimlik yoki imtihon.
//   Shoshilinch = muddati o'tgan yoki 2 kun ichida.
//
//   ┌──────────────────────┬──────────────────────┐
//   │ 1. Darhol bajaring   │ 2. Rejalashtiring     │  muhim
//   ├──────────────────────┼──────────────────────┤
//   │ 3. Tezda tugating    │ 4. Keyinga qoldiring  │  muhim emas
//   └──────────────────────┴──────────────────────┘
//      shoshilinch            shoshilinch emas

import type { Task } from '@/features/study/types';
import { daysBetween } from '@/lib/dates';

export type Quadrant = 'darhol' | 'rejala' | 'tugat' | 'keyin';

export const QUADRANTS: { value: Quadrant; title: string; hint: string; tone: 'red' | 'blue' | 'amber' | 'textMuted' }[] = [
  { value: 'darhol', title: 'Darhol bajaring', hint: 'Muhim va shoshilinch', tone: 'red' },
  { value: 'rejala', title: 'Rejalashtiring', hint: 'Muhim, lekin shoshilinch emas', tone: 'blue' },
  { value: 'tugat', title: 'Tezda tugating', hint: 'Shoshilinch, lekin muhim emas', tone: 'amber' },
  { value: 'keyin', title: 'Keyinga qoldiring', hint: 'Muhim ham, shoshilinch ham emas', tone: 'textMuted' },
];

export const URGENT_DAYS = 2;

export function isImportant(t: Pick<Task, 'priority' | 'kind'>): boolean {
  return t.priority === 'yuqori' || t.kind === 'imtihon';
}

export function isUrgent(t: Pick<Task, 'dueDate'>, today: string): boolean {
  return t.dueDate !== null && daysBetween(today, t.dueDate) <= URGENT_DAYS;
}

export function quadrantOf(t: Pick<Task, 'priority' | 'kind' | 'dueDate'>, today: string): Quadrant {
  const important = isImportant(t);
  const urgent = isUrgent(t, today);
  if (important && urgent) return 'darhol';
  if (important) return 'rejala';
  if (urgent) return 'tugat';
  return 'keyin';
}

export function groupByQuadrant(tasks: Task[], today: string): Record<Quadrant, Task[]> {
  const out: Record<Quadrant, Task[]> = { darhol: [], rejala: [], tugat: [], keyin: [] };
  for (const t of tasks) if (!t.done) out[quadrantOf(t, today)].push(t);
  for (const q of Object.keys(out) as Quadrant[]) out[q].sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  return out;
}
