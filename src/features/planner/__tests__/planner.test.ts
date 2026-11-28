// SMART PLANNER TESTLARI: takrorlanish, kalendar, bo'sh vaqt, bildirishnomalar, statistika.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import * as Notifications from 'expo-notifications';
import { bySubject, lastDays, minutesOn, streak } from '@/features/focus/stats';
import type { FocusSession } from '@/features/focus/store';
import { buildNotificationPlan, MAX_SCHEDULED, syncNotifications, toExpoTrigger } from '@/features/planner/notifications';
import type { PlanEvent } from '@/features/planner/types';
import { examCountdowns, findFreeSlots, getOccurrences, monthMatrix, occursOn, weekDates } from '@/features/planner/utils';
import type { Lesson } from '@/features/schedule/types';
import { DEFAULT_REMINDERS } from '@/features/settings/store';
import type { Task } from '@/features/study/types';

// Telefondagi bildirishnoma tizimining soxtasi
jest.mock('expo-notifications', () => {
  const scheduled = new Map<string, unknown>();
  return {
    __scheduled: scheduled,
    SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily', WEEKLY: 'weekly', MONTHLY: 'monthly', TIME_INTERVAL: 'timeInterval' },
    AndroidImportance: { HIGH: 6 },
    IosAuthorizationStatus: { PROVISIONAL: 3 },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(async () => ({ granted: true })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
    getAllScheduledNotificationsAsync: jest.fn(async () => [...scheduled.keys()].map((identifier) => ({ identifier }))),
    scheduleNotificationAsync: jest.fn(async (r: { identifier: string }) => {
      scheduled.set(r.identifier, r);
      return r.identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => void scheduled.delete(id)),
  };
});
const scheduled = (Notifications as unknown as { __scheduled: Map<string, { trigger: unknown }> }).__scheduled;

const NOW = new Date(2026, 10, 29, 10, 0); // 29-noyabr 2026, yakshanba, 10:00
const ON = { ...DEFAULT_REMINDERS, enabled: true };

const lesson = (o: Partial<Lesson>): Lesson => ({ id: 'L', day: 1, start: '08:30', end: '09:50', subject: 'Fizika', room: '', teacher: '', type: 'Seminar', ...o });
const task = (o: Partial<Task>): Task => ({ id: 'T', title: 'Referat', kind: 'vazifa', subject: '', dueDate: null, priority: 'orta', note: '', done: false, createdAt: 0, completedAt: null, ...o });
const event = (o: Partial<PlanEvent>): PlanEvent => ({ id: 'E', title: 'Sport', date: '2026-11-29', start: '18:00', end: '19:00', note: '', repeat: 'none', reminder: null, source: 'user', createdAt: 0, updatedAt: 0, ...o });

describe('Takrorlanuvchi rejalar', () => {
  test('bir marta / har kuni / har hafta / har oy', () => {
    expect(occursOn(event({}), '2026-11-29')).toBe(true);
    expect(occursOn(event({}), '2026-11-30')).toBe(false);
    expect(occursOn(event({ repeat: 'daily' }), '2026-12-15')).toBe(true);
    expect(occursOn(event({ repeat: 'daily' }), '2026-11-28')).toBe(false); // boshlanishidan oldin — yo'q
    expect(occursOn(event({ repeat: 'weekly' }), '2026-12-06')).toBe(true); // keyingi yakshanba
    expect(occursOn(event({ repeat: 'weekly' }), '2026-12-07')).toBe(false);
    expect(occursOn(event({ repeat: 'monthly', date: '2026-01-31' }), '2026-03-31')).toBe(true);
    expect(occursOn(event({ repeat: 'monthly', date: '2026-01-31' }), '2026-02-28')).toBe(false); // fevralda 31 yo'q
  });
});

describe('Kalendar', () => {
  const data = {
    lessons: [lesson({ id: 'L1', day: 1, start: '10:00', end: '11:20' }), lesson({ id: 'L2', day: 1, start: '08:30', end: '09:50', subject: 'Kimyo' })],
    tasks: [task({ id: 'T1', dueDate: '2026-11-30' }), task({ id: 'X', kind: 'imtihon', dueDate: '2026-12-02' })],
    events: [event({ id: 'E1', repeat: 'daily', start: '12:00', end: '13:00' })],
  };

  test('bir kunda: kun bo‘yi vazifa tepada, keyin vaqt bo‘yicha', () => {
    const day = getOccurrences('2026-11-30', '2026-11-30', data);
    expect(day.map((o) => `${o.type}:${o.title}`)).toEqual(['vazifa:Referat', 'dars:Kimyo', 'dars:Fizika', 'reja:Sport']);
  });

  test('hafta: dushanbadan yakshanbagacha va imtihon to‘g‘ri kunda', () => {
    expect(weekDates('2026-12-02')).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    const week = getOccurrences('2026-11-30', '2026-12-06', data);
    expect(week.filter((o) => o.type === 'imtihon').map((o) => o.date)).toEqual(['2026-12-02']);
    expect(week.filter((o) => o.type === 'reja')).toHaveLength(7); // har kuni
  });

  test('oy to‘ri: dushanbadan boshlanadi, butun oyni qamraydi', () => {
    const m = monthMatrix(2026, 10); // noyabr 2026
    expect(m[0][0]).toBe('2026-10-26');
    expect(m.flat()).toContain('2026-11-30');
    expect(m.every((w) => w.length === 7)).toBe(true);
  });

  test('bo‘sh vaqtlar: darslar va rejalar orasidagi oraliqlar', () => {
    const day = getOccurrences('2026-11-30', '2026-11-30', data);
    // Band: 08:30–09:50, 10:00–11:20, 12:00–13:00. 09:50–10:00 (10 daq) juda qisqa — tashlanadi.
    expect(findFreeSlots(day, { dayStart: '08:00', dayEnd: '18:00' })).toEqual([
      { start: '08:00', end: '08:30', minutes: 30 },
      { start: '11:20', end: '12:00', minutes: 40 },
      { start: '13:00', end: '18:00', minutes: 300 },
    ]);
  });

  test('bo‘sh vaqt: bugun o‘tgan vaqt hisobga olinmaydi, qisqa oraliqlar tashlanadi', () => {
    const slots = findFreeSlots([], { dayStart: '08:00', dayEnd: '12:00', nowMinutes: 10 * 60 + 15 });
    expect(slots).toEqual([{ start: '10:15', end: '12:00', minutes: 105 }]);
  });

  test('imtihonlargacha kunlar — eng yaqindan', () => {
    const c = examCountdowns([task({ id: 'a', kind: 'imtihon', dueDate: '2026-12-10' }), task({ id: 'b', kind: 'imtihon', dueDate: '2026-12-01' }), task({ id: 'c', kind: 'imtihon', dueDate: '2026-11-01' })], '2026-11-29');
    expect(c.map((x) => [x.task.id, x.days])).toEqual([['b', 2], ['a', 11]]);
  });
});

describe('Bildirishnomalar rejasi', () => {
  test('o‘chiq bo‘lsa — hech narsa rejalashtirilmaydi', () => {
    expect(buildNotificationPlan({ lessons: [lesson({})], tasks: [], events: [] }, DEFAULT_REMINDERS, NOW)).toEqual([]);
  });

  test('dars: 15 daqiqa oldin, haftalik; Expo hafta kuniga to‘g‘ri aylantiriladi (Dushanba → 2)', () => {
    const [n] = buildNotificationPlan({ lessons: [lesson({ day: 1, start: '08:30' })], tasks: [], events: [] }, ON, NOW);
    expect(n.trigger).toEqual({ kind: 'weekly', weekday: 1, hour: 8, minute: 15 });
    expect(toExpoTrigger(n.trigger)).toMatchObject({ type: 'weekly', weekday: 2, hour: 8, minute: 15 });
    expect(n.title).toContain('Fizika');
  });

  test('yarim tun: 00:10 dagi dars uchun 30 daqiqa oldin → oldingi kun 23:40', () => {
    const [n] = buildNotificationPlan({ lessons: [lesson({ day: 1, start: '00:10' })], tasks: [], events: [] }, { ...ON, lessonMinutes: 30 }, NOW);
    expect(n.trigger).toEqual({ kind: 'weekly', weekday: 0, hour: 23, minute: 40 });
  });

  test('vazifa: bir kun oldin va o‘sha kuni; o‘tib ketgan vaqt tashlanadi', () => {
    const plan = buildNotificationPlan({ lessons: [], tasks: [task({ id: 'T1', dueDate: '2026-11-29' }), task({ id: 'T2', dueDate: '2026-12-01' })], events: [] }, { ...ON, time: '09:00' }, NOW);
    // T1 bugun 09:00 — allaqachon o'tdi (hozir 10:00); T2 — 30-noyabr va 1-dekabr 09:00
    expect(plan.map((n) => n.id)).toEqual(['pso:plan:vazifa:T2:1kun', 'pso:plan:vazifa:T2:kun']);
  });

  test('imtihon: 3 kun va 1 kun oldin; bajarilgan va 14 kundan uzoq — yo‘q', () => {
    const plan = buildNotificationPlan({ lessons: [], tasks: [task({ id: 'X', kind: 'imtihon', dueDate: '2026-12-05' }), task({ id: 'D', kind: 'imtihon', dueDate: '2026-12-05', done: true }), task({ id: 'F', kind: 'imtihon', dueDate: '2027-01-30' })], events: [] }, ON, NOW);
    expect(plan.map((n) => n.id)).toEqual(['pso:plan:imtihon:X:3kun', 'pso:plan:imtihon:X:1kun']);
  });

  test('shaxsiy reja: takrorlanishiga mos trigger', () => {
    const plan = buildNotificationPlan({ lessons: [], tasks: [], events: [event({ id: 'a', reminder: 10 }), event({ id: 'b', repeat: 'daily', reminder: 5 }), event({ id: 'c', repeat: 'monthly', reminder: 60 }), event({ id: 'd' })] }, ON, NOW);
    const byId = Object.fromEntries(plan.map((n) => [n.id.split(':').pop(), n.trigger]));
    expect(byId.a).toEqual({ kind: 'date', at: new Date(2026, 10, 29, 17, 50).getTime() });
    expect(byId.b).toEqual({ kind: 'daily', hour: 17, minute: 55 });
    expect(byId.c).toEqual({ kind: 'monthly', day: 29, hour: 17, minute: 0 });
    expect(byId.d).toBeUndefined(); // eslatmasiz
  });

  test('ko‘pi bilan 60 ta (iOS cheklovi), eng yaqinlari qoladi', () => {
    const lessons = Array.from({ length: 80 }, (_, i) => lesson({ id: `L${i}`, day: i % 7, start: '12:00' }));
    expect(buildNotificationPlan({ lessons, tasks: [], events: [] }, ON, NOW)).toHaveLength(MAX_SCHEDULED);
  });
});

describe('Sinxronlash: tahrirlash va o‘chirish', () => {
  beforeEach(async () => {
    scheduled.clear();
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('qo‘shish → o‘zgarmasa qayta qo‘yilmaydi → tahrir → o‘chirish', async () => {
    const data = { lessons: [lesson({ id: 'A' }), lesson({ id: 'B', start: '11:00' })], tasks: [], events: [] };
    let r = await syncNotifications(buildNotificationPlan(data, ON, NOW));
    expect(r).toEqual({ scheduled: 2, cancelled: 0, kept: 0 });
    expect([...scheduled.keys()].sort()).toEqual(['pso:plan:dars:A', 'pso:plan:dars:B']);

    r = await syncNotifications(buildNotificationPlan(data, ON, NOW));
    expect(r).toEqual({ scheduled: 0, cancelled: 0, kept: 2 }); // hech narsa o'zgarmadi

    // Dars vaqti tahrirlandi → faqat shu eslatma qayta qo'yiladi
    const edited = { ...data, lessons: [lesson({ id: 'A', start: '09:00' }), data.lessons[1]] };
    r = await syncNotifications(buildNotificationPlan(edited, ON, NOW));
    expect(r).toEqual({ scheduled: 1, cancelled: 1, kept: 1 });
    expect((scheduled.get('pso:plan:dars:A') as { trigger: { hour: number; minute: number } }).trigger).toMatchObject({ hour: 8, minute: 45 });

    // Dars o'chirildi → eslatmasi ham o'chadi
    r = await syncNotifications(buildNotificationPlan({ ...edited, lessons: [edited.lessons[0]] }, ON, NOW));
    expect(r.cancelled).toBe(1);
    expect([...scheduled.keys()]).toEqual(['pso:plan:dars:A']);
  });

  test('boshqa eslatmalarga (Pomodoro) tegilmaydi', async () => {
    scheduled.set('pso:pomodoro', {} as never);
    await syncNotifications([]);
    expect(scheduled.has('pso:pomodoro')).toBe(true);
  });
});

describe('O‘qish statistikasi', () => {
  const at = (d: number, h = 10) => new Date(2026, 10, d, h).getTime();
  const s = (d: number, minutes: number, subject = ''): FocusSession => ({ id: `${d}${minutes}`, startedAt: at(d), minutes, subject });
  const sessions = [s(29, 25, 'Fizika'), s(29, 50, 'Kimyo'), s(28, 25, 'Fizika'), s(27, 25), s(25, 25)];

  test('bugun, oxirgi 7 kun, fanlar bo‘yicha', () => {
    expect(minutesOn(sessions, '2026-11-29')).toBe(75);
    expect(lastDays(sessions, NOW).map((d) => d.minutes)).toEqual([0, 0, 25, 0, 25, 25, 75]);
    expect(bySubject(sessions, '2026-11-23', '2026-11-29')).toEqual([
      { subject: 'Fizika', minutes: 50 },
      { subject: 'Kimyo', minutes: 50 },
      { subject: 'Fansiz', minutes: 50 },
    ]);
  });

  test('ketma-ket kunlar', () => {
    expect(streak(sessions, NOW)).toBe(3); // 27, 28, 29
    expect(streak(sessions, new Date(2026, 10, 30, 8))).toBe(3); // bugun hali o'qimagan — kechadan sanaladi
    expect(streak([], NOW)).toBe(0);
  });
});
