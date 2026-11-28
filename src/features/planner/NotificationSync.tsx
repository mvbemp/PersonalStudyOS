// BILDIRISHNOMALAR SINXRONI — ilova bo'ylab bitta, ko'rinmas komponent.
// Darslar, vazifalar, rejalar yoki eslatma sozlamalari o'zgarsa — 1.5 soniyadan keyin
// telefondagi eslatmalar yangilanadi. Ilova qayta ochilganda ham yangilanadi
// (14 kundan keyingi bir martalik eslatmalar shu tarzda asta-sekin qo'shilib boradi).

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useScheduleStore } from '@/features/schedule/store';
import { useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { buildNotificationPlan, cancelPlanNotifications, hasPermission, notificationsSupported, syncNotifications } from './notifications';
import { usePlannerStore } from './store';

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
    },
    prefs,
  );
  await syncNotifications(plan);
}

export function NotificationSync() {
  useEffect(() => {
    if (!notificationsSupported) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void runNotificationSync().catch(() => undefined), 1500);
    };
    schedule();
    const unsubs = [
      useScheduleStore.subscribe((s, p) => s.lessons !== p.lessons && schedule()),
      useStudyStore.subscribe((s, p) => s.tasks !== p.tasks && schedule()),
      usePlannerStore.subscribe((s, p) => s.events !== p.events && schedule()),
      useSettingsStore.subscribe((s, p) => s.reminders !== p.reminders && schedule()),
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
