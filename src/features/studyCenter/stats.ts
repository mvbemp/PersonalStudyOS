// O'QUV STATISTIKASI — mavzular bo'yicha natija, zaif mavzular, kartochka progressi (ekransiz).

import { normalize } from '@/lib/search';
import { cardLevel, isDue } from '@/lib/srs';
import type { Flashcard, PrepTopic, Quiz, QuizAttempt } from './types';

export type TopicStat = { topic: string; correct: number; total: number; percent: number };

export function topicStats(quizzes: Quiz[], attempts: QuizAttempt[], subject?: string): TopicStat[] {
  const byId = new Map(quizzes.map((q) => [q.id, q]));
  const map = new Map<string, TopicStat>();
  for (const a of attempts) {
    const quiz = byId.get(a.quizId);
    if (!quiz || (subject && normalize(quiz.subject) !== normalize(subject))) continue;
    quiz.questions.forEach((q, i) => {
      const key = normalize(q.topic);
      const s = map.get(key) ?? { topic: q.topic, correct: 0, total: 0, percent: 0 };
      s.total++;
      if (a.answers[i] === q.correct) s.correct++;
      map.set(key, s);
    });
  }
  return [...map.values()].map((s) => ({ ...s, percent: Math.round((s.correct / s.total) * 100) })).sort((a, b) => a.percent - b.percent);
}

export const WEAK_THRESHOLD = 60;
export const weakTopics = (stats: TopicStat[], min = 2) => stats.filter((s) => s.total >= min && s.percent < WEAK_THRESHOLD);

// Bitta urinishdan mavzular bo'yicha o'zlashtirish (diagnostika uchun)
export function masteryFromAttempt(quiz: Quiz, answers: (number | null)[], topics: PrepTopic[]): PrepTopic[] {
  return topics.map((t) => {
    const idx = quiz.questions.map((q, i) => (normalize(q.topic) === normalize(t.name) ? i : -1)).filter((i) => i >= 0);
    if (idx.length === 0) return t;
    const ok = idx.filter((i) => answers[i] === quiz.questions[i].correct).length;
    return { ...t, mastery: Math.round((ok / idx.length) * 100) };
  });
}

export type DeckProgress = { yangi: number; organilmoqda: number; ozlashtirilgan: number; due: number; total: number; percent: number };
export function deckProgress(cards: Flashcard[], today: string): DeckProgress {
  const p = { yangi: 0, organilmoqda: 0, ozlashtirilgan: 0, due: 0, total: cards.length, percent: 0 };
  for (const c of cards) {
    p[cardLevel(c.srs)]++;
    if (isDue(c.srs, today)) p.due++;
  }
  p.percent = cards.length ? Math.round((p.ozlashtirilgan / cards.length) * 100) : 0;
  return p;
}

// Mavzular bo'yicha kartochka progressi ("o'rganilgan mavzular")
export function topicProgress(cards: Flashcard[]): { topic: string; learned: number; total: number }[] {
  const map = new Map<string, { topic: string; learned: number; total: number }>();
  for (const c of cards) {
    const key = normalize(c.topic || 'Umumiy');
    const s = map.get(key) ?? { topic: c.topic || 'Umumiy', learned: 0, total: 0 };
    s.total++;
    if (cardLevel(c.srs) === 'ozlashtirilgan') s.learned++;
    map.set(key, s);
  }
  return [...map.values()].sort((a, b) => a.learned / a.total - b.learned / b.total);
}
