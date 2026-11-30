// Hisobot uchun barcha bo'limlardan ma'lumot (har store'dan faqat kerakli qism — ortiqcha render yo'q).

import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useFinanceStore } from '@/features/finance/store';
import { useFocusStore } from '@/features/focus/store';
import { usePlannerStore } from '@/features/planner/store';
import { useProductivityStore } from '@/features/productivity/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import type { BriefingData } from './build';

export function useBriefingData(): BriefingData {
  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);
  const events = usePlannerStore((s) => s.events);
  const sessions = useFocusStore((s) => s.sessions);
  const { transactions, budget } = useFinanceStore(useShallow((s) => ({ transactions: s.transactions, budget: s.budget })));
  const { goals, habits, habitLog } = useProductivityStore(useShallow((s) => ({ goals: s.goals, habits: s.habits, habitLog: s.habitLog })));
  return useMemo(
    () => ({ lessons, tasks, events, sessions, transactions, budget, goals, habits, habitLog }),
    [lessons, tasks, events, sessions, transactions, budget, goals, habits, habitLog],
  );
}
