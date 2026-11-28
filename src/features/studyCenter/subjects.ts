// FANLAR RO'YXATI — dars jadvali, vazifalar, konspektlar, hujjatlar va baholardan yig'iladi.

import { useMemo } from 'react';
import { useDocumentsStore } from '@/features/documents/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';
import { normalize } from '@/lib/search';
import { useAcademicStore, useStudyDocsStore } from './stores';

export function collectSubjects(lists: string[][]): string[] {
  const seen = new Map<string, string>();
  for (const s of lists.flat()) {
    const t = s.trim();
    if (t && !seen.has(normalize(t))) seen.set(normalize(t), t);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export function useSubjects(): string[] {
  const lessons = useScheduleStore((s) => s.lessons);
  const tasks = useStudyStore((s) => s.tasks);
  const notes = useDocumentsStore((s) => s.notes);
  const docs = useStudyDocsStore((s) => s.docs);
  const grades = useAcademicStore((s) => s.grades);
  return useMemo(
    () => collectSubjects([lessons.map((l) => l.subject), tasks.map((t) => t.subject), notes.map((n) => n.subject), docs.map((d) => d.subject), grades.map((g) => g.subject)]),
    [lessons, tasks, notes, docs, grades],
  );
}

// Faqat dars jadvalidagi fanlar (davomat va GPA uchun asosiy ro'yxat)
export function useScheduleSubjects(): string[] {
  const lessons = useScheduleStore((s) => s.lessons);
  return useMemo(() => collectSubjects([lessons.map((l) => l.subject)]), [lessons]);
}
