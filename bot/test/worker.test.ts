// BOT SERVERI TESTLARI: Telegram initData imzosi, webhook himoyasi, Mini App API (faqat o'z ma'lumoti).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, test } from '@jest/globals';
import { createHmac } from 'node:crypto';
import worker, { verifyInitData } from '../src/index';

const TOKEN = '123456:TEST-TOKEN';

// Telegram qanday imzolasa — xuddi shunday imzolangan initData
function signedInitData(userId: number, authDate = Math.floor(Date.now() / 1000), token = TOKEN): string {
  const params = new URLSearchParams({ auth_date: String(authDate), query_id: 'AAH', user: JSON.stringify({ id: userId, first_name: 'Test' }) });
  const check = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(token).digest();
  params.set('hash', createHmac('sha256', secret).update(check).digest('hex'));
  return params.toString();
}

function memoryKV() {
  const m = new Map<string, string>();
  return {
    m,
    get: async (k: string) => m.get(k) ?? null,
    put: async (k: string, v: string) => void m.set(k, v),
    delete: async (k: string) => void m.delete(k),
    list: async ({ prefix }: { prefix: string }) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
  };
}

const env = (kv = memoryKV()) => ({ PENDING: kv as any, BOT_TOKEN: TOKEN, GEMINI_API_KEY: 'x', WEBHOOK_SECRET: 'sir', MINIAPP_URL: 'https://e.x/', ALLOWED_ORIGIN: 'https://e.x' });
const ctx = { waitUntil: () => undefined, passThroughOnException: () => undefined } as any;

describe('verifyInitData', () => {
  test('to‘g‘ri imzo — foydalanuvchi id', async () => {
    expect(await verifyInitData(signedInitData(42), TOKEN)).toBe(42);
  });
  test('soxta imzo, boshqa token yoki o‘zgartirilgan user — rad', async () => {
    expect(await verifyInitData(signedInitData(42, undefined, '999:OTHER'), TOKEN)).toBeNull();
    const tampered = signedInitData(42).replace('%22id%22%3A42', '%22id%22%3A7');
    expect(await verifyInitData(tampered, TOKEN)).toBeNull();
    expect(await verifyInitData('user=1', TOKEN)).toBeNull();
  });
  test('eski (7 kundan ortiq) initData — rad', async () => {
    const old = Math.floor(Date.now() / 1000) - 8 * 24 * 3600;
    expect(await verifyInitData(signedInitData(42, old), TOKEN)).toBeNull();
  });
});

describe('worker', () => {
  test('webhook maxfiy sarlavhasiz — 403', async () => {
    const r = await worker.fetch(new Request('https://w/tg', { method: 'POST', body: '{}' }), env(), ctx);
    expect(r.status).toBe(403);
  });

  test('API: imzosiz — 401; har kim faqat o‘z yozuvini oladi va o‘chiradi', async () => {
    const kv = memoryKV();
    await kv.put('p:42:1', JSON.stringify({ key: 'p:42:1', receivedAt: 1, lessons: [{ subject: 'A' }] }));
    await kv.put('p:7:1', JSON.stringify({ key: 'p:7:1', receivedAt: 1, lessons: [{ subject: 'Begona' }] }));
    const e = env(kv);

    expect((await worker.fetch(new Request('https://w/api/pending'), e, ctx)).status).toBe(401);

    const auth = { Authorization: `tma ${signedInitData(42)}` };
    const r = await worker.fetch(new Request('https://w/api/pending', { headers: auth }), e, ctx);
    const body = (await r.json()) as any;
    expect(body.items.map((i: any) => i.key)).toEqual(['p:42:1']);
    expect(r.headers.get('Access-Control-Allow-Origin')).toBe('https://e.x');

    // begona kalitni o'chirishga urinish — e'tiborsiz
    await worker.fetch(new Request('https://w/api/ack', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: ['p:42:1', 'p:7:1'] }) }), e, ctx);
    expect([...kv.m.keys()]).toEqual(['p:7:1']);
  });
});
