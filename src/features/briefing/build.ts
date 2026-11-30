// KUNLIK HISOBOT (AI Daily Briefing) — toza funksiyalar. AI ishlamasa ham to'liq hisobot chiqadi;
// AI faqat shu hisobotdan qisqa tavsiya matni yozadi (aiBriefing.ts).

import type { Budget, Transaction } from '@/features/finance/types';
import type { FocusSession } from '@/features/focus/store';
import type { FreeSlot, PlanEvent } from '@/features/planner/types';
import { findFreeSlots, getOccurrences } from '@/features/planner/utils';
import { habitsForDay, weekStartISO } from '@/features/productivity/habits';
import type { Goal, Habit } from '@/features/productivity/types';
import type { Lesson } from '@/features/schedule/types';
import { getLessonsForDay, toMinutes } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import { addDaysISO, daysBetween, fromISODate, toISODate } from '@/lib/dates';

export type BriefingData = {
  lessons: Lesson[];
  tasks: Task[];
  events: PlanEvent[];
  sessions: FocusSession[];
  transactions: Transaction[];
  budget: Budget;
  goals: Goal[];
  habits: Habit[];
  habitLog: Record<string, string[]>;
};

export type MorningReport = {
  date: string;
  lessons: Lesson[];
  nextLesson: { lesson: Lesson; inMinutes: number } | null;
  dueToday: Task[];
  overdue: Task[];
  exams: { task: Task; days: number }[]; // 14 kun ichida
  freeSlots: FreeSlot[];
  freeMinutes: number;
  goals: Goal[]; // bugungi va shu haftalik, bajarilmagan
  habits: { habit: Habit; done: boolean }[];
  finance: { spentToday: number; monthSpent: number; monthLeft: number | null } | null;
  tips: string[];
};

export type EveningReport = {
  date: string;
  completed: Task[];
  missed: Task[]; // bugun muddati bo'lgan, bajarilmagan
  focusMinutes: number;
  habits: { done: number; total: number };
  goals: { done: number; total: number };
  expenses: number | null;
  score: number; // 0..100 — oddiy samaradorlik ko'rsatkichi
  tomorrow: { lessons: number; firstLesson: string | null; dueTasks: Task[]; exams: Task[] };
  tips: string[];
};

const dayOf = (ms: number) => toISODate(new Date(ms));
const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

function currentGoals(goals: Goal[], today: string): Goal[] {
  const week = weekStartISO(today);
  return goals.filter((g) => (g.scope === 'kun' && g.period === today) || (g.scope === 'hafta' && g.period === week));
}

export function buildMorning(data: BriefingData, now: Date, includeFinance: boolean): MorningReport {
  const today = toISODate(now);
  const nowMin = minutesOfDay(now);
  const lessons = getLessonsForDay(data.lessons, now.getDay());
  const upcoming = lessons.find((l) => toMinutes(l.start) > nowMin) ?? null;
  const active = data.tasks.filter((t) => !t.done);
  const dueToday = active.filter((t) => t.dueDate === today && t.kind !== 'imtihon');
  const overdue = active.filter((t) => t.dueDate !== null && t.dueDate < today);
  const exams = active
    .filter((t) => t.kind === 'imtihon' && t.dueDate !== null && t.dueDate >= today && daysBetween(today, t.dueDate) <= 14)
    .map((task) => ({ task, days: daysBetween(today, task.dueDate!) }))
    .sort((a, b) => a.days - b.days);
  const occ = getOccurrences(today, today, { lessons: data.lessons, tasks: data.tasks, events: data.events });
  const freeSlots = findFreeSlots(occ, { nowMinutes: nowMin });
  const freeMinutes = freeSlots.reduce((n, s) => n + s.minutes, 0);
  const goals = currentGoals(data.goals, today).filter((g) => !g.done);
  const habits = habitsForDay(data.habits, today).map((habit) => ({ habit, done: (data.habitLog[habit.id] ?? []).includes(today) }));

  let finance: MorningReport['finance'] = null;
  if (includeFinance) {
    const month = today.slice(0, 7);
    const expenses = data.transactions.filter((t) => t.type === 'xarajat');
    const monthSpent = expenses.filter((t) => t.date.startsWith(month)).reduce((n, t) => n + t.amount, 0);
    finance = {
      spentToday: expenses.filter((t) => t.date === today).reduce((n, t) => n + t.amount, 0),
      monthSpent,
      monthLeft: data.budget.monthlyLimit ? data.budget.monthlyLimit - monthSpent : null,
    };
  }

  const tips: string[] = [];
  if (overdue.length) tips.push(`Avval muddati o‘tgan ${overdue.length} ta vazifadan boshlang.`);
  if (exams[0] && exams[0].days <= 3) tips.push(`«${exams[0].task.title}» imtihoniga ${exams[0].days === 0 ? 'bugun' : `${exams[0].days} kun`} qoldi — bo‘sh vaqtning katta qismini takrorlashga bering.`);
  const longest = [...freeSlots].sort((a, b) => b.minutes - a.minutes)[0];
  if (longest && longest.minutes >= 50) tips.push(`Eng uzun bo‘sh vaqt: ${longest.start}–${longest.end}. Shu yerga 2 ta Pomodoro qo‘ying.`);
  if (finance && finance.monthLeft !== null && finance.monthLeft < 0) tips.push('Oylik byudjetdan oshdingiz — bugun faqat zarur xarajatlar.');
  if (habits.length && !tips.length) tips.push(`Bugun ${habits.length} ta odat rejada — kunni birinchisidan boshlang.`);

  return {
    date: today,
    lessons,
    nextLesson: upcoming ? { lesson: upcoming, inMinutes: toMinutes(upcoming.start) - nowMin } : null,
    dueToday,
    overdue,
    exams,
    freeSlots,
    freeMinutes,
    goals,
    habits,
    finance,
    tips: tips.slice(0, 3),
  };
}

export function buildEvening(data: BriefingData, now: Date, includeFinance: boolean): EveningReport {
  const today = toISODate(now);
  const tomorrow = addDaysISO(1, fromISODate(today));
  const completed = data.tasks.filter((t) => t.done && t.completedAt !== null && dayOf(t.completedAt) === today);
  const missed = data.tasks.filter((t) => !t.done && t.dueDate === today);
  const focusMinutes = data.sessions.filter((s) => dayOf(s.startedAt) === today).reduce((n, s) => n + s.minutes, 0);
  const todaysHabits = habitsForDay(data.habits, today);
  const habitsDone = todaysHabits.filter((h) => (data.habitLog[h.id] ?? []).includes(today)).length;
  const goals = currentGoals(data.goals, today).filter((g) => g.scope === 'kun');
  const goalsDone = goals.filter((g) => g.done).length;
  const expenses = includeFinance ? data.transactions.filter((t) => t.type === 'xarajat' && t.date === today).reduce((n, t) => n + t.amount, 0) : null;

  // Ko'rsatkich: vazifalar (40), fokus (30, 120 daqiqa = to'liq), odatlar (20), maqsadlar (10)
  const taskPart = completed.length + missed.length > 0 ? completed.length / (completed.length + missed.length) : completed.length > 0 ? 1 : 0.5;
  const focusPart = Math.min(1, focusMinutes / 120);
  const habitPart = todaysHabits.length ? habitsDone / todaysHabits.length : 0.5;
  const goalPart = goals.length ? goalsDone / goals.length : 0.5;
  const score = Math.round(taskPart * 40 + focusPart * 30 + habitPart * 20 + goalPart * 10);

  const tLessons = getLessonsForDay(data.lessons, fromISODate(tomorrow).getDay());
  const dueTasks = data.tasks.filter((t) => !t.done && t.dueDate === tomorrow && t.kind !== 'imtihon');
  const exams = data.tasks.filter((t) => !t.done && t.kind === 'imtihon' && t.dueDate !== null && t.dueDate >= tomorrow && daysBetween(today, t.dueDate) <= 3);

  const tips: string[] = [];
  if (missed.length) tips.push(`Bajarilmagan ${missed.length} ta vazifani ertangi rejaga ko‘chiring.`);
  if (focusMinutes < 25) tips.push('Bugun deyarli o‘qilmadi — ertaga kamida 2 ta Pomodoro rejalang.');
  if (exams.length) tips.push(`Yaqin imtihon: «${exams[0].title}». Ertaga takrorlash uchun vaqt ajrating.`);
  if (tLessons.length) tips.push(`Ertaga ${tLessons.length} ta dars, birinchisi ${tLessons[0].start} da — kech yotmang.`);
  if (!tips.length) tips.push('Ajoyib kun! Ertangi vazifalarni hozir ko‘rib chiqing.');

  return {
    date: today,
    completed,
    missed,
    focusMinutes,
    habits: { done: habitsDone, total: todaysHabits.length },
    goals: { done: goalsDone, total: goals.length },
    expenses,
    score,
    tomorrow: { lessons: tLessons.length, firstLesson: tLessons[0]?.start ?? null, dueTasks, exams },
    tips: tips.slice(0, 3),
  };
}

// AI'ga yuboriladigan qisqa matn — ismlar/izohlarsiz, faqat sarlavha va raqamlar
export function briefingForAi(kind: 'ertalab' | 'kechqurun', m: MorningReport | EveningReport): string {
  if (kind === 'ertalab') {
    const r = m as MorningReport;
    return [
      `Sana: ${r.date}`,
      `Darslar: ${r.lessons.map((l) => `${l.start} ${l.subject}`).join('; ') || 'yo‘q'}`,
      `Bugungi vazifalar: ${r.dueToday.map((t) => t.title).join('; ') || 'yo‘q'}`,
      `Muddati o‘tgan: ${r.overdue.length}`,
      `Imtihonlar: ${r.exams.map((e) => `${e.task.title} (${e.days} kun)`).join('; ') || 'yo‘q'}`,
      `Bo‘sh vaqtlar: ${r.freeSlots.map((s) => `${s.start}-${s.end}`).join(', ') || 'yo‘q'}`,
      `Maqsadlar: ${r.goals.map((g) => g.title).join('; ') || 'yo‘q'}`,
      `Odatlar: ${r.habits.map((h) => h.habit.title).join('; ') || 'yo‘q'}`,
      r.finance ? `Moliya: bugun ${r.finance.spentToday} so‘m, oyda ${r.finance.monthSpent} so‘m${r.finance.monthLeft !== null ? `, byudjetdan qoldi ${r.finance.monthLeft}` : ''}` : '',
    ].filter(Boolean).join('\n');
  }
  const r = m as EveningReport;
  return [
    `Sana: ${r.date}`,
    `Bajarildi: ${r.completed.map((t) => t.title).join('; ') || 'yo‘q'}`,
    `Bajarilmadi: ${r.missed.map((t) => t.title).join('; ') || 'yo‘q'}`,
    `O‘qish vaqti: ${r.focusMinutes} daqiqa`,
    `Odatlar: ${r.habits.done}/${r.habits.total}; kunlik maqsadlar: ${r.goals.done}/${r.goals.total}`,
    r.expenses !== null ? `Bugungi xarajat: ${r.expenses} so‘m` : '',
    `Ertaga: ${r.tomorrow.lessons} dars, muddatli vazifalar: ${r.tomorrow.dueTasks.map((t) => t.title).join('; ') || 'yo‘q'}`,
    `Ko‘rsatkich: ${r.score}/100`,
  ].filter(Boolean).join('\n');
}
