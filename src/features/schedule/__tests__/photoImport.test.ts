// RASMDAN JADVAL TESTLARI: AI javobini tekshirish/tozalash, hafta tanlash, almashtirish va qaytarish.

import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { buildNotificationPlan } from '@/features/planner/notifications';
import { diffWeeks, normalizeDay, normalizeLessonType, normalizeTime, targetWeek, validateSchedule } from '@/features/schedule/photoImport';
import { useScheduleStore } from '@/features/schedule/store';
import { DEFAULT_REMINDERS } from '@/features/settings/store';

jest.mock('@/features/ai/request', () => ({ aiJson: jest.fn() }));

describe('normalizeTime', () => {
  test('turli yozuvlarni SS:DD ga keltiradi', () => {
    expect(normalizeTime('8:30')).toBe('08:30');
    expect(normalizeTime('08.30')).toBe('08:30');
    expect(normalizeTime('8-30')).toBe('08:30');
    expect(normalizeTime('0830')).toBe('08:30');
    expect(normalizeTime('13:00:00')).toBe('13:00');
  });
  test('noto‘g‘ri vaqt — null', () => {
    expect(normalizeTime('25:00')).toBeNull();
    expect(normalizeTime('ertalab')).toBeNull();
    expect(normalizeTime(undefined)).toBeNull();
  });
});

describe('normalizeDay va normalizeLessonType', () => {
  test('kun raqami va nomlari', () => {
    expect(normalizeDay(1)).toBe(1);
    expect(normalizeDay(7)).toBe(0);
    expect(normalizeDay('3')).toBe(3);
    expect(normalizeDay('Payshanba')).toBe(4);
    expect(normalizeDay('Shanba')).toBe(6);
    expect(normalizeDay('Вторник')).toBe(2);
    expect(normalizeDay(9)).toBeNull();
  });
  test('dars turi', () => {
    expect(normalizeLessonType('Лекция')).toBe('Ma’ruza');
    expect(normalizeLessonType('amaliy mashg‘ulot')).toBe('Amaliyot');
    expect(normalizeLessonType('Laboratoriya ishi')).toBe('Laboratoriya');
    expect(normalizeLessonType('seminar')).toBe('Seminar');
  });
});

describe('validateSchedule', () => {
  test('jadval emas — null', () => {
    expect(validateSchedule({ is_schedule: false, lessons: [] })).toBeNull();
    expect(validateSchedule(null)).toBeNull();
  });

  test('noto‘g‘ri qatorlarni tashlaydi, takrorni olib tashlaydi, tartiblaydi', () => {
    const r = validateSchedule({
      is_schedule: true,
      lessons: [
        { day: 2, start: '10:00', end: '11:20', subject: 'Fizika', type: 'Amaliyot' },
        { day: 1, start: '8:30', end: '9:50', subject: 'Oliy matematika', room: '204', teacher: 'Karimov A.' },
        { day: 1, start: '08:30', end: '09:50', subject: 'oliy matematika' }, // takror (ikkinchi rasmda)
        { day: 1, start: '11:00', end: '10:00', subject: 'Xato vaqt' }, // tugash < boshlanish
        { day: 3, start: '', end: '', subject: 'Vaqtsiz' },
        { day: 0, start: '09:00', end: '10:00', subject: 'Yakshanba darsi' },
      ],
    })!;
    expect(r.lessons.map((l) => `${l.day} ${l.start} ${l.subject}`)).toEqual(['1 08:30 Oliy matematika', '2 10:00 Fizika', '0 09:00 Yakshanba darsi']);
    expect(r.skipped).toBe(2);
    expect(r.lessons[0]).toMatchObject({ room: '204', teacher: 'Karimov A.', type: 'Ma’ruza' });
    expect(r.warnings.some((w) => w.includes('2 ta qatorni'))).toBe(true);
  });

  test('ustma-ust darslar haqida ogohlantiradi, lekin o‘chirmaydi', () => {
    const r = validateSchedule({
      is_schedule: true,
      lessons: [
        { day: 1, start: '08:30', end: '09:50', subject: 'A' },
        { day: 1, start: '09:00', end: '10:20', subject: 'B' },
      ],
    })!;
    expect(r.lessons).toHaveLength(2);
    expect(r.warnings.some((w) => w.includes('ustma-ust'))).toBe(true);
  });
});

describe('Skrinshotlar (sanali, haftaning bir qismi) — Kokand University ilovasi', () => {
  // Foydalanuvchi chorshanba 16-dekabr kuni yuborgan 2 ta skrinshot mazmuni
  const ai = {
    is_schedule: true,
    lessons: [
      { day: 4, date: '2026-12-17', start: '09:55', end: '11:15', subject: 'Sanoat iqtisodiyoti', teacher: 'Siddiqova Farangizxon Ravshanjon Qizi', room: 'Ауд. B-302', type: 'Seminar' },
      { day: 4, date: '2026-12-17', start: '11:20', end: '12:40', subject: 'Moliya bozorlari va institutlari', teacher: 'Turonova Diyora Valijon Qizi', room: 'Ауд. A-209', type: 'Seminar' },
      { day: 4, date: '2026-12-17', start: '12:45', end: '14:05', subject: 'Statistika', teacher: 'YUSUPOV ABBOSXON ALIYEVICH', room: 'Ауд. D-310', type: 'Maruza' },
      { day: 5, date: '2026-12-18', start: '08:30', end: '09:50', subject: 'Statistika', teacher: 'Sottiboyev Muzaffar Sobirjonovich', room: 'Ауд. A-305', type: 'Seminar' },
      { day: 5, date: '2026-12-18', start: '09:55', end: '11:15', subject: 'Xorijiy til', teacher: 'Nasirdinov Oybek Abdubannonovich', room: 'Ауд. A-404', type: 'Amaliy mashgulot' },
      { day: 2, date: '2026-12-21', start: '11:20', end: '12:40', subject: 'Statistika', teacher: 'YUSUPOV ABBOSXON ALIYEVICH', type: 'Maruza' }, // AI kunni xato yozgan — sana dushanba
    ],
  };
  const week = targetWeek(new Date(2026, 11, 16, 21, 27));

  test('kun sanadan olinadi, turlar to‘g‘ri, faqat ko‘ringan kunlar', () => {
    const r = validateSchedule(ai, week)!;
    expect(r.lessons).toHaveLength(6);
    expect(r.days.sort()).toEqual([1, 4, 5]);
    expect(r.lessons.find((l) => l.subject === 'Xorijiy til')?.type).toBe('Amaliyot');
    expect(r.lessons.find((l) => l.day === 1)?.subject).toBe('Statistika'); // 21-dekabr — dushanba
    expect(r.lessons.find((l) => l.subject === 'Sanoat iqtisodiyoti')?.teacher).toBe('Siddiqova Farangizxon Ravshanjon Qizi');
  });

  test('bir hafta kuni ikki sanada bo‘lsa — maqsadli haftadagisi olinadi', () => {
    const r = validateSchedule({ is_schedule: true, lessons: [
      { date: '2026-12-17', start: '09:55', end: '11:15', subject: 'Bu hafta' },
      { date: '2026-12-24', start: '09:55', end: '11:15', subject: 'Keyingi hafta' },
    ] }, week)!;
    expect(r.lessons.map((l) => l.subject)).toEqual(['Bu hafta']);
    expect(r.warnings.some((w) => w.includes('boshqa haftadagi'))).toBe(true);
  });

  test('store: faqat rasmdagi kunlar almashtiriladi, qolganlari qoladi', () => {
    useScheduleStore.setState({ lessons: [
      { id: 'mon', day: 1, start: '08:30', end: '09:50', subject: 'Eski dushanba', room: '', teacher: '', type: 'Ma’ruza' },
      { id: 'tue', day: 2, start: '08:30', end: '09:50', subject: 'Seshanba (rasmda yo‘q)', room: '', teacher: '', type: 'Ma’ruza' },
      { id: 'thu', day: 4, start: '08:30', end: '09:50', subject: 'Eski payshanba', room: '', teacher: '', type: 'Ma’ruza' },
    ] });
    const r = validateSchedule(ai, week)!;
    useScheduleStore.getState().replaceWeek(r.lessons, r.days);
    const subjects = useScheduleStore.getState().lessons.map((l) => l.subject);
    expect(subjects).toContain('Seshanba (rasmda yo‘q)');
    expect(subjects).not.toContain('Eski dushanba');
    expect(subjects).not.toContain('Eski payshanba');
    expect(subjects).toHaveLength(7);
    expect(useScheduleStore.getState().undoReplace()).toBe(true);
    expect(useScheduleStore.getState().lessons).toHaveLength(3);
  });
});

describe('targetWeek', () => {
  test('yakshanba — kelasi hafta', () => {
    const w = targetWeek(new Date(2026, 11, 20, 18, 0)); // 20-dekabr 2026, yakshanba
    expect(w).toMatchObject({ monday: '2026-12-21', saturday: '2026-12-26', isNext: true });
  });
  test('chorshanba — joriy hafta', () => {
    const w = targetWeek(new Date(2026, 11, 16, 12, 0));
    expect(w).toMatchObject({ monday: '2026-12-14', saturday: '2026-12-19', isNext: false });
  });
  test('shanba — kelasi hafta', () => {
    expect(targetWeek(new Date(2026, 11, 19, 12, 0)).monday).toBe('2026-12-21');
  });
});

describe('diffWeeks', () => {
  test('qo‘shilgan, olib tashlangan va o‘zgarmagan darslar', () => {
    const d = diffWeeks(
      [{ day: 1, start: '08:30', subject: 'A' }, { day: 2, start: '10:00', subject: 'B' }],
      [{ day: 1, start: '08:30', subject: 'a ' }, { day: 3, start: '10:00', subject: 'C' }],
    );
    expect(d).toEqual({ added: 1, removed: 1, same: 1 });
  });
});

describe('store: replaceWeek / undoReplace', () => {
  beforeEach(() => {
    useScheduleStore.setState({ lessons: [{ id: 'old', day: 1, start: '08:30', end: '09:50', subject: 'Eski', room: '', teacher: '', type: 'Ma’ruza' }] });
    useScheduleStore.getState().setPhoto({ previous: null, lastImportAt: null });
  });

  test('almashtiradi va eski jadvalni qaytaradi', () => {
    useScheduleStore.getState().replaceWeek([{ day: 2, start: '10:00', end: '11:20', subject: 'Yangi', room: '', teacher: '', type: 'Seminar' }]);
    let s = useScheduleStore.getState();
    expect(s.lessons.map((l) => l.subject)).toEqual(['Yangi']);
    expect(s.lessons[0].id).not.toBe('old');
    expect(s.photo.previous?.[0].subject).toBe('Eski');
    expect(s.photo.lastImportAt).not.toBeNull();

    expect(useScheduleStore.getState().undoReplace()).toBe(true);
    s = useScheduleStore.getState();
    expect(s.lessons.map((l) => l.subject)).toEqual(['Eski']);
    expect(s.photo.previous).toBeNull();
    expect(useScheduleStore.getState().undoReplace()).toBe(false);
  });
});

describe('yakshanba eslatmasi', () => {
  test('yoqilganda haftalik yakshanba 18:00 eslatmasi rejalashtiriladi', () => {
    const now = new Date(2026, 11, 16, 12, 0);
    const prefs = { ...DEFAULT_REMINDERS, enabled: true };
    const on = buildNotificationPlan({ lessons: [], tasks: [], events: [], sundaySchedule: true }, prefs, now);
    const n = on.find((x) => x.id.endsWith('jadval-rasm'));
    expect(n?.trigger).toEqual({ kind: 'weekly', weekday: 0, hour: 18, minute: 0 });
    expect(n?.url).toBe('/dars-jadvali/rasmdan');
    const off = buildNotificationPlan({ lessons: [], tasks: [], events: [], sundaySchedule: false }, prefs, now);
    expect(off.some((x) => x.id.endsWith('jadval-rasm'))).toBe(false);
  });
});
