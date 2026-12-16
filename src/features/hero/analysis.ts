// O'QISH TAHLILI — imtihonlar, darslar va vazifalarni birga ko'rib, aniq tavsiyalar (AI'siz, internetsiz).
// Hero'dan kelgan va qo'lda kiritilgan ma'lumotlarning hammasi hisobga olinadi.

import type { Lesson } from '@/features/schedule/types';
import { getDayName, toMinutes } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import { addDaysISO, daysBetween, formatShortDate, fromISODate } from '@/lib/dates';

export type Insight = { tone: 'red' | 'amber' | 'blue' | 'green'; icon: string; text: string };

export type StudyAnalysis = {
  upcomingExams: (Task & { inDays: number })[]; // 21 kun ichida
  dueSoon: (Task & { inDays: number })[]; // 7 kun ichidagi vazifalar
  overdue: Task[];
  weekMinutes: number; // haftalik dars vaqti
  busiestDay: { day: number; minutes: number; count: number } | null;
  insights: Insight[];
};

const norm = (s: string) => s.trim().toLowerCase();
const daysWord = (n: number) => (n === 0 ? 'bugun' : n === 1 ? 'ertaga' : `${n} kundan keyin`);

export function analyzeStudy(tasks: Task[], lessons: Lesson[], today: string): StudyAnalysis {
  const open = tasks.filter((t) => !t.done && t.dueDate);
  const withDays = open.map((t) => ({ ...t, inDays: daysBetween(today, t.dueDate!) }));
  const upcomingExams = withDays.filter((t) => t.kind === 'imtihon' && t.inDays >= 0 && t.inDays <= 21).sort((a, b) => a.inDays - b.inDays);
  const dueSoon = withDays.filter((t) => t.kind !== 'imtihon' && t.inDays >= 0 && t.inDays <= 7).sort((a, b) => a.inDays - b.inDays);
  const overdue = withDays.filter((t) => t.kind !== 'imtihon' && t.inDays < 0).sort((a, b) => a.inDays - b.inDays);

  const perDay = new Map<number, { minutes: number; count: number }>();
  for (const l of lessons) {
    const d = perDay.get(l.day) ?? { minutes: 0, count: 0 };
    d.minutes += Math.max(0, toMinutes(l.end) - toMinutes(l.start));
    d.count++;
    perDay.set(l.day, d);
  }
  const weekMinutes = [...perDay.values()].reduce((n, d) => n + d.minutes, 0);
  const busiest = [...perDay.entries()].sort((a, b) => b[1].minutes - a[1].minutes)[0];
  const busiestDay = busiest ? { day: busiest[0], ...busiest[1] } : null;

  const insights: Insight[] = [];

  // 1) Yaqin imtihonlar — tayyorgarlik rejasi
  for (const e of upcomingExams.slice(0, 3)) {
    const subjectLessons = lessons.filter((l) => e.subject && norm(l.subject) === norm(e.subject));
    const before = subjectLessons.length ? ` Haftada ${subjectLessons.length} ta «${e.subject}» darsi bor — tushunmagan joylaringizni o‘sha darslarda so‘rang.` : '';
    const plan = e.inDays <= 1 ? 'Bugun asosiy mavzularni takrorlang va kartochkalar bilan o‘zingizni tekshiring.' : e.inDays <= 7 ? `Har kuni ~${Math.max(30, Math.round(180 / e.inDays / 15) * 15)} daqiqa ajrating.` : 'Haftasiga 2–3 marta qisqa takrorlash yetarli.';
    insights.push({ tone: e.inDays <= 3 ? 'red' : 'amber', icon: 'school-outline', text: `${e.subject || e.title}: ${e.title.toLowerCase() !== (e.subject || '').toLowerCase() ? `${e.title}, ` : ''}${daysWord(e.inDays)} (${formatShortDate(e.dueDate!)}). ${plan}${before}` });
  }

  // 2) Muddati o'tgan va yaqin vazifalar
  if (overdue.length) insights.push({ tone: 'red', icon: 'alert-circle-outline', text: `${overdue.length} ta vazifaning muddati o‘tgan: ${overdue.slice(0, 3).map((t) => `«${t.title}»`).join(', ')}. Avval shularni yoping yoki o‘qituvchi bilan gaplashing.` });
  if (dueSoon.length) {
    const first = dueSoon[0];
    insights.push({ tone: 'amber', icon: 'time-outline', text: `7 kun ichida ${dueSoon.length} ta vazifa. Eng yaqini: «${first.title}»${first.subject ? ` (${first.subject})` : ''} — ${daysWord(first.inDays)}.` });
  }

  // 3) Bir kunga to'plangan muddatlar
  const byDate = new Map<string, number>();
  for (const t of [...upcomingExams, ...dueSoon]) byDate.set(t.dueDate!, (byDate.get(t.dueDate!) ?? 0) + 1);
  const crowded = [...byDate.entries()].filter(([, n]) => n >= 2).sort((a, b) => a[0].localeCompare(b[0]))[0];
  if (crowded) insights.push({ tone: 'amber', icon: 'layers-outline', text: `${formatShortDate(crowded[0])} kuni ${crowded[1]} ta muddat to‘g‘ri keladi — kamida bittasini oldinroq tugating.` });

  // 4) Imtihon kuni darslar ham bormi
  for (const e of upcomingExams.slice(0, 5)) {
    const dow = fromISODate(e.dueDate!).getDay();
    const same = lessons.filter((l) => l.day === dow);
    if (same.length >= 3) {
      insights.push({ tone: 'blue', icon: 'calendar-outline', text: `${formatShortDate(e.dueDate!)} (${getDayName(dow)}) kuni imtihon bilan birga ${same.length} ta dars bor — tayyorgarlikni oldingi kunga suring.` });
      break;
    }
  }

  // 5) Eng band kun va bo'sh kunlar
  if (busiestDay && busiestDay.count >= 4) insights.push({ tone: 'blue', icon: 'barbell-outline', text: `${getDayName(busiestDay.day)} — eng band kun (${busiestDay.count} ta dars, ${Math.round(busiestDay.minutes / 60)} soat). O‘sha kuni og‘ir vazifa rejalashtirmang.` });
  const free = [1, 2, 3, 4, 5, 6].filter((d) => !perDay.has(d));
  if (free.length && (upcomingExams.length || dueSoon.length)) insights.push({ tone: 'green', icon: 'sunny-outline', text: `${free.map(getDayName).join(', ')} — darssiz kun(lar). Imtihonga tayyorgarlik va vazifalar uchun eng qulay vaqt.` });

  if (!insights.length) insights.push({ tone: 'green', icon: 'checkmark-circle-outline', text: 'Yaqin 3 haftada imtihon yoki shoshilinch vazifa yo‘q. Ajoyib — bo‘sh vaqtni takrorlashga ishlating.' });

  return { upcomingExams, dueSoon, overdue, weekMinutes, busiestDay, insights };
}

export const nextWeekISO = (today: string) => addDaysISO(7, fromISODate(today));
