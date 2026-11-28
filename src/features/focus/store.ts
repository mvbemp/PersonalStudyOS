// POMODORO VA O'QISH VAQTI
//
// Taymer "qolgan soniyalar"ni emas, TUGASH VAQTINI saqlaydi. Shuning uchun ilova yopilsa,
// fonga o'tsa yoki telefon uxlasa ham to'g'ri hisoblaydi. Tugaganda bildirishnoma keladi.
// Har bir yakunlangan fokus seansi statistikaga yoziladi.

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';

export type FocusSession = {
  id: string;
  startedAt: number;
  minutes: number; // haqiqatda o'qilgan daqiqalar
  subject: string; // fan (ixtiyoriy)
};

export type Phase = 'fokus' | 'tanaffus';

export type TimerState =
  | { status: 'idle' }
  | { status: 'running'; phase: Phase; endsAt: number; durationMs: number; startedAt: number }
  | { status: 'paused'; phase: Phase; remainingMs: number; durationMs: number; startedAt: number };

type FocusState = {
  sessions: FocusSession[];
  focusMinutes: number;
  breakMinutes: number;
  subject: string;
  timer: TimerState;
  setDurations: (focus: number, brk: number) => void;
  setSubject: (subject: string) => void;
  start: (phase?: Phase) => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  complete: () => void; // vaqt tugaganda (yoki "O'tkazib yuborish")
  addManual: (minutes: number, subject: string) => void;
  clearSessions: () => void;
};

const POMODORO_ID = 'pso:pomodoro';
const canNotify = Platform.OS !== 'web';

async function scheduleEnd(endsAt: number, phase: Phase) {
  if (!canNotify) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(POMODORO_ID);
    await Notifications.scheduleNotificationAsync({
      identifier: POMODORO_ID,
      content: {
        title: phase === 'fokus' ? 'Fokus vaqti tugadi 🎉' : 'Tanaffus tugadi',
        body: phase === 'fokus' ? 'Qisqa tanaffus qiling.' : 'Keyingi fokusni boshlash vaqti.',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(endsAt) },
    });
  } catch {
    // ruxsat bo'lmasa — taymer baribir ishlaydi, faqat bildirishnomasiz
  }
}

function cancelEnd() {
  if (canNotify) Notifications.cancelScheduledNotificationAsync(POMODORO_ID).catch(() => undefined);
}

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      sessions: [],
      focusMinutes: 25,
      breakMinutes: 5,
      subject: '',
      timer: { status: 'idle' },

      setDurations: (focusMinutes, breakMinutes) => set({ focusMinutes, breakMinutes }),
      setSubject: (subject) => set({ subject }),

      start: (phase = 'fokus') => {
        const durationMs = (phase === 'fokus' ? get().focusMinutes : get().breakMinutes) * 60_000;
        const endsAt = Date.now() + durationMs;
        set({ timer: { status: 'running', phase, endsAt, durationMs, startedAt: Date.now() } });
        void scheduleEnd(endsAt, phase);
      },
      pause: () => {
        const t = get().timer;
        if (t.status !== 'running') return;
        cancelEnd();
        set({ timer: { status: 'paused', phase: t.phase, remainingMs: Math.max(0, t.endsAt - Date.now()), durationMs: t.durationMs, startedAt: t.startedAt } });
      },
      resume: () => {
        const t = get().timer;
        if (t.status !== 'paused') return;
        const endsAt = Date.now() + t.remainingMs;
        set({ timer: { status: 'running', phase: t.phase, endsAt, durationMs: t.durationMs, startedAt: t.startedAt } });
        void scheduleEnd(endsAt, t.phase);
      },
      reset: () => {
        const t = get().timer;
        // To'xtatilgan fokusning bajarilgan qismi ham hisobga olinadi (kamida 1 daqiqa bo'lsa)
        if (t.status !== 'idle' && t.phase === 'fokus') {
          const spent = t.status === 'running' ? t.durationMs - Math.max(0, t.endsAt - Date.now()) : t.durationMs - t.remainingMs;
          const minutes = Math.floor(spent / 60_000);
          if (minutes >= 1) set((s) => ({ sessions: [...s.sessions, { id: createId(), startedAt: t.startedAt, minutes, subject: s.subject }] }));
        }
        cancelEnd();
        set({ timer: { status: 'idle' } });
      },
      complete: () => {
        const t = get().timer;
        if (t.status === 'idle') return;
        cancelEnd();
        if (t.phase === 'fokus') {
          const spentMs = t.status === 'running' ? t.durationMs - Math.max(0, t.endsAt - Date.now()) : t.durationMs - t.remainingMs;
          const minutes = Math.round(spentMs / 60_000);
          if (minutes >= 1) set((s) => ({ sessions: [...s.sessions, { id: createId(), startedAt: t.startedAt, minutes, subject: s.subject }] }));
          get().start('tanaffus'); // fokusdan keyin — avtomatik tanaffus
        } else {
          set({ timer: { status: 'idle' } });
        }
      },
      addManual: (minutes, subject) =>
        set((s) => ({ sessions: [...s.sessions, { id: createId(), startedAt: Date.now() - minutes * 60_000, minutes, subject }] })),
      clearSessions: () => set({ sessions: [] }),
    }),
    persistOptions<FocusState>({ name: STORAGE_KEYS.focus, version: 1 }),
  ),
);
