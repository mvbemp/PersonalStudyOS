// TAKRORLASH TIZIMI (spaced repetition, SM-2 asosida).
// Har kartochkaga "keyingi takrorlash sanasi" beriladi:
//   Qayta — bugun yana;  Qiyin — sal keyin;  Yaxshi — interval × oson-lik;  Oson — yanada uzoqroq.
// Yaxshi eslangan kartochka tobora kamroq, qiyini tez-tez chiqadi.

import { addDaysISO, fromISODate } from './dates';

export type SrsState = {
  due: string; // "YYYY-MM-DD" — shu kuni (yoki undan keyin) takrorlanadi
  interval: number; // kun
  ease: number; // 1.3 … ~3
  reps: number; // ketma-ket muvaffaqiyatli takrorlar
  lapses: number; // necha marta unutilgan
  reviewed: number; // jami ko'rilgan
};

export type Rating = 'qayta' | 'qiyin' | 'yaxshi' | 'oson';
export const RATINGS: { value: Rating; label: string }[] = [
  { value: 'qayta', label: 'Qayta' },
  { value: 'qiyin', label: 'Qiyin' },
  { value: 'yaxshi', label: 'Yaxshi' },
  { value: 'oson', label: 'Oson' },
];

export const LEARNED_INTERVAL = 21; // 3 haftadan uzoq eslab qolsa — "o'zlashtirilgan"

export const newSrs = (today: string): SrsState => ({ due: today, interval: 0, ease: 2.5, reps: 0, lapses: 0, reviewed: 0 });

export function review(s: SrsState, rating: Rating, today: string): SrsState {
  const plus = (days: number) => addDaysISO(days, fromISODate(today));
  const reviewed = s.reviewed + 1;
  if (rating === 'qayta') {
    return { ...s, due: today, interval: 0, reps: 0, lapses: s.reps > 0 ? s.lapses + 1 : s.lapses, ease: Math.max(1.3, s.ease - 0.2), reviewed };
  }
  let interval: number;
  let ease = s.ease;
  if (rating === 'qiyin') {
    interval = s.reps === 0 ? 1 : Math.max(s.interval + 1, Math.round(s.interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else if (rating === 'yaxshi') {
    interval = s.reps === 0 ? 1 : s.reps === 1 ? 3 : Math.round(s.interval * ease);
  } else {
    interval = s.reps === 0 ? 4 : Math.round(Math.max(s.interval, 1) * ease * 1.3);
    ease += 0.15;
  }
  interval = Math.min(interval, 365);
  return { due: plus(interval), interval, ease: Math.round(ease * 100) / 100, reps: s.reps + 1, lapses: s.lapses, reviewed };
}

export type CardLevel = 'yangi' | 'organilmoqda' | 'ozlashtirilgan';
export function cardLevel(s: SrsState): CardLevel {
  if (s.reviewed === 0) return 'yangi';
  return s.interval >= LEARNED_INTERVAL ? 'ozlashtirilgan' : 'organilmoqda';
}

export const isDue = (s: SrsState, today: string) => s.due <= today;
