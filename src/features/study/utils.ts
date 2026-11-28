// MENING O'QISHIM — vazifalarni guruhlash va tartiblash.

import { daysBetween, todayISO } from '@/lib/dates';
import type { Priority, Task } from './types';

const priorityWeight: Record<Priority, number> = { yuqori: 0, orta: 1, past: 2 };

// Muddati yaqinroq va muhimroq vazifalar tepada
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.dueDate !== b.dueDate) {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate < b.dueDate ? -1 : 1;
    }
    return priorityWeight[a.priority] - priorityWeight[b.priority];
  });
}

export type TaskGroup = { key: string; title: string; tasks: Task[]; danger?: boolean };

// Faol vazifalarni guruhlarga ajratadi: Muddati o'tgan / Bugun / Ertaga / Shu hafta / Keyinroq / Muddatsiz
export function groupActiveTasks(tasks: Task[]): TaskGroup[] {
  const today = todayISO();
  const groups: TaskGroup[] = [
    { key: 'overdue', title: 'Muddati o‘tgan', tasks: [], danger: true },
    { key: 'today', title: 'Bugun', tasks: [] },
    { key: 'tomorrow', title: 'Ertaga', tasks: [] },
    { key: 'week', title: 'Shu hafta', tasks: [] },
    { key: 'later', title: 'Keyinroq', tasks: [] },
    { key: 'none', title: 'Muddatsiz', tasks: [] },
  ];
  const byKey = Object.fromEntries(groups.map((g) => [g.key, g]));

  for (const task of sortTasks(tasks)) {
    if (!task.dueDate) {
      byKey.none.tasks.push(task);
      continue;
    }
    const diff = daysBetween(today, task.dueDate);
    if (diff < 0) byKey.overdue.tasks.push(task);
    else if (diff === 0) byKey.today.tasks.push(task);
    else if (diff === 1) byKey.tomorrow.tasks.push(task);
    else if (diff <= 7) byKey.week.tasks.push(task);
    else byKey.later.tasks.push(task);
  }
  return groups.filter((g) => g.tasks.length > 0);
}

// Bosh sahifa uchun: bugungi va muddati o'tgan faol vazifalar
export function getUrgentTasks(tasks: Task[]): Task[] {
  const today = todayISO();
  return sortTasks(tasks.filter((t) => !t.done && t.dueDate !== null && t.dueDate <= today));
}

// Eng yaqin (bugun yoki keyinroq) bajarilmagan imtihon
export function getNextExam(tasks: Task[]): Task | undefined {
  const today = todayISO();
  return sortTasks(tasks.filter((t) => t.kind === 'imtihon' && !t.done && t.dueDate !== null && t.dueDate >= today))[0];
}

// Bugungi progress: bugun bajarilgan vazifalar / (bajarilgan + bugungi va muddati o'tgan bajarilmaganlar)
export function getDailyTaskProgress(tasks: Task[], now: Date = new Date()): { done: number; total: number } {
  const today = todayISO();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const doneToday = tasks.filter((t) => t.done && (t.completedAt ?? 0) >= startOfDay).length;
  const pending = tasks.filter((t) => !t.done && t.dueDate !== null && t.dueDate <= today).length;
  return { done: doneToday, total: doneToday + pending };
}
