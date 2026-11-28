// UMUMIY QIDIRUV — barcha bo'limlar bo'ylab bitta so'rov.
// Toza funksiya: ma'lumotlarni oladi, natijalarni qaytaradi (ekransiz — testda tekshiriladi).

import type { Note, StoredFile } from '@/features/documents/types';
import { getCategory, type Transaction } from '@/features/finance/types';
import type { Lesson } from '@/features/schedule/types';
import { getDayName } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import { formatShortDate } from './dates';
import { formatMoney } from './money';

export type SearchKind = 'dars' | 'vazifa' | 'moliya' | 'konspekt' | 'fayl';

export type SearchResult = {
  kind: SearchKind;
  id: string;
  title: string;
  subtitle: string;
};

export type SearchData = {
  lessons: Lesson[];
  tasks: Task[];
  transactions: Transaction[];
  notes: Note[];
  files: StoredFile[];
};

// O'zbek apostroflarining turli shakllari (o‘ o' oʻ o`) bir xil hisoblanadi, katta-kichik harf farqi yo'q
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').trim();
}

const MAX_PER_KIND = 20;

export function searchAll(query: string, data: SearchData): SearchResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const has = (...fields: (string | number | null | undefined)[]) =>
    normalize(fields.filter((f) => f !== null && f !== undefined).join(' ')).includes(q);

  const lessons: SearchResult[] = data.lessons
    .filter((l) => has(l.subject, l.room, l.teacher, l.type, getDayName(l.day)))
    .map((l) => ({
      kind: 'dars',
      id: l.id,
      title: l.subject,
      subtitle: [`${getDayName(l.day)}, ${l.start}–${l.end}`, l.room].filter(Boolean).join(' · '),
    }));

  const tasks: SearchResult[] = data.tasks
    .filter((t) => has(t.title, t.subject, t.note, t.kind === 'imtihon' ? 'imtihon' : 'vazifa'))
    .map((t) => ({
      kind: 'vazifa',
      id: t.id,
      title: t.title,
      subtitle: [t.kind === 'imtihon' ? 'Imtihon' : 'Vazifa', t.subject, t.dueDate ? formatShortDate(t.dueDate) : null, t.done ? 'bajarilgan' : null]
        .filter(Boolean)
        .join(' · '),
    }));

  const money: SearchResult[] = data.transactions
    .filter((t) => has(t.note, getCategory(t.category).label, t.amount, t.type))
    .map((t) => ({
      kind: 'moliya',
      id: t.id,
      title: `${t.type === 'xarajat' ? '−' : '+'}${formatMoney(t.amount)} · ${getCategory(t.category).label}`,
      subtitle: [formatShortDate(t.date), t.note].filter(Boolean).join(' · '),
    }));

  const notes: SearchResult[] = data.notes
    .filter((n) => has(n.title, n.subject, n.body))
    .map((n) => ({ kind: 'konspekt', id: n.id, title: n.title, subtitle: n.subject || n.body.slice(0, 60) }));

  const files: SearchResult[] = data.files
    .filter((f) => has(f.name))
    .map((f) => ({ kind: 'fayl', id: f.id, title: f.name, subtitle: 'Fayl' }));

  return [lessons, tasks, money, notes, files].flatMap((group) => group.slice(0, MAX_PER_KIND));
}
