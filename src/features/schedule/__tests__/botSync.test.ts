// BOTDAN JADVAL: serverdagi kutilayotgan darslar → tekshiruv → faqat rasmdagi kunlar → ack.

import { beforeEach, describe, expect, jest, test } from '@jest/globals';

process.env.EXPO_PUBLIC_BOT_API = 'https://bot.test';
jest.mock('@/lib/telegram', () => ({ telegramInitData: () => 'auth_date=1&hash=x', isTelegram: () => true }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/backup', () => ({ saveAutoSnapshot: jest.fn(async () => undefined) }));
jest.mock('@/features/ai/request', () => ({ aiJson: jest.fn() }));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { pullFromBot } = require('@/features/schedule/botSync') as typeof import('@/features/schedule/botSync');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { useScheduleStore } = require('@/features/schedule/store') as typeof import('@/features/schedule/store');

function fakeFetch(items: unknown[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fn = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith('/api/pending')) return new Response(JSON.stringify({ items }), { status: 200 });
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
  return { fn, calls };
}

describe('pullFromBot', () => {
  beforeEach(() => {
    useScheduleStore.setState({ lessons: [
      { id: 'tue', day: 2, start: '08:30', end: '09:50', subject: 'Seshanba', room: '', teacher: '', type: 'Ma’ruza' },
      { id: 'thu', day: 4, start: '08:30', end: '09:50', subject: 'Eski payshanba', room: '', teacher: '', type: 'Ma’ruza' },
    ] });
  });

  test('ikki rasm (album) birlashtiriladi, faqat ularning kunlari almashtiriladi, ack yuboriladi', async () => {
    const at = new Date(2026, 11, 16, 21, 27).getTime();
    const { fn, calls } = fakeFetch([
      { key: 'p:1:2', receivedAt: at, lessons: [{ date: '2026-12-17', start: '09:55', end: '11:15', subject: 'Sanoat iqtisodiyoti', type: 'Seminar' }] },
      { key: 'p:1:3', receivedAt: at, lessons: [{ date: '2026-12-18', start: '08:30', end: '09:50', subject: 'Statistika', type: 'Seminar' }] },
    ]);
    const r = await pullFromBot(fn);
    expect(r.applied).toBe(true);
    const subjects = useScheduleStore.getState().lessons.map((l) => l.subject).sort();
    expect(subjects).toEqual(['Sanoat iqtisodiyoti', 'Seshanba', 'Statistika']);
    expect(calls[0].init?.headers).toMatchObject({ Authorization: 'tma auth_date=1&hash=x' });
    const ack = calls.find((c) => c.url.endsWith('/api/ack'));
    expect(JSON.parse(String(ack?.init?.body)).keys).toEqual(['p:1:2', 'p:1:3']);
  });

  test('kutilayotgan narsa yo‘q — jadval o‘zgarmaydi', async () => {
    const { fn } = fakeFetch([]);
    expect((await pullFromBot(fn)).applied).toBe(false);
    expect(useScheduleStore.getState().lessons).toHaveLength(2);
  });
});
