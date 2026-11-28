// TAKRORLANUVCHI TO'LOVLAR SINXRONI — ko'rinmas komponent (ildiz layoutda).
// Ilova ochilganda va qayta faollashganda: bugungacha kelgan takroriy daromad/xarajatlar yoziladi.
// Takrordan himoya: (qoida, sana) juftligi bo'yicha — bir to'lov ikki marta yozilmaydi.

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { todayISO } from '@/lib/dates';
import { dueRecurring } from './analytics';
import { useFinanceStore } from './store';

export function runRecurringSync(today = todayISO()): number {
  const s = useFinanceStore.getState();
  const due = dueRecurring(s.recurring, s.transactions, today);
  if (due.length) s.addTransactions(due);
  return due.length;
}

export function FinanceSync() {
  useEffect(() => {
    const run = () => {
      if (useFinanceStore.persist.hasHydrated()) runRecurringSync();
    };
    run();
    const unsubHydrate = useFinanceStore.persist.onFinishHydration(run);
    const unsubRules = useFinanceStore.subscribe((s, prev) => {
      if (s.recurring !== prev.recurring) run();
    });
    const sub = AppState.addEventListener('change', (state) => state === 'active' && run());
    return () => {
      unsubHydrate();
      unsubRules();
      sub.remove();
    };
  }, []);
  return null;
}
