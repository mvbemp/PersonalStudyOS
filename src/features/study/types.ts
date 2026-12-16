// MENING O'QISHIM — vazifa (topshiriq) turi.

export const PRIORITIES = [
  { value: 'past', label: 'Past' },
  { value: 'orta', label: 'O‘rta' },
  { value: 'yuqori', label: 'Yuqori' },
] as const;

export type Priority = (typeof PRIORITIES)[number]['value'];

export const TASK_KINDS = [
  { value: 'vazifa', label: 'Vazifa' },
  { value: 'imtihon', label: 'Imtihon' },
] as const;

export type TaskKind = (typeof TASK_KINDS)[number]['value'];

export type Task = {
  id: string;
  title: string; // masalan, "Referat yozish"
  kind: TaskKind; // vazifa yoki imtihon (v2 da qo'shilgan)
  subject: string; // fan nomi (ixtiyoriy)
  dueDate: string | null; // "2026-11-30" yoki null — muddatsiz
  priority: Priority;
  note: string; // qo'shimcha izoh (ixtiyoriy)
  done: boolean;
  createdAt: number; // yaratilgan vaqt (millisekund)
  completedAt: number | null;
  // Tashqi manbadan kelgan yozuv (masalan, "hero:imtihon:123", "hero:vazifa:456") — qayta sinxronda
  // takrorlanmaydi va yangilanadi. Qo'lda qo'shilgan vazifalarda yo'q.
  externalId?: string;
};

// Tashqi manbadan kelgan vazifa/imtihon (sinxron uchun)
export type ExternalTaskInput = TaskInput & { externalId: string; done?: boolean };

export type TaskInput = Pick<Task, 'title' | 'subject' | 'dueDate' | 'priority' | 'note'> & { kind?: TaskKind };
