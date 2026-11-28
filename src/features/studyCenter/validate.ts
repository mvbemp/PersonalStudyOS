// AI JAVOBLARINI QAT'IY TEKSHIRISH — test savollari va kartochkalar.
// AI ba'zan xato format beradi: 3 ta variant, takroriy variant, noto'g'ri javob raqami,
// mavjud bo'lmagan bet. Bunday elementlar tashlanadi — ekranga faqat to'g'ri ma'lumot chiqadi.

import { createId } from '@/lib/id';
import { normalize } from '@/lib/search';
import type { QuizQuestion } from './types';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const pageOf = (v: unknown, valid?: Set<number>) => (Number.isInteger(v) && (!valid || valid.has(v as number)) ? (v as number) : undefined);

// Fisher–Yates; rng testda almashtiriladi
export function shuffleOptions(options: string[], correct: number, rng: () => number = Math.random): { options: string[]; correct: number } {
  const order = options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { options: order.map((i) => options[i]), correct: order.indexOf(correct) };
}

export function validateQuestions(raw: unknown, opts: { validPages?: Set<number>; existing?: string[]; rng?: () => number } = {}): QuizQuestion[] {
  const list = (raw as { questions?: unknown[] })?.questions;
  if (!Array.isArray(list)) return [];
  const seen = new Set((opts.existing ?? []).map(normalize));
  const out: QuizQuestion[] = [];
  for (const q of list) {
    const r = q as Record<string, unknown>;
    const question = str(r.question, 500);
    const options = Array.isArray(r.options) ? r.options.map((o) => str(o, 200)) : [];
    const correct = r.correct_index;
    if (!question || options.length !== 4 || options.some((o) => !o)) continue;
    if (new Set(options.map(normalize)).size !== 4) continue; // takroriy variant
    if (!Number.isInteger(correct) || (correct as number) < 0 || (correct as number) > 3) continue;
    if (seen.has(normalize(question))) continue;
    seen.add(normalize(question));
    const shuffled = shuffleOptions(options, correct as number, opts.rng);
    out.push({
      id: createId(),
      question,
      ...shuffled,
      explanation: str(r.explanation, 800) || 'Izoh berilmagan.',
      topic: str(r.topic, 80) || 'Umumiy',
      page: pageOf(r.page, opts.validPages),
    });
  }
  return out;
}

export type ValidCard = { front: string; back: string; topic: string; page?: number };
export function validateCards(raw: unknown, validPages?: Set<number>): ValidCard[] {
  const list = (raw as { cards?: unknown[] })?.cards;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: ValidCard[] = [];
  for (const c of list) {
    const r = c as Record<string, unknown>;
    const front = str(r.front, 200);
    const back = str(r.back, 500);
    if (!front || !back || seen.has(normalize(front))) continue;
    seen.add(normalize(front));
    out.push({ front, back, topic: str(r.topic, 80) || 'Umumiy', page: pageOf(r.page, validPages) });
  }
  return out;
}

export function validateTopics(raw: unknown): string[] {
  const list = (raw as { topics?: unknown[] })?.topics;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  return list
    .map((t) => str(t, 80))
    .filter((t) => t && !seen.has(normalize(t)) && seen.add(normalize(t)))
    .slice(0, 12);
}
