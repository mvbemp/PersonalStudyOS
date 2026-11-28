// DARS JADVALI — ma'lumot turlari.
// "Tur" (type) — ma'lumot qanday ko'rinishda bo'lishini oldindan belgilaydi.
// Shu tufayli TypeScript xato yozsak darhol ogohlantiradi.

export const LESSON_TYPES = ['Ma’ruza', 'Amaliyot', 'Seminar', 'Laboratoriya'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

export type Lesson = {
  id: string;
  day: number; // 1 = Dushanba … 6 = Shanba, 0 = Yakshanba
  start: string; // "08:30"
  end: string; // "09:50"
  subject: string; // fan nomi
  room: string; // xona (ixtiyoriy, bo'sh bo'lishi mumkin)
  teacher: string; // o'qituvchi (ixtiyoriy)
  type: LessonType;
};

// Yangi dars qo'shishda id hali yo'q — uni store o'zi yaratadi
export type LessonInput = Omit<Lesson, 'id'>;

export type LessonStatus = 'tugadi' | 'hozir' | 'kutilmoqda';
