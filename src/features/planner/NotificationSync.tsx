// BILDIRISHNOMALAR SINXRONI — ilova bo'ylab bitta, ko'rinmas komponent.
// Darslar, vazifalar, rejalar yoki eslatma sozlamalari o'zgarsa — 1.5 soniyadan keyin
// telefondagi eslatmalar yangilanadi. Ilova qayta ochilganda ham yangilanadi
// (14 kundan keyingi bir martalik eslatmalar shu tarzda asta-sekin qo'shilib boradi).

import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { nextOccurrence } from '@/features/lifeos/life';
import { useHealthStore, useLifeStore } from '@/features/lifeos/store';
import { useProductivityStore } from '@/features/productivity/store';
import { todayISO } from '@/lib/dates';
import { useScheduleStore } from '@/features/schedule/store';
import { useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { buildNotificationPlan, cancelPlanNotifications, hasPermission, notificationsSupported, syncNotifications } from './notifications';
import { usePlannerStore } from './store';

// Life OS eslatmalari — faqat modul yoqilgan bo'lsa
function lifeReminders() {
  const life = useLifeStore.getState();
  const today = todayISO();
  return {
    water: life.modules.suv ? useHealthStore.getState().water.reminders : [],
    dates: life.modules.sanalar
      ? life.dates
          .filter((d) => d.remindDays !== null)
          .map((d) => ({ id: d.id, title: d.title, date: nextOccurrence(d, today) ?? '', remindDays: d.remindDays! }))
          .filter((d) => d.date)
      : [],
  };
}

export async function runNotificationSync(): Promise<void> {
  if (!notificationsSupported) return;
  const prefs = useSettingsStore.getState().reminders;
  if (!prefs.enabled || !(await hasPermission())) {
    await cancelPlanNotifications();
    return;
  }
  const plan = buildNotificationPlan(
    {
      lessons: useScheduleStore.getState().lessons,
      tasks: useStudyStore.getState().tasks,
      events: usePlannerStore.getState().events,
      briefing: useProductivityStore.getState().briefing,
      life: lifeReminders(),
      sundaySchedule: useScheduleStore.getState().photo.sundayReminder,
    },
    prefs,
  );
  await syncNotifications(plan);
}

// Eslatma bosilganda — unga biriktirilgan ekran ochiladi (masalan, kunlik hisobot)
function useNotificationLinks() {
  useEffect(() => {
    if (!notificationsSupported) return;
    const open = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) {
        router.push(url as Href);
        Notifications.clearLastNotificationResponse();
      }
    };
    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) open(last.notification);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification));
    return () => sub.remove();
  }, []);
}

export function NotificationSync() {
  useNotificationLinks();
  useEffect(() => {
    if (!notificationsSupported) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void runNotificationSync().catch(() => undefined), 1500);
    };
    schedule();
    const unsubs = [
      useScheduleStore.subscribe((s, p) => (s.lessons !== p.lessons || s.photo.sundayReminder !== p.photo.sundayReminder) && schedule()),
      useStudyStore.subscribe((s, p) => s.tasks !== p.tasks && schedule()),
      usePlannerStore.subscribe((s, p) => s.events !== p.events && schedule()),
      useSettingsStore.subscribe((s, p) => s.reminders !== p.reminders && schedule()),
      useProductivityStore.subscribe((s, p) => s.briefing !== p.briefing && schedule()),
      useLifeStore.subscribe((s, p) => (s.dates !== p.dates || s.modules !== p.modules) && schedule()),
      useHealthStore.subscribe((s, p) => s.water !== p.water && schedule()),
    ];
    const app = AppState.addEventListener('change', (state) => state === 'active' && schedule());
    return () => {
      clearTimeout(timer);
      unsubs.forEach((u) => u());
      app.remove();
    };
  }, []);
  return null;
}
