// AI O'QUV MARKAZI — ma'lumot turlari.

import type { SrsState } from '@/lib/srs';

// ---------- Hujjatlar ----------

export type DocKind = 'pdf' | 'docx' | 'txt' | 'image' | 'note' | 'text';

export type DocSource =
  | { type: 'file'; uri: string; name: string; mimeType: string | null; size: number; fileId?: string }
  | { type: 'note'; noteId: string }
  | { type: 'text' };

export type Concept = { term: string; definition: string; page?: number };
export type SourceRef = { page: number; label: string; quote?: string };
export type QaItem = { id: string; question: string; answer: string; sources: SourceRef[]; at: number };

export type StudyDoc = {
  id: string;
  title: string;
  subject: string;
  kind: DocKind;
  source: DocSource;
  status: 'yangi' | 'ajratilmoqda' | 'tayyor' | 'xato';
  error?: string;
  pageCount?: number; // asl hujjat betlari (PDF)
  donePages: number; // matni ajratilgan betlar (davom ettirish uchun)
  charCount: number;
  aiConsent: boolean; // foydalanuvchi AI'ga yuborishga ruxsat berganmi
  explanation?: string; // oddiy tilda tushuntirish (Markdown)
  summary?: string; // qisqa konspekt (Markdown)
  concepts?: Concept[];
  qa: QaItem[];
  createdAt: number;
  updatedAt: number;
  // 3.0 — bilimlar bazasi (ixtiyoriy)
  tags?: string[];
  folder?: string;
  favorite?: boolean;
};

// ---------- Testlar ----------

export const DIFFICULTIES = [
  { value: 'oson', label: 'Oson' },
  { value: 'orta', label: 'O‘rta' },
  { value: 'qiyin', label: 'Qiyin' },
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number]['value'];
export const QUIZ_SIZES = [5, 10, 20, 30] as const;

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[]; // 4 ta
  correct: number; // 0..3
  explanation: string;
  topic: string;
  page?: number;
};

// Test qaysi materialdan tuzilgan
export type MaterialRef = { type: 'doc'; id: string } | { type: 'note'; id: string } | { type: 'subject'; subject: string };

export type Quiz = {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  material?: MaterialRef;
  purpose: 'mashq' | 'diagnostika';
  examPrepId?: string;
  questions: QuizQuestion[];
  createdAt: number;
};

export type QuizAttempt = {
  id: string;
  quizId: string;
  subject: string;
  answers: (number | null)[];
  correct: number;
  total: number;
  finishedAt: number;
};

// ---------- Kartochkalar ----------

export type Deck = { id: string; title: string; subject: string; material?: MaterialRef; createdAt: number };
export type Flashcard = { id: string; deckId: string; front: string; back: string; topic: string; page?: number; srs: SrsState };

// ---------- Imtihonga tayyorgarlik ----------

export type PrepTopic = { name: string; mastery: number | null }; // 0..100, null — hali tekshirilmagan
export type ExamPrep = {
  id: string;
  taskId: string; // imtihon vazifasi (Mening o'qishim bo'limidagi)
  subject: string;
  topics: PrepTopic[];
  diagnosticQuizId?: string;
  planEventIds: string[];
  createdAt: number;
  updatedAt: number;
};
