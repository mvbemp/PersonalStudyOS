// AI YORDAMCHI TESTLARI
// Gemini'ga haqiqiy so'rov yuborilmaydi: fetch soxtasi bilan almashtiriladi va
// ilova nima yuborayotgani hamda javobga qanday munosabatda bo'lishi tekshiriladi.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { useActionLogStore } from '@/features/ai/actionLog';
import { askGemini, buildDailyContext, type HistoryItem } from '@/features/ai/service';
import { runToolCall } from '@/features/ai/tools';
import { useFinanceStore } from '@/features/finance/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useStudyStore } from '@/features/study/store';

// (jest.mock chaqiruvlari import'lardan oldin avtomatik bajariladi)
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));

const KEY = 'AQ.TEST-KALIT-0000000000000000000000';

type Sent = { url: string; headers: Record<string, string>; body: any };
let sent: Sent[] = [];
let replies: { status?: number; body: unknown }[] = [];

const modelText = (text: string) => ({ body: { candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }] } });
const modelCalls = (calls: { name: string; args: unknown; sig?: string; id?: string }[]) => ({
  body: {
    candidates: [
      {
        content: {
          role: 'model',
          parts: calls.map((c) => ({
            functionCall: { name: c.name, args: c.args, id: c.id ?? `id_${c.name}` },
            ...(c.sig ? { thoughtSignature: c.sig } : {}),
          })),
        },
        finishReason: 'STOP',
      },
    ],
  },
});

const user = (text: string): HistoryItem[] => [{ role: 'user', text }];
const yes = jest.fn(async () => true);
const no = jest.fn(async () => false);

beforeEach(async () => {
  sent = [];
  replies = [];
  await AsyncStorage.clear();
  useFinanceStore.setState({ transactions: [] });
  useStudyStore.setState({ tasks: [] });
  useActionLogStore.setState({ entries: [] });
  useScheduleStore.setState({
    lessons: [{ id: 'L1', day: 1, start: '08:30', end: '09:50', subject: 'Matematika', room: '204', teacher: 'Karimov', type: 'Ma’ruza' }],
  });
  (globalThis as any).fetch = jest.fn(async (url: string, init: any) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const r: { status?: number; body: unknown } = replies.shift() ?? modelText('(javob yo‘q)');
    return { ok: (r.status ?? 200) < 400, status: r.status ?? 200, json: async () => r.body } as Response;
  });
});

describe('Xavfsizlik va maxfiylik', () => {
  test('API kalit URL‘da emas, sarlavhada yuboriladi', async () => {
    replies.push(modelText('Salom'));
    await askGemini(KEY, user('Salom'), buildDailyContext({ language: 'uz' }));
    expect(sent[0].url).not.toContain(KEY);
    expect(sent[0].url).not.toContain('key=');
    expect(sent[0].headers['x-goog-api-key']).toBe(KEY);
  });

  test('oddiy savolga shaxsiy ma’lumot (darslar, vazifalar, moliya) yuborilmaydi', async () => {
    useStudyStore.getState().addTask({ title: 'Maxfiy referat', subject: '', dueDate: null, priority: 'orta', note: '' });
    useFinanceStore.getState().addTransaction({ type: 'xarajat', amount: 777777, category: 'ovqat', date: '2026-11-28', note: '' });
    replies.push(modelText('Integral — yig‘indi.'));
    await askGemini(KEY, user('Integral nima?'), buildDailyContext({ language: 'uz' }));
    const whole = JSON.stringify(sent[0].body);
    expect(whole).not.toContain('Matematika');
    expect(whole).not.toContain('Maxfiy referat');
    expect(whole).not.toContain('777777');
    expect(whole).toContain('2026'); // sana esa bor
  });

  test('xato xabarida kalit ko‘rinmaydi', async () => {
    replies.push({ status: 400, body: { error: { code: 400, message: 'API key not valid' } } });
    const r = await askGemini(KEY, user('Salom'), buildDailyContext({ language: 'uz' }));
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(KEY);
    if (!r.ok) expect(r.error).toMatch(/API kalit noto‘g‘ri/);
  });
});

describe('Amallar sikli', () => {
  test('amal bajariladi, thoughtSignature va id o‘zgarishsiz qaytariladi', async () => {
    replies.push(modelCalls([{ name: 'add_transaction', args: { type: 'xarajat', amount: 25000, category: 'ovqat', note: 'tushlik' }, sig: 'SIG_A' }]));
    replies.push(modelText('Yozib qo‘ydim.'));
    const r = await askGemini(KEY, user('Tushlikka 25 000 sarfladim'), buildDailyContext({ language: 'uz' }), yes);
    expect(r.ok && r.actions).toEqual(['Xarajat yozildi: 25 000 so‘m · Ovqat']);
    const second = sent[1].body.contents;
    expect(second.at(-2).parts[0].thoughtSignature).toBe('SIG_A');
    expect(second.at(-1)).toMatchObject({ role: 'user', parts: [{ functionResponse: { name: 'add_transaction', id: 'id_add_transaction' } }] });
    expect(useFinanceStore.getState().transactions).toHaveLength(1);
  });

  test('bugungi darslar so‘ralganda AI funksiya orqali oladi (holati bilan)', async () => {
    replies.push(modelCalls([{ name: 'list_lessons', args: { day: 1 } }]));
    replies.push(modelText('Bugun matematika bor.'));
    await askGemini(KEY, user('Dushanba darslarim?'), buildDailyContext({ language: 'uz' }));
    const lessons = sent[1].body.contents.at(-1).parts[0].functionResponse.response.lessons;
    expect(lessons[0].subject).toBe('Matematika');
  });

  test('cheksiz aylanib qolmaydi (ko‘pi bilan 6 marta amal)', async () => {
    for (let i = 0; i < 10; i++) replies.push(modelCalls([{ name: 'list_tasks', args: {} }]));
    const r = await askGemini(KEY, user('…'), buildDailyContext({ language: 'uz' }));
    expect(sent.length).toBeLessThanOrEqual(7);
    expect(sent.at(-1)!.body.tools).toBeUndefined(); // oxirgi so'rovda amallar o'chirilgan
    expect(r.ok).toBe(false);
  });
});

describe('O‘chirishdan oldin tasdiq', () => {
  test('foydalanuvchi rad etsa — o‘chirilmaydi va tarixga yoziladi', async () => {
    const r = await runToolCall('delete_lesson', { lesson_id: 'L1' }, no);
    expect(no).toHaveBeenCalled();
    expect(useScheduleStore.getState().lessons).toHaveLength(1);
    expect((r.response as any).ok).toBe(false);
    expect(useActionLogStore.getState().entries[0]).toMatchObject({ tool: 'delete_lesson', status: 'rad etildi' });
  });

  test('tasdiqlasa — o‘chiriladi; oynada nima o‘chishi aniq yozilgan', async () => {
    const confirm = jest.fn(async (_o: { message: string }) => true);
    await runToolCall('delete_lesson', { lesson_id: 'L1' }, confirm);
    expect(confirm.mock.calls[0][0].message).toContain('Matematika');
    expect(useScheduleStore.getState().lessons).toHaveLength(0);
    expect(useActionLogStore.getState().entries[0].status).toBe('bajarildi');
  });

  test('AI sikli ichida ham tasdiq so‘raladi', async () => {
    replies.push(modelCalls([{ name: 'delete_lesson', args: { lesson_id: 'L1' }, sig: 'S' }]));
    replies.push(modelText('O‘chirmadim.'));
    const r = await askGemini(KEY, user('Matematikani o‘chir'), buildDailyContext({ language: 'uz' }), no);
    expect(useScheduleStore.getState().lessons).toHaveLength(1);
    expect(r.ok && r.actions).toEqual([]);
  });
});

describe('Takroriy amallardan himoya', () => {
  const tx = { type: 'xarajat', amount: 25000, category: 'ovqat', note: 'tushlik' };

  test('bir xil xarajat ketma-ket ikki marta yozilmaydi', async () => {
    await runToolCall('add_transaction', tx);
    const second = await runToolCall('add_transaction', tx);
    expect((second.response as any).duplicate).toBe(true);
    expect(useFinanceStore.getState().transactions).toHaveLength(1);
    expect(useActionLogStore.getState().entries.map((e) => e.status)).toEqual(['takror', 'bajarildi']);
  });

  test('AI bitta javobda ikki marta chaqirsa ham bittasi bajariladi', async () => {
    replies.push(modelCalls([{ name: 'add_transaction', args: tx, sig: 'S' }, { name: 'add_transaction', args: tx, id: 'id2' }]));
    replies.push(modelText('Yozdim.'));
    await askGemini(KEY, user('Tushlik 25 000'), buildDailyContext({ language: 'uz' }));
    expect(useFinanceStore.getState().transactions).toHaveLength(1);
  });

  test('foydalanuvchi aniq so‘rasa (allow_duplicate) — ikkinchisi ham yoziladi', async () => {
    await runToolCall('add_transaction', tx);
    await runToolCall('add_transaction', { ...tx, allow_duplicate: true });
    expect(useFinanceStore.getState().transactions).toHaveLength(2);
  });

  test('bir xil vazifa takror qo‘shilmaydi, bajarilganni qayta belgilash xavfsiz', async () => {
    await runToolCall('add_task', { title: 'Referat', due_date: '2099-01-01' });
    await runToolCall('add_task', { title: 'referat', due_date: '2099-01-01' });
    expect(useStudyStore.getState().tasks).toHaveLength(1);
    const id = useStudyStore.getState().tasks[0].id;
    await runToolCall('complete_task', { task_id: id });
    await runToolCall('complete_task', { task_id: id });
    expect(useStudyStore.getState().tasks[0].done).toBe(true); // ikkinchi chaqiruv qaytarib yubormadi
  });
});

describe('Ma’lumotni tekshirish', () => {
  test('o‘tib ketgan muddat rad etiladi (AI yilni adashtirsa)', async () => {
    const r = await runToolCall('add_task', { title: 'X', due_date: '2020-01-01' });
    expect((r.response as any).error).toMatch(/o‘tib ketgan/);
    expect(useActionLogStore.getState().entries[0].status).toBe('xato');
  });

  test('vaqti to‘qnashgan dars qo‘shilmaydi', async () => {
    const r = await runToolCall('add_lesson', { day: 1, start: '09:00', end: '10:00', subject: 'Fizika' });
    expect((r.response as any).error).toMatch(/Matematika/);
    expect(useScheduleStore.getState().lessons).toHaveLength(1);
  });

  test('manfiy summa rad etiladi', async () => {
    const r = await runToolCall('add_transaction', { type: 'xarajat', amount: -5, category: 'ovqat' });
    expect((r.response as any).ok).toBe(false);
  });
});

describe('Rasm', () => {
  test('rasm inlineData sifatida, faqat oxirgi 2 tasi yuboriladi', async () => {
    const img = (n: number) => ({ uri: `data:image/jpeg;base64,RASM${n}`, width: 10, height: 10, mimeType: 'image/jpeg' });
    const history: HistoryItem[] = [
      { role: 'user', text: '1', image: img(1) },
      { role: 'assistant', text: 'a' },
      { role: 'user', text: '2', image: img(2) },
      { role: 'assistant', text: 'b' },
      { role: 'user', text: '3', image: img(3) },
    ];
    replies.push(modelText('ok'));
    await askGemini(KEY, history, buildDailyContext({ language: 'uz' }));
    const datas = sent[0].body.contents.flatMap((c: any) => c.parts).filter((p: any) => p.inlineData).map((p: any) => p.inlineData.data);
    expect(datas).toEqual(['RASM2', 'RASM3']);
  });
});
