// AI KUNLIK REJA TESTLARI — Gemini soxtasi bilan (haqiqiy so'rov yuborilmaydi).

import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { buildPlanPrompt, generateDayPlan, validatePlan } from '@/features/planner/aiPlan';
import type { FreeSlot, Occurrence } from '@/features/planner/types';
import type { Task } from '@/features/study/types';

jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));

const free: FreeSlot[] = [
  { start: '13:00', end: '15:00', minutes: 120 },
  { start: '16:00', end: '20:00', minutes: 240 },
];
const busy: Occurrence[] = [
  { key: 'd', type: 'dars', refId: 'L', title: 'Fizika', subtitle: '', date: '2026-11-30', start: '15:00', end: '16:00', done: false },
];
const tasks: Task[] = [
  { id: 'T1', title: 'Referat', kind: 'vazifa', subject: 'Falsafa', dueDate: '2026-11-30', priority: 'yuqori', note: '', done: false, createdAt: 0, completedAt: null },
  { id: 'X', title: 'Yakuniy', kind: 'imtihon', subject: 'Fizika', dueDate: '2026-12-03', priority: 'yuqori', note: '', done: false, createdAt: 0, completedAt: null },
];

describe('AI rejani tekshirish', () => {
  test('faqat bo‘sh vaqtga tushgan, to‘g‘ri va ustma-ust bo‘lmagan bloklar qabul qilinadi', () => {
    const r = validatePlan(
      {
        blocks: [
          { start: '13:00', end: '14:00', title: 'Referat yozish', task_id: 'T1' },
          { start: '14:30', end: '15:30', title: 'Darsga to‘qnashadi' }, // 15:00 dagi darsga tushadi
          { start: '13:30', end: '14:30', title: 'Ustma-ust' }, // birinchisi bilan
          { start: '25:00', end: '26:00', title: 'Noto‘g‘ri vaqt' },
          { start: '17:00', end: '16:30', title: 'Teskari' },
          { start: '16:00', end: '17:30', title: 'Fizika: imtihonga takrorlash', task_id: 'YOQ' }, // noma'lum task_id → null
          { start: '18:00', end: '18:30', title: '' }, // nomsiz
        ],
        summary: 'Yaxshi kun',
      },
      free,
      new Set(['T1', 'X']),
    );
    expect(r.blocks.map((b) => [b.start, b.title, b.taskId])).toEqual([
      ['13:00', 'Referat yozish', 'T1'],
      ['16:00', 'Fizika: imtihonga takrorlash', null],
    ]);
    expect(r.rejected).toBe(5);
  });

  test('buzuq javob ham ilovani yiqitmaydi', () => {
    expect(validatePlan({} as never, free, new Set()).blocks).toEqual([]);
    expect(validatePlan({ blocks: 'x' } as never, free, new Set()).blocks).toEqual([]);
  });
});

describe('AI rejaga yuboriladigan ma’lumot', () => {
  test('faqat kun, band vaqt, bo‘sh oraliq va vazifalar — moliya va konspektlar yo‘q', () => {
    const p = buildPlanPrompt('2026-11-30', busy, free, tasks);
    expect(p).toContain('15:00–16:00 Fizika');
    expect(p).toContain('13:00–15:00');
    expect(p).toContain('id=X; IMTIHON: Yakuniy');
    expect(p).not.toMatch(/so‘m|balans|konspekt/i);
  });
});

describe('Gemini bilan (soxta)', () => {
  let sent: { body: { generationConfig?: Record<string, unknown> } }[] = [];
  beforeEach(() => {
    sent = [];
  });
  const reply = (body: unknown, status = 200) =>
    ((globalThis as { fetch: unknown }).fetch = jest.fn(async (_u: string, init: { body: string }) => {
      sent.push({ body: JSON.parse(init.body) });
      return { ok: status < 400, status, json: async () => body } as Response;
    }));

  test('JSON sxema bilan so‘raydi va tekshirilgan taklifni qaytaradi', async () => {
    reply({ candidates: [{ content: { parts: [{ text: JSON.stringify({ summary: 'Reja', blocks: [{ start: '13:00', end: '14:00', title: 'Referat', task_id: 'T1' }] }) }] } }] });
    const r = await generateDayPlan('AQ.TEST-KALIT', '2026-11-30', busy, free, tasks);
    expect(sent[0].body.generationConfig).toMatchObject({ responseMimeType: 'application/json' });
    expect(r.ok && r.proposal.blocks).toEqual([{ start: '13:00', end: '14:00', title: 'Referat', note: '', taskId: 'T1' }]);
  });

  test('internet yo‘q — tushunarli xato', async () => {
    (globalThis as { fetch: unknown }).fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    const r = await generateDayPlan('AQ.TEST-KALIT', '2026-11-30', busy, free, tasks);
    expect(!r.ok && r.error).toMatch(/Internetga ulanib bo‘lmadi/);
  });

  test('bo‘sh vaqt bo‘lmasa — AI chaqirilmaydi', async () => {
    reply({});
    const r = await generateDayPlan('AQ.TEST-KALIT', '2026-11-30', busy, [], tasks);
    expect(r.ok).toBe(false);
    expect(sent).toHaveLength(0);
  });
});
