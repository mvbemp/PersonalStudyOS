// MAHALLIY BILDIRISHNOMALAR (expo-notifications) — internetsiz ishlaydi.
//
// Ishlash tamoyili — "kerakli holat bilan solishtirish" (reconcile):
//  1. buildNotificationPlan() darslar/vazifalar/imtihonlar/rejalar va sozlamalardan
//     "qaysi eslatma, qachon bo'lishi kerak" ro'yxatini tuzadi (toza funksiya — testlanadi).
//  2. syncNotifications() telefondagi rejalashtirilgan eslatmalar bilan solishtiradi:
//     keraksizini bekor qiladi, o'zgarganini qayta qo'yadi, yangisini qo'shadi.
// Shuning uchun dars tahrirlansa yoki o'chirilsa — eslatma ham avtomatik yangilanadi/o'chadi.
//
// Barcha eslatmalar identifikatori "pso:plan:" bilan boshlanadi — boshqa eslatmalarga
// (masalan, Pomodoro "pso:pomodoro") tegilmaydi.

import { kv } from '@/lib/storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Platform } from 'react-native';
import type { Lesson } from '@/features/schedule/types';
import { toMinutes } from '@/features/schedule/utils';
import type { ReminderSettings } from '@/features/settings/store';
import type { Task } from '@/features/study/types';
import { addDaysISO, fromISODate, toISODate } from '@/lib/dates';
import type { PlanEvent } from './types';

export const PLAN_PREFIX = 'pso:plan:';
const SIGNATURES_KEY = 'pso.bildirishnoma-imzolari';
const CHANNEL_ID = 'eslatmalar';

// iOS bir vaqtda faqat 64 ta rejalashtirilgan eslatmani saqlaydi (Apple cheklovi) — zaxira bilan 60
export const MAX_SCHEDULED = 60;
// Bir martalik eslatmalar shuncha kun oldindan rejalashtiriladi (qolganlari keyingi sinxronda)
const HORIZON_DAYS = 14;

export const notificationsSupported = Platform.OS !== 'web';

// ---------- 1. Reja (toza funksiya) ----------

export type PlannedTrigger =
  | { kind: 'date'; at: number } // aniq vaqt (millisekund)
  | { kind: 'daily'; hour: number; minute: number }
  | { kind: 'weekly'; weekday: number; hour: number; minute: number } // weekday: 0=Yakshanba … 6=Shanba (bizning format)
  | { kind: 'monthly'; day: number; hour: number; minute: number };

export type PlannedNotification = { id: string; title: string; body: string; trigger: PlannedTrigger; nextAt: number; url?: string };

// briefing — kunlik hisobot eslatmasi vaqtlari ("07:30" yoki null)
// life — Life OS: suv eslatmalari va muhim sanalar (date — keyingi kelish sanasi)
type Data = {
  lessons: Lesson[];
  tasks: Task[];
  events: PlanEvent[];
  briefing?: { morning: string | null; evening: string | null };
  life?: { water: string[]; dates: { id: string; title: string; date: string; remindDays: number }[] };
  sundaySchedule?: boolean; // har yakshanba "yangi hafta jadvali rasmini yuboring"
};

export const SUNDAY_SCHEDULE_TIME = 18 * 60; // 18:00

const hm = (minutes: number) => ({ hour: Math.floor(minutes / 60), minute: minutes % 60 });
const at = (iso: string, minutes: number) => fromISODate(iso).getTime() + minutes * 60_000;
const beforeText = (m: number) => (m >= 60 ? `${m / 60} soatdan` : `${m} daqiqadan`);

// Haftalik takrorning keyingi ishga tushish vaqti (tartiblash uchun)
function nextWeekly(weekday: number, minutes: number, now: Date): number {
  for (let i = 0; i <= 7; i++) {
    const iso = addDaysISO(i, now);
    if (fromISODate(iso).getDay() === weekday && at(iso, minutes) > now.getTime()) return at(iso, minutes);
  }
  return Number.MAX_SAFE_INTEGER;
}

export function buildNotificationPlan(data: Data, prefs: ReminderSettings, now: Date = new Date()): PlannedNotification[] {
  if (!prefs.enabled) return [];
  const out: PlannedNotification[] = [];
  const nowMs = now.getTime();
  const today = toISODate(now);
  const horizon = addDaysISO(HORIZON_DAYS, now);
  const reminderTime = toMinutes(prefs.time);

  // Darslar — har hafta takrorlanadi
  if (prefs.lessonMinutes > 0) {
    for (const l of data.lessons) {
      let minutes = toMinutes(l.start) - prefs.lessonMinutes;
      let weekday = l.day;
      if (minutes < 0) {
        // yarim tundan oldingi kunga o'tadi
        minutes += 24 * 60;
        weekday = (weekday + 6) % 7;
      }
      out.push({
        id: `${PLAN_PREFIX}dars:${l.id}`,
        title: `${l.subject} — ${beforeText(prefs.lessonMinutes)} keyin`,
        body: [`${l.start}–${l.end}`, l.type, l.room].filter(Boolean).join(' · '),
        trigger: { kind: 'weekly', weekday, ...hm(minutes) },
        nextAt: nextWeekly(weekday, minutes, now),
      });
    }
  }

  // Vazifalar va imtihonlar — bir martalik, faqat yaqin kunlar uchun
  for (const t of data.tasks) {
    if (t.done || !t.dueDate || t.dueDate < today || t.dueDate > horizon) continue;
    const isExam = t.kind === 'imtihon';
    if (isExam ? !prefs.exams : !prefs.tasks) continue;
    const points = isExam
      ? [
          { days: 3, suffix: '3kun', text: `3 kundan keyin imtihon` },
          { days: 1, suffix: '1kun', text: `Ertaga imtihon` },
        ]
      : [
          { days: 1, suffix: '1kun', text: `Ertaga muddati tugaydi` },
          { days: 0, suffix: 'kun', text: `Bugun muddati tugaydi` },
        ];
    for (const p of points) {
      const day = addDaysISO(-p.days, fromISODate(t.dueDate));
      const when = at(day, reminderTime);
      if (when <= nowMs) continue;
      out.push({
        id: `${PLAN_PREFIX}${isExam ? 'imtihon' : 'vazifa'}:${t.id}:${p.suffix}`,
        title: `${p.text}: ${t.title}`,
        body: t.subject ? `Fan: ${t.subject}` : isExam ? 'Tayyorgarlikni tekshirib oling' : 'Vazifani bajarishni unutmang',
        trigger: { kind: 'date', at: when },
        nextAt: when,
      });
    }
  }

  // Shaxsiy rejalar — takrorlanishiga qarab
  for (const e of data.events) {
    if (e.reminder === null) continue;
    let minutes = toMinutes(e.start) - e.reminder;
    let dayShift = 0;
    if (minutes < 0) {
      minutes += 24 * 60;
      dayShift = -1;
    }
    const base = {
      id: `${PLAN_PREFIX}reja:${e.id}`,
      title: `${e.title} — ${beforeText(e.reminder)} keyin`,
      body: [`${e.start}–${e.end}`, e.note].filter(Boolean).join(' · '),
    };
    const startDay = addDaysISO(dayShift, fromISODate(e.date));
    if (e.repeat === 'none') {
      const when = at(startDay, minutes);
      if (when > nowMs) out.push({ ...base, trigger: { kind: 'date', at: when }, nextAt: when });
    } else if (e.repeat === 'daily') {
      out.push({ ...base, trigger: { kind: 'daily', ...hm(minutes) }, nextAt: Math.max(at(startDay, minutes), nowMs) });
    } else if (e.repeat === 'weekly') {
      const weekday = fromISODate(startDay).getDay();
      out.push({ ...base, trigger: { kind: 'weekly', weekday, ...hm(minutes) }, nextAt: Math.max(at(startDay, minutes), nextWeekly(weekday, minutes, now)) });
    } else {
      out.push({ ...base, trigger: { kind: 'monthly', day: fromISODate(startDay).getDate(), ...hm(minutes) }, nextAt: Math.max(at(startDay, minutes), nowMs) });
    }
  }

  // Kunlik hisobot (ertalab/kechqurun) — har kuni
  const daily = (time: string) => {
    const m = toMinutes(time);
    const todayAt = at(today, m);
    return { trigger: { kind: 'daily' as const, ...hm(m) }, nextAt: todayAt > nowMs ? todayAt : at(addDaysISO(1, now), m) };
  };
  if (data.briefing?.morning) {
    out.push({ id: `${PLAN_PREFIX}hisobot:ertalab`, title: 'Ertalabki hisobot tayyor ☀️', body: 'Bugungi darslar, vazifalar va bo‘sh vaqtlaringiz', url: '/kunlik-hisobot?tur=ertalab', ...daily(data.briefing.morning) });
  }
  if (data.briefing?.evening) {
    out.push({ id: `${PLAN_PREFIX}hisobot:kechqurun`, title: 'Kun yakuni 🌙', body: 'Bugun nima bajarildi va ertangi reja', url: '/kunlik-hisobot?tur=kechqurun', ...daily(data.briefing.evening) });
  }

  // Life OS: suv ichish (har kuni) va muhim sanalar (oldindan va o'sha kuni)
  for (const t of data.life?.water ?? []) {
    out.push({ id: `${PLAN_PREFIX}suv:${t}`, title: 'Suv ichish vaqti 💧', body: 'Bir stakan suv iching', url: '/hayot/salomatlik?tab=suv', ...daily(t) });
  }
  for (const d of data.life?.dates ?? []) {
    const points = d.remindDays > 0 ? [d.remindDays, 0] : [0];
    for (const before of points) {
      const day = addDaysISO(-before, fromISODate(d.date));
      const when = at(day, reminderTime);
      if (when <= nowMs || day > addDaysISO(60, now)) continue;
      out.push({
        id: `${PLAN_PREFIX}sana:${d.id}:${before}`,
        title: before === 0 ? `Bugun: ${d.title} 🎉` : `${before} kundan keyin: ${d.title}`,
        body: 'Muhim sana',
        url: '/hayot/sanalar',
        trigger: { kind: 'date', at: when },
        nextAt: when,
      });
    }
  }

  // Yakshanba: kelasi hafta jadvali rasmini yuborish eslatmasi
  if (data.sundaySchedule) {
    out.push({
      id: `${PLAN_PREFIX}jadval-rasm`,
      title: 'Yangi hafta jadvali 📷',
      body: 'Jadval rasmini yuboring — darslaringiz o‘zi yangilanadi',
      url: '/dars-jadvali/rasmdan',
      trigger: { kind: 'weekly', weekday: 0, ...hm(SUNDAY_SCHEDULE_TIME) },
      nextAt: nextWeekly(0, SUNDAY_SCHEDULE_TIME, now),
    });
  }

  // Eng yaqinlari birinchi — limitdan oshganlari keyingi sinxronda qo'shiladi
  return out.sort((a, b) => a.nextAt - b.nextAt).slice(0, MAX_SCHEDULED);
}

// ---------- 2. Expo trigger'ga aylantirish ----------

export function toExpoTrigger(t: PlannedTrigger): Notifications.NotificationTriggerInput {
  const T = Notifications.SchedulableTriggerInputTypes;
  const channelId = Platform.OS === 'android' ? CHANNEL_ID : undefined;
  switch (t.kind) {
    case 'date':
      return { type: T.DATE, date: new Date(t.at), channelId };
    case 'daily':
      return { type: T.DAILY, hour: t.hour, minute: t.minute, channelId };
    case 'weekly':
      // Expo'da hafta kuni 1 = Yakshanba … 7 = Shanba; bizda 0 = Yakshanba
      return { type: T.WEEKLY, weekday: t.weekday + 1, hour: t.hour, minute: t.minute, channelId };
    case 'monthly':
      return { type: T.MONTHLY, day: t.day, hour: t.hour, minute: t.minute, channelId };
  }
}

const signatureOf = (n: PlannedNotification) => JSON.stringify([n.title, n.body, n.trigger]);

// ---------- 3. Ruxsat va sozlash ----------

let configured = false;
export async function configureNotifications(): Promise<void> {
  if (!notificationsSupported || configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Dars va vazifa eslatmalari',
      importance: AndroidImportance.HIGH,
    });
  }
}

export async function hasPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  const s = await Notifications.getPermissionsAsync();
  return s.granted || s.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

export async function requestPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  await configureNotifications();
  if (await hasPermission()) return true;
  const s = await Notifications.requestPermissionsAsync();
  return s.granted;
}

// ---------- 4. Sinxronlash ----------

export type SyncResult = { scheduled: number; cancelled: number; kept: number };

export async function syncNotifications(plan: PlannedNotification[]): Promise<SyncResult> {
  if (!notificationsSupported) return { scheduled: 0, cancelled: 0, kept: 0 };
  await configureNotifications();

  const existing = (await Notifications.getAllScheduledNotificationsAsync())
    .map((n) => n.identifier)
    .filter((id) => id.startsWith(PLAN_PREFIX));
  let signatures: Record<string, string> = {};
  try {
    signatures = JSON.parse((await kv.getItem(SIGNATURES_KEY)) ?? '{}');
  } catch {
    signatures = {};
  }

  const wanted = new Map(plan.map((n) => [n.id, n]));
  const result: SyncResult = { scheduled: 0, cancelled: 0, kept: 0 };
  const nextSignatures: Record<string, string> = {};

  // Endi kerak bo'lmagan yoki o'zgargan eslatmalarni bekor qilamiz
  for (const id of existing) {
    const want = wanted.get(id);
    if (!want || signatures[id] !== signatureOf(want)) {
      await Notifications.cancelScheduledNotificationAsync(id);
      result.cancelled++;
    }
  }

  // Yangi va o'zgarganlarini qo'yamiz, o'zgarmaganlarini qoldiramiz
  for (const n of plan) {
    const sig = signatureOf(n);
    nextSignatures[n.id] = sig;
    if (existing.includes(n.id) && signatures[n.id] === sig) {
      result.kept++;
      continue;
    }
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: n.id,
        content: { title: n.title, body: n.body, sound: true, ...(n.url ? { data: { url: n.url } } : {}) },
        trigger: toExpoTrigger(n.trigger),
      });
      result.scheduled++;
    } catch {
      delete nextSignatures[n.id]; // keyingi sinxronda qayta urinadi
    }
  }

  await kv.setItem(SIGNATURES_KEY, JSON.stringify(nextSignatures));
  return result;
}

// Barcha reja eslatmalarini o'chirish (eslatmalar o'chirilganda)
export async function cancelPlanNotifications(): Promise<void> {
  if (!notificationsSupported) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) if (n.identifier.startsWith(PLAN_PREFIX)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  await kv.removeItem(SIGNATURES_KEY);
}

export async function countPlanNotifications(): Promise<number> {
  if (!notificationsSupported) return 0;
  return (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(PLAN_PREFIX)).length;
}

// Sinov uchun: 10 soniyadan keyin bitta eslatma
export async function sendTestNotification(): Promise<void> {
  await configureNotifications();
  await Notifications.scheduleNotificationAsync({
    identifier: 'pso:sinov',
    content: { title: 'Personal Study OS', body: 'Eslatmalar ishlayapti ✅' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 10, channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined },
  });
}
