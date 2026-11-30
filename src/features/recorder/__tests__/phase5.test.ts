// 3.0 · BOSQICH 5 TESTLARI: ma'ruza yozuvchisi (cheklovlar, vaqt belgilari, AI matn, mime qayta urinish,
// konspekt) va aqlli skaner (sifat, A4 joylash, PDF, AI javobi tekshiruvi, sahifa chegarasi).

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { PDFDocument } from 'pdf-lib';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { summarizeLecture, transcribe } from '@/features/recorder/ai';
import { checkTranscribable, estimateTokens, formatClock, MAX_TRANSCRIBE_BYTES, parseClock, segmentAt, transcriptText, validateSegments } from '@/features/recorder/lecture';
import { runScanAi } from '@/features/scanner/ai';
import { buildScanPdf } from '@/features/scanner/pdf';
import { fitToPage, MAX_AI_PAGES, qualityWarnings, validateScanAnswer } from '@/features/scanner/scan';

jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));

const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAeACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDgKKKK+eP2EKKKKACiiigAooooAKKKKACiiigD/9k=';
let sent: any[] = [];
let replies: { status?: number; body: unknown }[] = [];

beforeEach(async () => {
  sent = [];
  replies = [];
  await AsyncStorage.clear(); // 429 testidagi «kuting» bloki keyingi testlarga o'tmasin
  await SecureStore.setItemAsync('pso.geminiApiKey', 'AQ.TEST-KALIT-0000000000000000000000');
  (globalThis as any).fetch = jest.fn(async (_url: string, init: any) => {
    sent.push(JSON.parse(init.body));
    const r = replies.shift() ?? { body: {} };
    const status = r.status ?? 200;
    const json = status === 200 ? { candidates: [{ content: { parts: [{ text: JSON.stringify(r.body) }] }, finishReason: 'STOP' }] } : { error: { code: status, message: 'Unsupported MIME type' } };
    return { ok: status < 400, status, json: async () => json, text: async () => JSON.stringify(json) } as unknown as Response;
  });
});

describe('Ma’ruza: cheklovlar va vaqt', () => {
  test('matnga aylantirish chegaralari', () => {
    expect(checkTranscribable(3, 1000)).toContain('qisqa');
    expect(checkTranscribable(61 * 60, 1000)).toContain('60 daqiqa');
    expect(checkTranscribable(600, MAX_TRANSCRIBE_BYTES + 1)).toContain('katta');
    expect(checkTranscribable(600, 3_000_000)).toBeNull();
    expect(estimateTokens(60)).toBe(1920);
  });

  test('vaqt formati', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(75)).toBe('1:15');
    expect(formatClock(3725)).toBe('1:02:05');
    expect(parseClock('01:15')).toBe(75);
    expect(parseClock('1:02:05')).toBe(3725);
    expect(parseClock(42)).toBe(42);
    expect(parseClock('1:75')).toBeNull();
    expect(parseClock('abc')).toBeNull();
  });

  test('segmentlar: noto‘g‘ri vaqt, bo‘sh matn, yozuvdan tashqari — tashlanadi; tartiblanadi', () => {
    const segs = validateSegments(
      [
        { start: '0:40', text: 'Ikkinchi' },
        { start: '0:00', text: '  Birinchi   gap ' },
        { start: 'xx', text: 'Xato vaqt' },
        { start: '0:50', text: '' },
        { start: '9:00', text: 'To‘qilgan' },
        { start: '0:40', text: 'Ikkinchi' },
      ],
      120,
    );
    expect(segs).toEqual([
      { t: 0, text: 'Birinchi gap' },
      { t: 40, text: 'Ikkinchi' },
    ]);
    expect(transcriptText(segs)).toBe('[0:00] Birinchi gap\n[0:40] Ikkinchi');
    expect(segmentAt(segs, 39)).toBe(0);
    expect(segmentAt(segs, 41)).toBe(1);
    expect(segmentAt(segs, -1)).toBe(-1);
  });
});

describe('Ma’ruza: AI', () => {
  test('audio yuboriladi; 400 bo‘lsa boshqa mime bilan qayta urinadi', async () => {
    replies = [{ status: 400, body: {} }, { body: { quality: 'yaxshi', segments: [{ start: '0:00', text: 'Salom, bugun integral' }] } }];
    const r = await transcribe('QUJD', 'audio/webm', 60, 'uz');
    expect(r.ok).toBe(true);
    expect(sent).toHaveLength(2);
    const mimes = sent.map((b) => b.contents[0].parts.find((p: any) => p.inline_data || p.inlineData));
    expect(JSON.stringify(mimes[0])).toContain('audio/webm');
    expect(JSON.stringify(mimes[1])).toContain('audio/mp4');
    if (r.ok) expect(r.quality).toBe('yaxshi');
  });

  test('nutq topilmasa — tushunarli xato; 400 dan boshqa xatoda qayta urinmaydi', async () => {
    replies = [{ body: { segments: [] } }];
    const r = await transcribe('QUJD', 'audio/mp4', 60, 'auto');
    expect(r.ok).toBe(false);
    replies = [{ status: 429, body: {} }];
    sent = [];
    const r2 = await transcribe('QUJD', 'audio/mp4', 60, 'auto');
    expect(r2.ok).toBe(false);
    expect(sent).toHaveLength(1);
  });

  test('konspekt: maydonlar tekshiriladi', async () => {
    replies = [{ body: { summary: 'Integral haqida', keyPoints: ['a', 5, ''], concepts: [{ term: 'Integral', definition: 'Yuza' }, { term: '', definition: 'x' }], formulas: ['\\int f(x)dx'] } }];
    const r = await summarizeLecture('5-ma’ruza', [{ t: 0, text: 'Integral yuzani beradi' }]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.notes.keyPoints).toEqual(['a']);
    expect(r.notes.concepts).toEqual([{ term: 'Integral', definition: 'Yuza' }]);
    expect(r.notes.formulas).toHaveLength(1);
    expect(JSON.stringify(sent[0])).toContain('Integral yuzani beradi');
  });
});

describe('Skaner', () => {
  test('sifat ogohlantirishlari', () => {
    expect(qualityWarnings({ width: 400, height: 600, bytes: 50_000 })[0]).toContain('kichik');
    expect(qualityWarnings({ width: 1500, height: 2000, bytes: 30_000 }).join()).toContain('xira');
    expect(qualityWarnings({ width: 1500, height: 2000, bytes: 600_000 })).toEqual([]);
  });

  test('A4 ga joylash: proporsiya saqlanadi, yotiq rasm — yotiq sahifa', () => {
    const p = fitToPage(1000, 2000);
    expect([p.pageW, p.pageH]).toEqual([595, 842]);
    expect(p.h).toBe(794);
    expect(Math.abs(p.w / p.h - 0.5)).toBeLessThan(0.01);
    expect(p.x).toBeGreaterThanOrEqual(24);
    const l = fitToPage(3000, 2000);
    expect([l.pageW, l.pageH]).toEqual([842, 595]);
  });

  test('PDF: har sahifa — alohida bet', async () => {
    const jpeg = Uint8Array.from(Buffer.from(JPEG, 'base64'));
    const bytes = await buildScanPdf([{ width: 40, height: 30, jpeg }, { width: 40, height: 30, jpeg }], 'Skan');
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getWidth()).toBe(842); // yotiq
  });

  test('AI javobi tekshiruvi', () => {
    expect(validateScanAnswer({ answer: '' }, 'yechish')).toBeNull();
    const v = validateScanAnswer({ answer: 'x = 2', quality: 'yomon', issues: ['xira', 3], uncertain: ['2-qator'], verdict: 'qisman' }, 'tekshirish')!;
    expect(v).toEqual({ answer: 'x = 2', quality: 'yomon', issues: ['xira'], uncertain: ['2-qator'], verdict: 'qisman' });
    expect(validateScanAnswer({ answer: 'ok', verdict: 'qisman' }, 'yechish')!.verdict).toBeUndefined();
  });

  test('AI: rasmlar biriktiriladi, sahifa chegarasi', async () => {
    replies = [{ body: { quality: 'yaxshi', answer: 'Yechim: x = 2' } }];
    const r = await runScanAi('yechish', [{ mimeType: 'image/jpeg', data: JPEG }]);
    expect(r.ok).toBe(true);
    expect(JSON.stringify(sent[0])).toContain('image/jpeg');
    const many = Array.from({ length: MAX_AI_PAGES + 1 }, () => ({ mimeType: 'image/jpeg', data: 'x' }));
    expect((await runScanAi('matn', many)).ok).toBe(false);
    expect((await runScanAi('matn', [])).ok).toBe(false);
  });
});
