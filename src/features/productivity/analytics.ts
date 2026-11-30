// SAMARADORLIK TAHLILI — toza funksiyalar (AI'siz ishlaydi; AI faqat shu raqamlardan matn yozadi).
//
//  • Haftalik: har kun fokus daqiqalari va bajarilgan vazifalar
//  • Eng samarali soat — oxirgi 28 kundagi fokus seanslari bo'yicha
//  • Kam vaqt ajratilgan fanlar — jadvalda bor, lekin 14 kunda < 30 daqiqa o'qilgan
//  • Kechiktirilayotgan vazifalar — muddati o'tgan, bajarilmagan

import type { FocusSession } from '@/features/focus/store';
import type { Lesson } from '@/features/schedule/types';
import type { Task } from '@/features/study/types';
import { addDaysISO, daysBetween, fromISODate, toISODate } from '@/lib/dates';
import { normalize } from '@/lib/search';
import { completionRate } from './habits';
import type { Habit } from './types';

export type DayStat = { date: string; focusMinutes: number; tasksDone: number };

export type WeeklyStats = {
  days: DayStat[];
  totalFocus: number;
  totalTasksDone: number;
  bestHour: number | null; // 0..23
  neglected: { subject: string; minutes: number }[];
  overdue: Task[];
  habitPercent: number | null;
  focusChange: number | null; // o'tgan haftaga nisbatan, foiz
};

type Input = { sessions: FocusSession[]; tasks: Task[]; lessons: Lesson[]; habits: Habit[]; habitLog: Record<string, string[]> };

const dayOf = (ms: number) => toISODate(new Date(ms));

export function weeklyStats(data: Input, today: string): WeeklyStats {
  const days: DayStat[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(i - 6, fromISODate(today));
    return {
      date,
      focusMinutes: data.sessions.filter((s) => dayOf(s.startedAt) === date).reduce((n, s) => n + s.minutes, 0),
      tasksDone: data.tasks.filter((t) => t.done && t.completedAt !== null && dayOf(t.completedAt) === date).length,
    };
  });
  const totalFocus = days.reduce((n, d) => n + d.focusMinutes, 0);

  // O'tgan hafta bilan solishtirish
  const prevFrom = addDaysISO(-13, fromISODate(today));
  const prevTo = addDaysISO(-7, fromISODate(today));
  const prevFocus = data.sessions.filter((s) => {
    const d = dayOf(s.startedAt);
    return d >= prevFrom && d <= prevTo;
  }).reduce((n, s) => n + s.minutes, 0);

  // Eng samarali soat (kamida 60 daqiqa ma'lumot bo'lsa)
  const from28 = addDaysISO(-27, fromISODate(today));
  const byHour = new Array<number>(24).fill(0);
  let recent = 0;
  for (const s of data.sessions) {
    if (dayOf(s.startedAt) < from28) continue;
    byHour[new Date(s.startedAt).getHours()] += s.minutes;
    recent += s.minutes;
  }
  const bestHour = recent >= 60 ? byHour.indexOf(Math.max(...byHour)) : null;

  // Kam vaqt ajratilgan fanlar
  const from14 = addDaysISO(-13, fromISODate(today));
  const minutesBySubject = new Map<string, number>();
  for (const s of data.sessions) {
    if (dayOf(s.startedAt) < from14 || !s.subject) continue;
    const k = normalize(s.subject);
    minutesBySubject.set(k, (minutesBySubject.get(k) ?? 0) + s.minutes);
  }
  const subjects = new Map<string, string>();
  for (const l of data.lessons) if (l.subject.trim()) subjects.set(normalize(l.subject), l.subject.trim());
  const neglected = [...subjects.entries()]
    .map(([key, subject]) => ({ subject, minutes: minutesBySubject.get(key) ?? 0 }))
    .filter((x) => x.minutes < 30)
    .sort((a, b) => a.minutes - b.minutes)
    .slice(0, 5);

  const overdue = data.tasks.filter((t) => !t.done && t.dueDate !== null && t.dueDate < today).sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));

  const active = data.habits.filter((h) => !h.archived);
  let planned = 0;
  let done = 0;
  for (const h of active) {
    const r = completionRate(h, data.habitLog[h.id] ?? [], today, 7);
    planned += r.planned;
    done += r.done;
  }

  return {
    days,
    totalFocus,
    totalTasksDone: days.reduce((n, d) => n + d.tasksDone, 0),
    bestHour,
    neglected,
    overdue,
    habitPercent: planned ? Math.round((done / planned) * 100) : null,
    focusChange: prevFocus > 0 ? Math.round(((totalFocus - prevFocus) / prevFocus) * 100) : null,
  };
}

// Mahalliy tavsiyalar (AI'siz) — qisqa, aniq
export function productivityTips(s: WeeklyStats, today: string): string[] {
  const tips: string[] = [];
  if (s.overdue.length > 0) {
    const oldest = s.overdue[0];
    tips.push(`${s.overdue.length} ta vazifa muddati o‘tgan. Eng eskisi — «${oldest.title}» (${daysBetween(oldest.dueDate!, today)} kun). Uni bugun bajaring yoki yangi muddat qo‘ying.`);
  }
  if (s.bestHour !== null) tips.push(`Siz eng ko‘p soat ${String(s.bestHour).padStart(2, '0')}:00 atrofida o‘qiysiz — qiyin fanlarni shu vaqtga qo‘ying.`);
  if (s.neglected.length > 0) tips.push(`Kam vaqt ajratilgan fanlar: ${s.neglected.map((n) => n.subject).join(', ')}. Har biriga haftada kamida 2 ta Pomodoro qo‘shing.`);
  if (s.totalFocus === 0) tips.push('Bu hafta Pomodoro ishlatilmagan. Kuniga bitta 25 daqiqalik seansdan boshlang.');
  else if (s.focusChange !== null && s.focusChange <= -25) tips.push(`O‘qish vaqti o‘tgan haftaga nisbatan ${Math.abs(s.focusChange)}% kamaydi.`);
  else if (s.focusChange !== null && s.focusChange >= 25) tips.push(`Zo‘r! O‘qish vaqti o‘tgan haftaga nisbatan ${s.focusChange}% oshdi.`);
  if (s.habitPercent !== null && s.habitPercent < 50) tips.push('Odatlarning yarmidan kami bajarilgan — odatlar sonini kamaytirib, eng muhimiga e’tibor bering.');
  return tips.slice(0, 4);
}
