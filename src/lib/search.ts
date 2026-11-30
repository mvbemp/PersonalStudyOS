// UMUMIY QIDIRUV 2.0 — ilovaning barcha bo'limlari bo'ylab bitta so'rov.
//
// Ikki qadam (ikkalasi ham sof funksiya — ekransiz, Jest bilan testlanadi):
//   1) buildSearchIndex(data)  — har bir yozuvdan "qidiruv hujjati" yasaydi (matn oldindan
//      buklanadi — foldUz). Ma'lumot o'zgargandagina qayta quriladi.
//   2) querySearch(index, so'rov, filtr) — har harf bosilganda tez ishlaydi.
//
// Kelajak: semantik (ma'noga ko'ra) qidiruv shu SearchDoc ro'yxati ustida ishlaydigan
// boshqa "dvigatel" sifatida qo'shiladi — ekranlar o'zgarmaydi.

import type { Href } from 'expo-router';
import type { Conversation } from '@/features/ai/store';
import type { Note, StoredFile } from '@/features/documents/types';
import { getCategory, type Debt, type SavingsGoal, type Transaction } from '@/features/finance/types';
import type { PlanEvent } from '@/features/planner/types';
import type { Lesson } from '@/features/schedule/types';
import { getDayName } from '@/features/schedule/utils';
import type { Task } from '@/features/study/types';
import type { Deck, Quiz, StudyDoc } from '@/features/studyCenter/types';
import { addDaysISO, formatShortDate, fromISODate, todayISO } from './dates';
import { formatMoney } from './money';
import { foldUz, matchesAll } from './textNormalize';

export type SearchKind = 'dars' | 'vazifa' | 'reja' | 'konspekt' | 'hujjat' | 'fayl' | 'test' | 'kartochka' | 'suhbat' | 'moliya' | 'maqsad' | 'qarz';

// Ekrandagi guruhlar tartibi
export const SEARCH_KINDS: SearchKind[] = ['dars', 'vazifa', 'reja', 'konspekt', 'hujjat', 'fayl', 'test', 'kartochka', 'suhbat', 'moliya', 'maqsad', 'qarz'];

export type SearchResult = {
  kind: SearchKind;
  id: string;
  title: string;
  subtitle: string;
  date?: string; // "YYYY-MM-DD" — sana filtri uchun
  href: Href; // natijani bosganda aynan shu yozuv ochiladi
};

export type SearchData = {
  lessons: Lesson[];
  tasks: Task[];
  transactions: Transaction[];
  notes: Note[];
  files: StoredFile[];
  // 2.0 da qo'shilganlar (ixtiyoriy — eski chaqiriqlar ishlayveradi)
  events?: PlanEvent[];
  studyDocs?: StudyDoc[];
  quizzes?: Quiz[];
  decks?: Deck[];
  chats?: Conversation[];
  goals?: SavingsGoal[];
  debts?: Debt[];
};

export type SearchDoc = SearchResult & { titleKey: string; key: string };

export type DateRange = 'all' | 'week' | 'month' | 'year';
export type SearchFilter = { kinds?: SearchKind[]; range?: DateRange; today?: string };

// O'zbek apostroflarining turli shakllari (o‘ o' oʻ o`) bir xil, katta-kichik harf farqi yo'q.
// (Boshqa modullar fan nomlarini solishtirishda ishlatadi — o'zgartirmang.)
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'").replace(/\s+/g, ' ').trim();
}

const MAX_PER_KIND = 20;
const MAX_CHAT_CHARS = 20_000; // juda uzun suhbatlarning faqat oxirgi qismi indekslanadi

const isoOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function doc(r: SearchResult, ...fields: (string | number | null | undefined)[]): SearchDoc {
  return { ...r, titleKey: foldUz(r.title), key: foldUz([r.title, r.subtitle, ...fields].filter((f) => f !== null && f !== undefined && f !== '').join(' ')) };
}

export function buildSearchIndex(data: SearchData): SearchDoc[] {
  const out: SearchDoc[] = [];

  for (const l of data.lessons) {
    out.push(
      doc(
        { kind: 'dars', id: l.id, title: l.subject, subtitle: [`${getDayName(l.day)}, ${l.start}–${l.end}`, l.room].filter(Boolean).join(' · '), href: { pathname: '/dars-jadvali/dars', params: { id: l.id } } },
        l.teacher,
        l.type,
      ),
    );
  }

  for (const t of data.tasks) {
    const label = t.kind === 'imtihon' ? 'Imtihon' : 'Vazifa';
    out.push(
      doc(
        {
          kind: 'vazifa',
          id: t.id,
          title: t.title,
          subtitle: [label, t.subject, t.dueDate ? formatShortDate(t.dueDate) : null, t.done ? 'bajarilgan' : null].filter(Boolean).join(' · '),
          date: t.dueDate ?? undefined,
          href: { pathname: '/mening-oqishim/vazifa', params: { id: t.id } },
        },
        t.note,
      ),
    );
  }

  for (const e of data.events ?? []) {
    out.push(doc({ kind: 'reja', id: e.id, title: e.title, subtitle: `${formatShortDate(e.date)}, ${e.start}–${e.end}`, date: e.date, href: { pathname: '/rejalar/reja', params: { id: e.id } } }, e.note));
  }

  for (const n of data.notes) {
    out.push(
      doc(
        { kind: 'konspekt', id: n.id, title: n.title, subtitle: [n.subject || n.body.slice(0, 60), ...(n.tags ?? []).map((t) => `#${t}`)].filter(Boolean).join(' · '), date: isoOf(n.updatedAt), href: { pathname: '/hujjatlar/konspekt', params: { id: n.id } } },
        n.body,
        n.folder,
      ),
    );
  }

  for (const d of data.studyDocs ?? []) {
    out.push(
      doc(
        { kind: 'hujjat', id: d.id, title: d.title, subtitle: [d.kind.toUpperCase(), d.subject].filter(Boolean).join(' · '), date: isoOf(d.createdAt), href: { pathname: '/oquv-markazi/hujjat', params: { id: d.id } } },
        d.summary?.slice(0, 4000),
        d.concepts?.map((c) => c.term).join(' '),
      ),
    );
  }

  for (const f of data.files) {
    out.push(doc({ kind: 'fayl', id: f.id, title: f.name, subtitle: 'Fayl', date: isoOf(f.addedAt), href: '/hujjatlar' }));
  }

  for (const q of data.quizzes ?? []) {
    out.push(doc({ kind: 'test', id: q.id, title: q.title, subtitle: [q.subject, `${q.questions.length} ta savol`].filter(Boolean).join(' · '), date: isoOf(q.createdAt), href: { pathname: '/oquv-markazi/test', params: { id: q.id } } }));
  }

  for (const d of data.decks ?? []) {
    out.push(doc({ kind: 'kartochka', id: d.id, title: d.title, subtitle: d.subject || 'Kartochkalar', date: isoOf(d.createdAt), href: { pathname: '/oquv-markazi/toplam', params: { id: d.id } } }));
  }

  for (const c of data.chats ?? []) {
    if (c.messages.length === 0) continue;
    let text = c.messages.map((m) => m.text).join('\n');
    if (text.length > MAX_CHAT_CHARS) text = text.slice(-MAX_CHAT_CHARS);
    const firstUser = c.messages.find((m) => m.role === 'user')?.text ?? '';
    out.push(doc({ kind: 'suhbat', id: c.id, title: c.title, subtitle: firstUser.replace(/\s+/g, ' ').slice(0, 70), date: isoOf(c.updatedAt), href: { pathname: '/ai', params: { suhbat: c.id } } }, text));
  }

  for (const t of data.transactions) {
    out.push(
      doc(
        {
          kind: 'moliya',
          id: t.id,
          title: `${t.type === 'xarajat' ? '−' : '+'}${formatMoney(t.amount)} · ${getCategory(t.category).label}`,
          subtitle: [formatShortDate(t.date), t.note].filter(Boolean).join(' · '),
          date: t.date,
          href: { pathname: '/moliya/amal', params: { id: t.id } },
        },
        t.amount,
        t.type,
      ),
    );
  }

  for (const g of data.goals ?? []) {
    out.push(doc({ kind: 'maqsad', id: g.id, title: g.title, subtitle: `Jamg‘arma · ${formatMoney(g.target)}`, date: g.deadline ?? undefined, href: '/moliya/jamgarma' }));
  }

  for (const d of data.debts ?? []) {
    out.push(doc({ kind: 'qarz', id: d.id, title: d.person, subtitle: `${d.direction === 'oldim' ? 'Men qarzdorman' : 'Menga qaytarishadi'} · ${formatMoney(d.amount)}`, date: d.date, href: '/moliya/qarzlar' }, d.note));
  }

  return out;
}

function rangeStart(range: DateRange, today: string): string | null {
  const days = range === 'week' ? 7 : range === 'month' ? 30 : range === 'year' ? 365 : 0;
  return days ? addDaysISO(-days, fromISODate(today)) : null;
}

export function querySearch(index: SearchDoc[], query: string, filter: SearchFilter = {}): SearchResult[] {
  const q = foldUz(query);
  if (q.replace(/ /g, '').length < 2) return [];
  const kinds = filter.kinds && filter.kinds.length > 0 ? new Set(filter.kinds) : null;
  const from = rangeStart(filter.range ?? 'all', filter.today ?? todayISO());

  const hits = index.filter((d) => (!kinds || kinds.has(d.kind)) && (!from || (d.date !== undefined && d.date >= from)) && matchesAll(d.key, q));

  // Guruh ichida: sarlavhada topilganlar oldin, keyin yangilari
  const byKind = new Map<SearchKind, SearchDoc[]>();
  for (const h of hits) byKind.set(h.kind, [...(byKind.get(h.kind) ?? []), h]);
  const out: SearchResult[] = [];
  for (const kind of SEARCH_KINDS) {
    const list = byKind.get(kind);
    if (!list) continue;
    list.sort((a, b) => Number(matchesAll(b.titleKey, q)) - Number(matchesAll(a.titleKey, q)) || (b.date ?? '').localeCompare(a.date ?? ''));
    for (const { titleKey: _t, key: _k, ...r } of list.slice(0, MAX_PER_KIND)) out.push(r);
  }
  return out;
}

// Bir martalik qidiruv (eski API — testlar va kichik joylar uchun)
export function searchAll(query: string, data: SearchData, filter?: SearchFilter): SearchResult[] {
  return querySearch(buildSearchIndex(data), query, filter);
}

// Qidiruv tarixi: yangisi boshida, takrorsiz, ko'pi bilan 10 ta
export function pushHistory(history: string[], query: string): string[] {
  const q = query.replace(/\s+/g, ' ').trim();
  if (q.length < 2) return history;
  const key = foldUz(q);
  return [q, ...history.filter((h) => foldUz(h) !== key)].slice(0, 10);
}
