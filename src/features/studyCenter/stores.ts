// AI O'QUV MARKAZI — saqlanadigan ma'lumotlar (har biri alohida, telefon xotirasida).

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { todayISO } from '@/lib/dates';
import { DEFAULT_POLICY, DEFAULT_SEMESTER_ID, forSemester, SCALE_PRESETS, type AssessmentPolicy, type AttendanceRecord, type AttendanceStatus, type Grade, type GradingScale, type Semester } from '@/lib/gpa';
import { createId } from '@/lib/id';
import { persistOptions, type Migrations } from '@/lib/persist';
import { newSrs, review, type Rating } from '@/lib/srs';
import { STORAGE_KEYS } from '@/lib/storage';
import { deletePages } from './textCache';
import type { Deck, ExamPrep, Flashcard, QaItem, Quiz, QuizAttempt, StudyDoc } from './types';

// ---------- Hujjatlar ----------

type DocInput = Pick<StudyDoc, 'title' | 'subject' | 'kind' | 'source'>;
type DocsState = {
  docs: StudyDoc[];
  addDoc: (input: DocInput) => string;
  updateDoc: (id: string, patch: Partial<StudyDoc>) => void;
  addQa: (id: string, item: Omit<QaItem, 'id' | 'at'>) => void;
  deleteDoc: (id: string) => void;
  clearAll: () => void;
};

export const useStudyDocsStore = create<DocsState>()(
  persist(
    (set, get) => ({
      docs: [],
      addDoc: (input) => {
        const id = createId();
        const doc: StudyDoc = { ...input, id, status: 'yangi', donePages: 0, charCount: 0, aiConsent: false, qa: [], createdAt: Date.now(), updatedAt: Date.now() };
        set((s) => ({ docs: [doc, ...s.docs] }));
        return id;
      },
      updateDoc: (id, patch) => set((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d)) })),
      addQa: (id, item) =>
        set((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, qa: [...d.qa, { ...item, id: createId(), at: Date.now() }].slice(-30) } : d)) })),
      deleteDoc: (id) => {
        deletePages(id);
        set((s) => ({ docs: s.docs.filter((d) => d.id !== id) }));
      },
      clearAll: () => {
        for (const d of get().docs) deletePages(d.id);
        set({ docs: [] });
      },
    }),
    persistOptions<DocsState>({ name: STORAGE_KEYS.studyDocs, version: 1 }),
  ),
);

// ---------- Testlar ----------

type QuizState = {
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  addQuiz: (quiz: Omit<Quiz, 'id' | 'createdAt'>) => string;
  deleteQuiz: (id: string) => void;
  addAttempt: (a: Omit<QuizAttempt, 'id' | 'finishedAt'>) => string;
  clearAll: () => void;
};

export const useQuizStore = create<QuizState>()(
  persist(
    (set) => ({
      quizzes: [],
      attempts: [],
      addQuiz: (quiz) => {
        const id = createId();
        set((s) => ({ quizzes: [{ ...quiz, id, createdAt: Date.now() }, ...s.quizzes] }));
        return id;
      },
      deleteQuiz: (id) => set((s) => ({ quizzes: s.quizzes.filter((q) => q.id !== id), attempts: s.attempts.filter((a) => a.quizId !== id) })),
      addAttempt: (a) => {
        const id = createId();
        set((s) => ({ attempts: [...s.attempts, { ...a, id, finishedAt: Date.now() }] }));
        return id;
      },
      clearAll: () => set({ quizzes: [], attempts: [] }),
    }),
    persistOptions<QuizState>({ name: STORAGE_KEYS.quizzes, version: 1 }),
  ),
);

// ---------- Kartochkalar ----------

export type CardInput = { front: string; back: string; topic?: string; page?: number };
type CardsState = {
  decks: Deck[];
  cards: Flashcard[];
  addDeck: (deck: Omit<Deck, 'id' | 'createdAt'>, cards: CardInput[]) => string;
  addCards: (deckId: string, cards: CardInput[]) => string[];
  updateCard: (id: string, patch: Pick<Flashcard, 'front' | 'back'>) => void;
  deleteCard: (id: string) => void;
  deleteDeck: (id: string) => void;
  reviewCard: (id: string, rating: Rating, today?: string) => void;
  clearAll: () => void;
};

const makeCards = (deckId: string, cards: CardInput[]): Flashcard[] =>
  cards.map((c) => ({ id: createId(), deckId, front: c.front.trim(), back: c.back.trim(), topic: c.topic?.trim() ?? '', page: c.page, srs: newSrs(todayISO()) }));

export const useCardsStore = create<CardsState>()(
  persist(
    (set) => ({
      decks: [],
      cards: [],
      addDeck: (deck, cards) => {
        const id = createId();
        set((s) => ({ decks: [{ ...deck, id, createdAt: Date.now() }, ...s.decks], cards: [...s.cards, ...makeCards(id, cards)] }));
        return id;
      },
      addCards: (deckId, cards) => {
        const made = makeCards(deckId, cards);
        set((s) => ({ cards: [...s.cards, ...made] }));
        return made.map((c) => c.id);
      },
      updateCard: (id, patch) => set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      deleteCard: (id) => set((s) => ({ cards: s.cards.filter((c) => c.id !== id) })),
      deleteDeck: (id) => set((s) => ({ decks: s.decks.filter((d) => d.id !== id), cards: s.cards.filter((c) => c.deckId !== id) })),
      reviewCard: (id, rating, today = todayISO()) => set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, srs: review(c.srs, rating, today) } : c)) })),
      clearAll: () => set({ decks: [], cards: [] }),
    }),
    persistOptions<CardsState>({ name: STORAGE_KEYS.flashcards, version: 1 }),
  ),
);

// ---------- Akademik natijalar ----------

const DEFAULT_SEMESTER: Semester = { id: DEFAULT_SEMESTER_ID, name: 'Joriy semestr', start: null, end: null };

// v1 → v2: semestrlar va baholash qoidasi. Eski baholar "Joriy semestr"ga tegishli (semesterId yo'q = birinchi
// semestr), baholash usuli o'zgarmaydi (mode: 'vazn') — GPA avvalgidek chiqadi.
export const ACADEMIC_MIGRATIONS: Migrations = {
  2: (s) => ({ ...s, semesters: [DEFAULT_SEMESTER], activeSemesterId: DEFAULT_SEMESTER_ID, policy: DEFAULT_POLICY }),
};

type AcademicState = {
  grades: Grade[];
  attendance: AttendanceRecord[];
  scale: GradingScale;
  credits: Record<string, number>;
  // v2 (3.0, University Hub)
  semesters: Semester[];
  activeSemesterId: string;
  policy: AssessmentPolicy;
  addSemester: (name: string, start?: string | null, end?: string | null) => string | null;
  updateSemester: (id: string, patch: Partial<Omit<Semester, 'id'>>) => void;
  deleteSemester: (id: string) => boolean; // bahosi/davomati bor semestr o'chirilmaydi
  setActiveSemester: (id: string) => void;
  setPolicy: (policy: AssessmentPolicy) => void;
  addGrade: (g: Omit<Grade, 'id' | 'createdAt'>) => string;
  updateGrade: (id: string, g: Omit<Grade, 'id' | 'createdAt'>) => void;
  deleteGrade: (id: string) => void;
  markAttendance: (lessonId: string, subject: string, date: string, status: AttendanceStatus | null) => void;
  setScale: (scale: GradingScale) => void;
  setCredits: (subject: string, credits: number) => void;
  clearAll: () => void;
  // Hero (universitet tizimi): semestr yaratiladi/yangilanadi, shu semestrdagi "hero:" yozuvlari almashtiriladi.
  // Qo'lda kiritilgan baho va davomatga tegilmaydi. makeActive — joriy semestr bo'lsa tanlanadi.
  syncExternalAcademic: (
    semester: Semester,
    grades: (Omit<Grade, 'id' | 'createdAt' | 'semesterId' | 'weight'> & { key: string })[],
    attendance: { key: string; subject: string; date: string; status: AttendanceStatus }[],
    makeActive: boolean,
  ) => void;
};

export const useAcademicStore = create<AcademicState>()(
  persist(
    (set, get) => ({
      grades: [],
      attendance: [],
      scale: SCALE_PRESETS[0],
      credits: {},
      semesters: [DEFAULT_SEMESTER],
      activeSemesterId: DEFAULT_SEMESTER_ID,
      policy: DEFAULT_POLICY,
      addGrade: (g) => {
        const id = createId();
        set((s) => ({ grades: [...s.grades, { ...g, semesterId: g.semesterId ?? s.activeSemesterId, id, createdAt: Date.now() }] }));
        return id;
      },
      addSemester: (name, start = null, end = null) => {
        const n = name.replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!n || get().semesters.some((x) => x.name.toLowerCase() === n.toLowerCase())) return null;
        const id = createId();
        set((s) => ({ semesters: [...s.semesters, { id, name: n, start, end }], activeSemesterId: id }));
        return id;
      },
      updateSemester: (id, patch) => set((s) => ({ semesters: s.semesters.map((x) => (x.id === id ? { ...x, ...patch, name: (patch.name ?? x.name).trim().slice(0, 40) || x.name } : x)) })),
      deleteSemester: (id) => {
        const s = get();
        if (s.semesters.length <= 1 || forSemester(s.grades, id).length || forSemester(s.attendance, id).length) return false;
        const semesters = s.semesters.filter((x) => x.id !== id);
        set({ semesters, activeSemesterId: s.activeSemesterId === id ? semesters[semesters.length - 1].id : s.activeSemesterId });
        return true;
      },
      setActiveSemester: (activeSemesterId) => set((s) => (s.semesters.some((x) => x.id === activeSemesterId) ? { activeSemesterId } : {})),
      setPolicy: (policy) => set({ policy }),
      updateGrade: (id, g) => set((s) => ({ grades: s.grades.map((x) => (x.id === id ? { ...x, ...g } : x)) })),
      deleteGrade: (id) => set((s) => ({ grades: s.grades.filter((g) => g.id !== id) })),
      // Bir dars + bir sana uchun bitta yozuv; status null — belgini olib tashlash
      markAttendance: (lessonId, subject, date, status) =>
        set((s) => {
          const rest = s.attendance.filter((a) => !(a.lessonId === lessonId && a.date === date));
          return { attendance: status ? [...rest, { id: createId(), lessonId, subject, date, status, semesterId: s.activeSemesterId }] : rest };
        }),
      setScale: (scale) => set({ scale }),
      setCredits: (subject, credits) => set((s) => ({ credits: { ...s.credits, [subject]: credits } })),
      clearAll: () => set({ grades: [], attendance: [] }),
      syncExternalAcademic: (semester, grades, attendance, makeActive) =>
        set((s) => {
          const semesters = s.semesters.some((x) => x.id === semester.id) ? s.semesters.map((x) => (x.id === semester.id ? semester : x)) : [...s.semesters, semester];
          const own = (x: { id: string; semesterId?: string }) => !(x.semesterId === semester.id && x.id.startsWith('hero:'));
          const now = Date.now();
          return {
            semesters,
            activeSemesterId: makeActive ? semester.id : s.activeSemesterId,
            grades: [...s.grades.filter(own), ...grades.map(({ key, ...g }) => ({ ...g, id: key, weight: 1, semesterId: semester.id, createdAt: now }))],
            attendance: [...s.attendance.filter(own), ...attendance.map((a) => ({ id: a.key, lessonId: a.key, subject: a.subject, date: a.date, status: a.status, semesterId: semester.id }))],
          };
        }),
    }),
    persistOptions<AcademicState>({ name: STORAGE_KEYS.academic, version: 2, migrations: ACADEMIC_MIGRATIONS }),
  ),
);

// ---------- Imtihonga tayyorgarlik ----------

type PrepState = {
  preps: ExamPrep[];
  addPrep: (p: Omit<ExamPrep, 'id' | 'createdAt' | 'updatedAt' | 'planEventIds'>) => string;
  updatePrep: (id: string, patch: Partial<ExamPrep>) => void;
  deletePrep: (id: string) => void;
  clearAll: () => void;
};

export const useExamPrepStore = create<PrepState>()(
  persist(
    (set) => ({
      preps: [],
      addPrep: (p) => {
        const id = createId();
        set((s) => ({ preps: [{ ...p, id, planEventIds: [], createdAt: Date.now(), updatedAt: Date.now() }, ...s.preps] }));
        return id;
      },
      updatePrep: (id, patch) => set((s) => ({ preps: s.preps.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: Date.now() } : p)) })),
      deletePrep: (id) => set((s) => ({ preps: s.preps.filter((p) => p.id !== id) })),
      clearAll: () => set({ preps: [] }),
    }),
    persistOptions<PrepState>({ name: STORAGE_KEYS.examPrep, version: 1 }),
  ),
);

export const STUDY_CENTER_STORES = [useStudyDocsStore, useQuizStore, useCardsStore, useAcademicStore, useExamPrepStore];

// Sozlamalar → "O'quv markazini tozalash" (avval avtomatik zaxira olinadi)
export function clearStudyCenter() {
  useStudyDocsStore.getState().clearAll();
  useQuizStore.getState().clearAll();
  useCardsStore.getState().clearAll();
  useAcademicStore.getState().clearAll();
  useExamPrepStore.getState().clearAll();
}
