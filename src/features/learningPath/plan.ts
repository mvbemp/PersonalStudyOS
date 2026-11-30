// YO'L XARITASI MANTIG'I — sof funksiyalar (AI'siz ishlaydi, testlanadi).
//
//  • Haftalik reja (outline): AI'dan yoki shablondan (AI'siz) — har hafta 1–5 mavzu.
//  • Kunlik vazifalar: har mavzu — o'qish → amaliyot; hafta oxirida takrorlash va nazorat testi;
//    o'tgan hafta mavzulari ham takrorlanadi (oraliqli takrorlash). Dam olish kunlari hisobga olinadi.
//  • Progress va "ortda qolish": rejaga ko'ra bugungacha bajarilishi kerak bo'lgan ish bilan solishtiriladi.
//  • Qayta moslash: bajarilmagan vazifalar bugundan boshlab muddatgacha qayta taqsimlanadi.

import type { FreeSlot } from '@/features/planner/types';
import { fromMinutes } from '@/features/planner/utils';
import { toMinutes } from '@/features/schedule/utils';
import { addDaysISO, daysBetween, fromISODate } from '@/lib/dates';
import type { LearningPath, PathLevel, PathTask, PathTaskKind, PathWeek } from './types';

export const MAX_DAYS = 182; // ~6 oy

let seq = 0;
const tid = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

export function isStudyDay(iso: string, daysPerWeek: 5 | 6 | 7): boolean {
  const d = fromISODate(iso).getDay();
  if (daysPerWeek === 7) return true;
  if (daysPerWeek === 6) return d !== 0; // yakshanba — dam
  return d !== 0 && d !== 6; // shanba-yakshanba — dam
}

export function studyDays(start: string, end: string, daysPerWeek: 5 | 6 | 7): string[] {
  const out: string[] = [];
  const n = Math.min(MAX_DAYS, daysBetween(start, end) + 1);
  for (let i = 0; i < n; i++) {
    const iso = addDaysISO(i, fromISODate(start));
    if (isStudyDay(iso, daysPerWeek)) out.push(iso);
  }
  return out;
}

export function weekCount(start: string, end: string): number {
  return Math.max(1, Math.ceil(Math.min(MAX_DAYS, daysBetween(start, end) + 1) / 7));
}

// AI'siz shablon: bosqichlar darajaga qarab tanlanadi
export function templateOutline(topic: string, level: PathLevel, weeks: number): PathWeek[] {
  const t = topic.trim();
  const stages: { title: string; goal: string; topics: string[] }[] = [
    ...(level === 'yangi' || level === 'boshlangich'
      ? [{ title: 'Asoslar', goal: `${t} nima va nima uchun kerak — umumiy tasavvur`, topics: [`${t}: asosiy tushunchalar`, `${t}: atamalar lug‘ati`, 'Oddiy misollar'] }]
      : []),
    { title: 'Asosiy mavzular', goal: 'Eng ko‘p ishlatiladigan bilimlarni o‘zlashtirish', topics: [`${t}: 1-asosiy mavzu`, `${t}: 2-asosiy mavzu`, 'Mavzular bo‘yicha mashqlar'] },
    { title: 'Amaliyot', goal: 'Bilimni masala va mashqlarda qo‘llash', topics: ['Masalalar yechish', 'Xatolar ustida ishlash', 'Real misol'] },
    ...(level !== 'yangi' ? [{ title: 'Chuqurlashtirish', goal: 'Murakkab holatlar va nozik jihatlar', topics: [`${t}: murakkab mavzular`, 'Qiyin masalalar', 'Mustaqil tadqiqot'] }] : []),
    { title: 'Yakuniy loyiha va takrorlash', goal: 'Hammasini bitta ishda qo‘llash va mustahkamlash', topics: ['Kichik loyiha', 'Umumiy takrorlash', 'Yakuniy nazorat'] },
  ];
  // Haftalar soniga moslash: bosqichlar haftalarga teng taqsimlanadi (bir bosqich bir necha hafta bo'lsa — raqamlanadi)
  // Birinchi hafta — birinchi bosqich, oxirgi hafta — doim yakuniy bosqich (loyiha/takrorlash)
  const n = stages.length;
  const stageOf = (i: number) => (weeks >= n ? Math.floor((i * n) / weeks) : weeks === 1 ? n - 1 : Math.round((i * (n - 1)) / (weeks - 1)));
  const idx = Array.from({ length: weeks }, (_, i) => stageOf(i));
  return idx.map((st, i) => {
    const total = idx.filter((x) => x === st).length;
    const nth = idx.slice(0, i + 1).filter((x) => x === st).length;
    const stage = stages[st];
    return { index: i + 1, title: total > 1 ? `${stage.title} (${nth})` : stage.title, goal: stage.goal, topics: stage.topics };
  });
}

// AI javobini tekshirish va haftalar soniga moslash
export function normalizeOutline(raw: unknown, weeks: number): PathWeek[] | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { weeks?: unknown }).weeks)) return null;
  const list = ((raw as { weeks: unknown[] }).weeks ?? [])
    .map((w) => {
      const o = (w ?? {}) as Record<string, unknown>;
      const topics = Array.isArray(o.topics) ? o.topics.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim().slice(0, 80)).slice(0, 5) : [];
      const title = typeof o.title === 'string' ? o.title.trim().slice(0, 60) : '';
      const goal = typeof o.goal === 'string' ? o.goal.trim().slice(0, 160) : '';
      return title && topics.length ? { title, goal, topics } : null;
    })
    .filter((w): w is { title: string; goal: string; topics: string[] } => w !== null);
  if (list.length === 0) return null;
  // Ko'p bo'lsa — oxirgilari birlashtiriladi; kam bo'lsa — oxirgisi "takrorlash" haftalari bilan to'ldiriladi
  let fitted = list.slice(0, weeks);
  if (list.length > weeks) fitted[weeks - 1] = { ...fitted[weeks - 1], topics: [...new Set(list.slice(weeks - 1).flatMap((w) => w.topics))].slice(0, 5) };
  while (fitted.length < weeks) fitted = [...fitted, { title: 'Takrorlash va mustahkamlash', goal: 'O‘tilganlarni mustahkamlash', topics: fitted[fitted.length - 1].topics.slice(0, 3) }];
  return fitted.map((w, i) => ({ index: i + 1, ...w }));
}

// Kunlik vazifalar
export function buildTasks(weeks: PathWeek[], start: string, deadline: string, minutesPerDay: number, daysPerWeek: 5 | 6 | 7): PathTask[] {
  const days = studyDays(start, deadline, daysPerWeek);
  const tasks: PathTask[] = [];
  const make = (week: number, date: string, title: string, kind: PathTaskKind): PathTask => ({ id: tid(), week, date, title, kind, minutes: minutesPerDay, done: false, doneAt: null });
  weeks.forEach((w, wi) => {
    const weekStart = addDaysISO(wi * 7, fromISODate(start));
    const weekEnd = addDaysISO(wi * 7 + 6, fromISODate(start));
    const wd = days.filter((d) => d >= weekStart && d <= weekEnd);
    if (wd.length === 0) return;
    // Tabiiy tartib: o'qish → amaliyot (har mavzu), so'ng o'tgan hafta takrorlanadi (oraliqli takrorlash)
    type Step = { title: string; kind: PathTaskKind; prio: number };
    const plan: Step[] = [];
    w.topics.forEach((t, ti) => {
      plan.push({ title: t, kind: 'oqish', prio: ti });
      plan.push({ title: `${t} — mashqlar`, kind: /loyiha/i.test(t) ? 'loyiha' : 'amaliyot', prio: 100 + ti });
    });
    if (wi > 0) plan.push({ title: `Takrorlash: ${weeks[wi - 1].title}`, kind: 'takrorlash', prio: 50 });
    const test = { title: `Nazorat testi: ${w.title}`, kind: 'test' as const };
    const slots = wd.length - 1; // oxirgi kun — nazorat testi
    if (slots <= 0) {
      tasks.push(make(w.index, wd[0], `${w.title}: ${w.topics[0]}`, 'oqish'));
      return;
    }
    // Joy yetmasa — muhimlik bo'yicha (o'qish → takrorlash → mashqlar) tanlanadi, tartib saqlanadi
    let body = plan;
    if (plan.length > slots) {
      const keep = new Set([...plan].sort((x, y) => x.prio - y.prio).slice(0, slots));
      body = plan.filter((p) => keep.has(p));
    }
    body.forEach((p, i) => tasks.push(make(w.index, wd[i], p.title, p.kind)));
    // Bo'sh qolgan kunlar — mavzular bo'yicha qo'shimcha amaliyot
    for (let i = body.length; i < slots; i++) tasks.push(make(w.index, wd[i], `${w.topics[(i - body.length) % w.topics.length]} — qo‘shimcha amaliyot`, 'amaliyot'));
    tasks.push(make(w.index, wd[wd.length - 1], test.title, test.kind));
  });
  return tasks;
}

export type PathProgress = { done: number; total: number; percent: number; expected: number; behind: number; status: 'oldinda' | 'rejada' | 'ortda' | 'tugadi' };

export function pathProgress(p: Pick<LearningPath, 'tasks'>, today: string): PathProgress {
  const total = p.tasks.length;
  const done = p.tasks.filter((t) => t.done).length;
  const due = p.tasks.filter((t) => t.date < today).length;
  const behind = p.tasks.filter((t) => !t.done && t.date < today).length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const expected = total ? Math.round((due / total) * 100) : 0;
  const status = total > 0 && done === total ? 'tugadi' : behind >= 2 ? 'ortda' : done > due ? 'oldinda' : 'rejada';
  return { done, total, percent, expected, behind, status };
}

// Bajarilmagan vazifalarni bugundan boshlab muddatgacha qayta taqsimlash (tartib saqlanadi)
export function rebalance(p: LearningPath, today: string): { tasks: PathTask[]; overflow: number } {
  const done = p.tasks.filter((t) => t.done);
  const todo = p.tasks.filter((t) => !t.done).sort((a, b) => a.date.localeCompare(b.date) || a.week - b.week);
  const from = today > p.startDate ? today : p.startDate;
  const days = studyDays(from, p.deadline, p.daysPerWeek);
  if (days.length === 0) return { tasks: p.tasks, overflow: todo.length };
  const perDay = Math.max(1, Math.ceil(todo.length / days.length));
  const moved = todo.map((t, i) => ({ ...t, date: days[Math.min(days.length - 1, Math.floor(i / perDay))] }));
  return { tasks: [...done, ...moved].sort((a, b) => a.date.localeCompare(b.date)), overflow: perDay > 1 ? todo.length - days.length : 0 };
}

// Kalendarga: keyingi N kunning bajarilmagan vazifalari → bo'sh vaqtga joylashtiriladi
export function placeInCalendar(tasks: PathTask[], from: string, days: number, slotsFor: (date: string) => FreeSlot[]): { task: PathTask; date: string; start: string; end: string }[] {
  const to = addDaysISO(days - 1, fromISODate(from));
  const out: { task: PathTask; date: string; start: string; end: string }[] = [];
  const byDate = new Map<string, PathTask[]>();
  for (const t of tasks) if (!t.done && t.date >= from && t.date <= to) byDate.set(t.date, [...(byDate.get(t.date) ?? []), t]);
  for (const [date, list] of byDate) {
    const slots = slotsFor(date).map((s) => ({ start: toMinutes(s.start), end: toMinutes(s.end) }));
    for (const t of list) {
      const slot = slots.find((s) => s.end - s.start >= t.minutes);
      if (!slot) continue; // joy yo'q — kalendarga qo'yilmaydi (vazifa ro'yxatda qoladi)
      out.push({ task: t, date, start: fromMinutes(slot.start), end: fromMinutes(slot.start + t.minutes) });
      slot.start += t.minutes + 10;
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
}
