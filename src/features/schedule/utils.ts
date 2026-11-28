// DARS JADVALI — yordamchi funksiyalar (hisob-kitoblar).
// Bu yerda ekran yo'q, faqat "toza" mantiq: vaqtni solishtirish, tekshirish va h.k.

import type { Lesson, LessonInput, LessonStatus } from './types';

// Hafta kunlari — dushanbadan boshlab (jadvalda shu tartibda ko'rsatamiz)
export const WEEK_DAYS = [
  { day: 1, short: 'Du', full: 'Dushanba' },
  { day: 2, short: 'Se', full: 'Seshanba' },
  { day: 3, short: 'Ch', full: 'Chorshanba' },
  { day: 4, short: 'Pa', full: 'Payshanba' },
  { day: 5, short: 'Ju', full: 'Juma' },
  { day: 6, short: 'Sh', full: 'Shanba' },
  { day: 0, short: 'Ya', full: 'Yakshanba' },
] as const;

export function getDayName(day: number): string {
  return WEEK_DAYS.find((d) => d.day === day)?.full ?? '';
}

// "08:30" → 510 (kun boshidan beri o'tgan daqiqalar). Vaqtlarni solishtirish uchun.
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Vaqt to'g'ri yozilganmi? "08:30" — ha, "8:3" yoki "25:00" — yo'q
export function isValidTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

// Berilgan kundagi darslar, boshlanish vaqti bo'yicha tartiblangan
export function getLessonsForDay(lessons: Lesson[], day: number): Lesson[] {
  return lessons
    .filter((lesson) => lesson.day === day)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}

// Dars holati: tugadimi, hozir ketyaptimi yoki hali oldindami
export function getLessonStatus(lesson: Lesson, nowMinutes: number): LessonStatus {
  if (nowMinutes >= toMinutes(lesson.end)) return 'tugadi';
  if (nowMinutes >= toMinutes(lesson.start)) return 'hozir';
  return 'kutilmoqda';
}

// 80 → "1 soat 20 daqiqa", 45 → "45 daqiqa"
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} daqiqa`;
  if (minutes === 0) return `${hours} soat`;
  return `${hours} soat ${minutes} daqiqa`;
}

// Shu kuni shu vaqtda boshqa dars bormi? (vaqtlar ustma-ust tushsa — to'qnashuv)
// excludeId — tahrirlanayotgan darsning o'zini hisobga olmaslik uchun
export function findConflict(
  lessons: Lesson[],
  input: LessonInput,
  excludeId?: string,
): Lesson | undefined {
  const start = toMinutes(input.start);
  const end = toMinutes(input.end);
  return lessons.find(
    (l) =>
      l.id !== excludeId &&
      l.day === input.day &&
      start < toMinutes(l.end) &&
      end > toMinutes(l.start),
  );
}

// Formani tekshiradi. Xato bo'lsa — o'zbekcha xabar, hammasi joyida bo'lsa — null
export function validateLesson(
  input: LessonInput,
  lessons: Lesson[],
  excludeId?: string,
): string | null {
  if (!input.subject.trim()) return 'Fan nomini kiriting';
  if (!isValidTime(input.start)) return 'Boshlanish vaqtini SS:DD ko‘rinishida kiriting (masalan, 08:30)';
  if (!isValidTime(input.end)) return 'Tugash vaqtini SS:DD ko‘rinishida kiriting (masalan, 09:50)';
  if (toMinutes(input.end) <= toMinutes(input.start)) {
    return 'Tugash vaqti boshlanish vaqtidan keyin bo‘lishi kerak';
  }
  const conflict = findConflict(lessons, input, excludeId);
  if (conflict) {
    return `Bu vaqtda boshqa dars bor: ${conflict.subject} (${conflict.start}–${conflict.end})`;
  }
  return null;
}
