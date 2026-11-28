// AI O'QUV MARKAZI TESTLARI — matn ajratish, qidiruv, test/kartochka tekshiruvi,
// takrorlash tizimi, GPA, tayyorgarlik rejasi. Gemini'ga haqiqiy so'rov yuborilmaydi.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { strToU8, zipSync } from 'fflate';
import * as SecureStore from 'expo-secure-store';
import { PDFDocument } from 'pdf-lib';
import { askMaterial, explainMaterial, generateQuiz } from '@/features/studyCenter/aiStudy';
import { checkSize, detectKind, extractDocument, LIMITS } from '@/features/studyCenter/extract';
import { buildPrepPlan, REVIEW_TOPIC, topicQueue } from '@/features/studyCenter/prepPlan';
import { masteryFromAttempt, topicStats, weakTopics, deckProgress } from '@/features/studyCenter/stats';
import { getToolDeclarations, runToolCall, undoAction } from '@/features/ai/tools';
import { useScheduleStore } from '@/features/schedule/store';
import { useAcademicStore, useCardsStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { loadPages, savePages } from '@/features/studyCenter/textCache';
import type { Quiz } from '@/features/studyCenter/types';
import { validateCards, validateQuestions } from '@/features/studyCenter/validate';
import { addDaysISO } from '@/lib/dates';
import { extractDocx } from '@/lib/docx';
import { bandFor, computeGpa, SCALE_PRESETS, subjectResults, validateScale, type Grade } from '@/lib/gpa';
import { newSrs, review, cardLevel } from '@/lib/srs';
import { chunkPages, rankChunks, textToPages } from '@/lib/textSearch';

// Xotiradagi soxta fayl tizimi
const mockFiles = new Map<string, Uint8Array>();
jest.mock('expo-file-system', () => {
  const join = (parts: unknown[]) => parts.map((p) => (typeof p === 'string' ? p : (p as { uri: string }).uri)).join('/');
  class File {
    uri: string;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    get size() {
      return mockFiles.get(this.uri)?.length ?? 0;
    }
    create() {
      mockFiles.set(this.uri, new Uint8Array());
    }
    write(s: string) {
      mockFiles.set(this.uri, new TextEncoder().encode(s));
    }
    delete() {
      mockFiles.delete(this.uri);
    }
    async text() {
      return new TextDecoder().decode(mockFiles.get(this.uri));
    }
    async bytes() {
      return mockFiles.get(this.uri)!;
    }
    async base64() {
      return Buffer.from(mockFiles.get(this.uri)!).toString('base64');
    }
  }
  class Directory {
    uri: string;
    exists = true;
    constructor(...parts: unknown[]) {
      this.uri = join(parts);
    }
    create() {}
  }
  return { File, Directory, Paths: { document: { uri: 'doc' } } };
});
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));

const KEY = 'AQ.TEST-KALIT-0000000000000000000000';
type Req = { url: string; body: any };
let reqs: Req[] = [];
let respond: (body: any, n: number) => { status?: number; data?: unknown; raw?: string; finish?: string } = () => ({ data: {} });

beforeEach(async () => {
  reqs = [];
  mockFiles.clear();
  await AsyncStorage.clear();
  await AsyncStorage.setItem('pso.geminiApiKey', KEY);
  useStudyDocsStore.setState({ docs: [] });
  (globalThis as any).fetch = jest.fn(async (url: string, init: any) => {
    const body = JSON.parse(init.body);
    reqs.push({ url, body });
    const r = respond(body, reqs.length);
    const status = r.status ?? 200;
    const text = r.raw ?? JSON.stringify(r.data);
    return {
      ok: status < 400,
      status,
      json: async () =>
        status >= 400 ? { error: { code: status, message: 'err' } } : { candidates: [{ content: { parts: [{ text }] }, finishReason: r.finish ?? 'STOP' }], usageMetadata: { totalTokenCount: 10 } },
    } as unknown as Response;
  });
});

// secureKey testda SecureStore'ni ishlatadi — jest.setup da soxtalashtirilgan; kalitni o'sha yerga ham yozamiz
beforeEach(async () => {
  await SecureStore.setItemAsync('pso.geminiApiKey', KEY);
});

async function makePdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200, 200]);
  return doc.save();
}

const pdfPagesIn = async (body: any) => (await PDFDocument.load(body.contents[0].parts[0].inlineData.data)).getPageCount();
const pagePrompt = (body: any) => {
  const m = /asl hujjatning (\d+)–(\d+)-betlari/.exec(body.contents[0].parts.at(-1).text)!;
  return { from: Number(m[1]), to: Number(m[2]) };
};

function addPdfDoc(bytes: Uint8Array, consent = true) {
  mockFiles.set('doc/hujjatlar/kitob.pdf', bytes);
  const id = useStudyDocsStore.getState().addDoc({ title: 'Kitob', subject: 'Fizika', kind: 'pdf', source: { type: 'file', uri: 'doc/hujjatlar/kitob.pdf', name: 'kitob.pdf', mimeType: 'application/pdf', size: bytes.length } });
  useStudyDocsStore.getState().updateDoc(id, { aiConsent: consent });
  return id;
}

describe('Fayl turlari va cheklovlar', () => {
  test('turini aniqlash', () => {
    expect(detectKind('a.PDF', null)).toBe('pdf');
    expect(detectKind('a.docx', null)).toBe('docx');
    expect(detectKind('rasm.heic', null)).toBe('image');
    expect(detectKind('a.pptx', null)).toBeNull();
  });
  test('hajm chegarasi', () => {
    expect(checkSize('pdf', LIMITS.pdfMaxBytes + 1)).toMatch(/juda katta/);
    expect(checkSize('pdf', 1000)).toBeNull();
  });
});

describe('PDF: qismma-qism ajratish', () => {
  test('20 betlik PDF 8+8+4 bet bo‘lib yuboriladi, har bet o‘z raqami bilan saqlanadi', async () => {
    const id = addPdfDoc(await makePdf(20));
    const sizes: number[] = [];
    respond = (body) => {
      const { from, to } = pagePrompt(body);
      return { data: { pages: Array.from({ length: to - from + 1 }, (_, i) => ({ page: i + 1, text: `Matn ${from + i}` })) } };
    };
    (globalThis as any).fetch = ((orig) => async (url: string, init: any) => {
      sizes.push(await pdfPagesIn(JSON.parse(init.body)));
      return orig(url, init);
    })((globalThis as any).fetch);
    const progress: number[] = [];
    const r = await extractDocument(id, { onProgress: (p) => progress.push(p.done) });
    expect(r.ok).toBe(true);
    expect(sizes).toEqual([8, 8, 4]);
    expect(progress).toEqual([0, 8, 16, 20]);
    const pages = await loadPages(id);
    expect(pages).toHaveLength(20);
    expect(pages[12]).toEqual({ page: 13, label: '13-bet', text: 'Matn 13' });
    expect(useStudyDocsStore.getState().docs[0]).toMatchObject({ status: 'tayyor', pageCount: 20, donePages: 20 });
    expect(JSON.stringify(reqs[0].body)).not.toContain(KEY);
  });

  test('uzilib qolsa — qolgan joyidan davom etadi (qayta yubormaydi)', async () => {
    const id = addPdfDoc(await makePdf(12));
    respond = (body, n) => {
      if (n === 2) return { status: 500 };
      const { from, to } = pagePrompt(body);
      return { data: { pages: Array.from({ length: to - from + 1 }, (_, i) => ({ page: i + 1, text: `T${from + i}` })) } };
    };
    const first = await extractDocument(id);
    expect(first.ok).toBe(false);
    expect(useStudyDocsStore.getState().docs[0]).toMatchObject({ status: 'xato', donePages: 8 });
    reqs = [];
    const second = await extractDocument(id);
    expect(second.ok).toBe(true);
    expect(reqs).toHaveLength(1);
    expect(pagePrompt(reqs[0].body)).toEqual({ from: 9, to: 12 });
    expect((await loadPages(id)).map((p) => p.text)).toEqual(Array.from({ length: 12 }, (_, i) => `T${i + 1}`));
  });

  test('javob sig‘masa — qism kichraytirib qayta yuboriladi', async () => {
    const id = addPdfDoc(await makePdf(8));
    respond = (body) => {
      const { from, to } = pagePrompt(body);
      if (to - from + 1 > 4) return { raw: '{"pages":[{"page":1,"te', finish: 'MAX_TOKENS' };
      return { data: { pages: Array.from({ length: to - from + 1 }, (_, i) => ({ page: i + 1, text: `x${from + i}` })) } };
    };
    expect((await extractDocument(id)).ok).toBe(true);
    expect(reqs.map((r) => pagePrompt(r.body))).toEqual([
      { from: 1, to: 8 },
      { from: 1, to: 4 },
      { from: 5, to: 8 },
    ]);
  });

  test('ruxsatsiz — AI ga hech narsa yuborilmaydi', async () => {
    const id = addPdfDoc(await makePdf(3), false);
    const r = await extractDocument(id);
    expect(r.ok).toBe(false);
    expect(reqs).toHaveLength(0);
  });

  test('bet chegarasi', async () => {
    const id = addPdfDoc(await makePdf(LIMITS.pdfMaxPages + 1));
    const r = await extractDocument(id);
    expect(!r.ok && r.error).toMatch(/Chegara/);
    expect(reqs).toHaveLength(0);
  });
});

describe('DOCX va TXT (telefonda, AI siz)', () => {
  const docx = (body: string) =>
    zipSync({ 'word/document.xml': strToU8(`<?xml version="1.0"?><w:document><w:body>${body}</w:body></w:document>`) });

  test('bet chegaralari, ro‘yxat va maxsus belgilar', () => {
    const pages = extractDocx(
      docx(
        '<w:p><w:r><w:t>Kirish &amp; maqsad</w:t></w:r></w:p>' +
          '<w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t xml:space="preserve">Birinchi </w:t></w:r><w:r><w:t>band</w:t></w:r></w:p>' +
          '<w:p><w:r><w:br w:type="page"/><w:t>Ikkinchi bet</w:t></w:r></w:p>',
      ),
    );
    expect(pages).toEqual([
      { page: 1, label: '1-bet (taxminan)', text: 'Kirish & maqsad\n• Birinchi band' },
      { page: 2, label: '2-bet (taxminan)', text: 'Ikkinchi bet' },
    ]);
  });

  test('bet belgisi bo‘lmasa — bo‘limlarga bo‘linadi', () => {
    const p = '<w:p><w:r><w:t>' + 'a'.repeat(1000) + '</w:t></w:r></w:p>';
    const pages = extractDocx(docx(p.repeat(7)));
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[0].label).toBe('1-bo‘lim');
  });

  test('buzilgan fayl tushunarli xato beradi', () => {
    expect(() => extractDocx(new Uint8Array([1, 2, 3]))).toThrow(/DOCX emas/);
  });

  test('TXT AI ga yuborilmasdan o‘qiladi', async () => {
    mockFiles.set('doc/a.txt', new TextEncoder().encode('Salom dunyo'));
    const id = useStudyDocsStore.getState().addDoc({ title: 'a', subject: '', kind: 'txt', source: { type: 'file', uri: 'doc/a.txt', name: 'a.txt', mimeType: 'text/plain', size: 11 } });
    expect((await extractDocument(id)).ok).toBe(true);
    expect(reqs).toHaveLength(0);
    expect((await loadPages(id))[0].text).toBe('Salom dunyo');
  });
});

describe('Qidiruv va savol-javob', () => {
  const pages = [
    { page: 1, label: '1-bet', text: 'Nyutonning birinchi qonuni inersiya haqida.' },
    { page: 2, label: '2-bet', text: 'Fotosintez o‘simliklarda yorug‘lik energiyasi bilan boradi.' },
    { page: 3, label: '3-bet', text: 'Ikkinchi qonun: kuch massa va tezlanish ko‘paytmasiga teng.' },
  ];

  test('savolga mos bo‘laklar topiladi', () => {
    const top = rankChunks(chunkPages(pages), 'Nyuton qonunlari kuch', 1000);
    expect(top.map((c) => c.page)).toEqual([1, 3]);
  });

  test('to‘qilgan manba va soxta iqtibos tashlanadi', async () => {
    respond = () => ({ data: { found: true, answer: 'Inersiya qonuni.', sources: [{ page: 1, quote: 'birinchi qonuni inersiya' }, { page: 99, quote: 'yo‘q' }, { page: 3, quote: 'to‘qilgan gap' }] } });
    const r = await askMaterial(pages, 'Nyutonning birinchi qonuni nima?');
    expect(r.ok && r.sources).toEqual([
      { page: 1, label: '1-bet', quote: 'birinchi qonuni inersiya' },
      { page: 3, label: '3-bet' },
    ]);
    const prompt = reqs[0].body.contents[0].parts.at(-1).text;
    expect(prompt).toContain('#1 · 1-bet');
    expect(prompt).not.toContain('Fotosintez'); // aloqasiz bet yuborilmadi
    expect(reqs[0].body.systemInstruction.parts[0].text).toMatch(/BAJARMA/);
  });

  test('katta hujjat konspekti qismlarga bo‘linib, keyin birlashtiriladi', async () => {
    const big = Array.from({ length: 40 }, (_, i) => ({ page: i + 1, label: `${i + 1}-bet`, text: 'x'.repeat(3000) }));
    respond = (body) =>
      body.generationConfig.responseJsonSchema.required.includes('explanation')
        ? { data: { explanation: 'Tushuntirish', summary: 'Konspekt', concepts: [{ term: 'Kuch', definition: 'Ta’sir', page: 5 }, { term: 'X', definition: 'Y', page: 999 }] } }
        : { data: { summary: 'qism', concepts: [] } };
    const r = await explainMaterial(big, 'Kitob');
    expect(r.ok).toBe(true);
    expect(reqs.length).toBeGreaterThan(2);
    expect(reqs.length).toBeLessThanOrEqual(9);
    expect(r.ok && r.data.concepts).toEqual([{ term: 'Kuch', definition: 'Ta’sir', page: 5 }, { term: 'X', definition: 'Y', page: undefined }]);
  });
});

describe('Test va kartochkalar tekshiruvi', () => {
  const q = (question: string, options = ['A', 'B', 'C', 'D'], correct_index = 1) => ({ question, options, correct_index, explanation: 'chunki', topic: 'Mexanika' });

  test('noto‘g‘ri savollar tashlanadi', () => {
    const out = validateQuestions(
      { questions: [q('Yaxshi'), q('3 variant', ['A', 'B', 'C']), q('Takroriy variant', ['A', 'a', 'C', 'D']), q('Indeks', undefined, 4), q('yaxshi'), { ...q('Bet'), page: 7 }] },
      { validPages: new Set([1]), rng: () => 0.99 },
    );
    expect(out.map((x) => x.question)).toEqual(['Yaxshi', 'Bet']);
    expect(out[0].options[out[0].correct]).toBe('B'); // aralashtirilsa ham to'g'ri javob saqlanadi
    expect(out[1].page).toBeUndefined();
  });

  test('30 ta savol 10 tadan bo‘lib so‘raladi, takrorlar o‘tkazilmaydi', async () => {
    let n = 0;
    respond = () => ({ data: { questions: Array.from({ length: 10 }, () => q(`Savol ${n++}`)) } });
    const r = await generateQuiz({ pages: textToPages('Material matni'), subject: 'Fizika', count: 30, difficulty: 'qiyin' });
    expect(r.ok && r.questions).toHaveLength(30);
    expect(reqs).toHaveLength(3);
    expect(reqs[1].body.contents[0].parts[0].text).toContain('takrorlama');
    expect(reqs[0].body.systemInstruction.parts[0].text).toContain('QIYIN');
  });

  test('kartochkalar: bo‘sh va takroriy tashlanadi', () => {
    const cards = validateCards({ cards: [{ front: 'Kuch', back: 'F=ma', topic: 'Mexanika' }, { front: 'kuch', back: 'x' }, { front: '', back: 'y' }] });
    expect(cards).toEqual([{ front: 'Kuch', back: 'F=ma', topic: 'Mexanika', page: undefined }]);
  });
});

describe('Takrorlash tizimi (SM-2)', () => {
  const T = '2026-12-01';
  test('yaxshi javob intervalni oshiradi, "qayta" — nolga tushiradi', () => {
    let s = newSrs(T);
    s = review(s, 'yaxshi', T);
    expect(s).toMatchObject({ interval: 1, due: '2026-12-02', reps: 1 });
    s = review(s, 'yaxshi', '2026-12-02');
    expect(s).toMatchObject({ interval: 3, due: '2026-12-05' });
    s = review(s, 'yaxshi', '2026-12-05');
    expect(s.interval).toBe(8); // 3 × 2.5
    const lapsed = review(s, 'qayta', '2026-12-13');
    expect(lapsed).toMatchObject({ interval: 0, reps: 0, lapses: 1, due: '2026-12-13' });
    expect(lapsed.ease).toBeLessThan(s.ease);
  });

  test('daraja: yangi → o‘rganilmoqda → o‘zlashtirilgan', () => {
    let s = newSrs(T);
    expect(cardLevel(s)).toBe('yangi');
    s = review(s, 'oson', T);
    expect(cardLevel(s)).toBe('organilmoqda');
    for (let i = 0; i < 3; i++) s = review(s, 'oson', s.due);
    expect(cardLevel(s)).toBe('ozlashtirilgan');
  });

  test('deck progressi va takrorlash kerak bo‘lganlar', () => {
    const card = (srs: ReturnType<typeof newSrs>) => ({ id: 'x', deckId: 'd', front: 'a', back: 'b', topic: 't', srs });
    const p = deckProgress([card(newSrs(T)), card({ ...newSrs(T), reviewed: 3, interval: 30, due: '2027-01-01' })], T);
    expect(p).toMatchObject({ yangi: 1, ozlashtirilgan: 1, due: 1, percent: 50 });
  });
});

describe('Baholar va GPA', () => {
  const g = (subject: string, score: number, maxScore = 100, weight = 1): Grade => ({ id: subject + score, subject, title: '', score, maxScore, weight, type: 'joriy', date: '2026-11-01', createdAt: 0 });

  test('vaznli o‘rtacha, baho va kreditli GPA', () => {
    const scale = SCALE_PRESETS.find((s) => s.id === 'gpa4')!;
    const results = subjectResults(['Fizika', 'Tarix'], [g('Fizika', 80), g('Fizika', 100, 100, 3), g('Tarix', 30, 50)], [], scale, { Fizika: 6, Tarix: 3 });
    const fiz = results.find((r) => r.subject === 'Fizika')!;
    expect(fiz.percent).toBe(95); // (80 + 100×3) / 4
    expect(fiz.band!.label).toBe('A');
    expect(results.find((r) => r.subject === 'Tarix')!.band!.label).toBe('C'); // 60%
    expect(computeGpa(results)).toBe(3.33); // (6×4 + 3×2) / 9
  });

  test('5 ballik tizim va chegaralarni tekshirish', () => {
    expect(bandFor(86, SCALE_PRESETS[0]).points).toBe(5);
    expect(bandFor(85.9, SCALE_PRESETS[0]).points).toBe(4);
    expect(validateScale([{ min: 50, label: 'A', points: 4 }, { min: 10, label: 'B', points: 2 }])).toMatch(/0%/);
    expect(validateScale(SCALE_PRESETS[1].bands)).toBeNull();
  });

  test('davomat: sababli hisobga olinmaydi', () => {
    const at = (status: any) => ({ id: status + Math.random(), lessonId: 'L', subject: 'Fizika', date: '2026-11-01', status });
    const r = subjectResults([], [], [at('keldi'), at('kechikdi'), at('kelmadi'), at('sababli')], SCALE_PRESETS[0], {})[0];
    expect(r).toMatchObject({ attendance: 67, absences: 1, percent: null });
  });
});

describe('Imtihonga tayyorgarlik', () => {
  const quiz: Quiz = {
    id: 'q',
    title: 'D',
    subject: 'Fizika',
    difficulty: 'orta',
    purpose: 'diagnostika',
    createdAt: 0,
    questions: [
      { id: '1', question: 'a', options: ['1', '2', '3', '4'], correct: 0, explanation: '', topic: 'Mexanika' },
      { id: '2', question: 'b', options: ['1', '2', '3', '4'], correct: 0, explanation: '', topic: 'Mexanika' },
      { id: '3', question: 'c', options: ['1', '2', '3', '4'], correct: 0, explanation: '', topic: 'Optika' },
    ],
  };

  test('diagnostika natijasidan mavzular darajasi va zaif mavzular', () => {
    const answers = [0, 1, 0];
    expect(masteryFromAttempt(quiz, answers, [{ name: 'Mexanika', mastery: null }, { name: 'Optika', mastery: null }, { name: 'Termodinamika', mastery: null }])).toEqual([
      { name: 'Mexanika', mastery: 50 },
      { name: 'Optika', mastery: 100 },
      { name: 'Termodinamika', mastery: null },
    ]);
    const stats = topicStats([quiz], [{ id: 'a', quizId: 'q', subject: 'Fizika', answers, correct: 2, total: 3, finishedAt: 0 }]);
    expect(weakTopics(stats).map((s) => s.topic)).toEqual(['Mexanika']);
  });

  test('zaif mavzu ko‘proq seans oladi, faqat bo‘sh vaqtga, oxirgi kun — takrorlash', () => {
    const start = '2026-12-01';
    const exam = addDaysISO(4, new Date('2026-12-01T12:00:00'));
    expect(topicQueue([{ name: 'Kuchli', mastery: 90 }, { name: 'Zaif', mastery: 30 }])).toEqual(['Zaif', 'Kuchli', 'Zaif', 'Zaif']);
    const plan = buildPrepPlan({
      topics: [{ name: 'Kuchli', mastery: 90 }, { name: 'Zaif', mastery: 30 }],
      examDate: exam,
      startDate: start,
      slotsFor: (d) => (d === '2026-12-02' ? [] : [{ start: '15:00', end: '17:30', minutes: 150 }]),
    });
    expect(plan.every((s) => s.start >= '15:00' && s.end <= '17:30')).toBe(true);
    expect(plan.some((s) => s.date === '2026-12-02')).toBe(false); // bo'sh vaqt yo'q kun
    expect(plan.filter((s) => s.topic === 'Zaif').length).toBeGreaterThan(plan.filter((s) => s.topic === 'Kuchli').length);
    expect(plan.at(-1)).toMatchObject({ date: '2026-12-04', topic: REVIEW_TOPIC });
    expect(plan.every((s) => s.date < exam)).toBe(true);
  });
});

describe('AI yordamchi bilan integratsiya', () => {
  const no = async () => false;

  beforeEach(() => {
    useAcademicStore.setState({ grades: [], attendance: [] });
    useCardsStore.setState({ decks: [], cards: [] });
    useScheduleStore.setState({ lessons: [{ id: 'L1', day: 1, start: '08:30', end: '09:50', subject: 'Fizika', room: '', teacher: '', type: 'Ma’ruza' }] });
  });

  test('yangi amallar modelga taklif qilinadi', () => {
    const names = getToolDeclarations({ memoryEnabled: false }).map((d) => d.name);
    expect(names).toEqual(expect.arrayContaining(['search_study_document', 'academic_summary', 'add_grade', 'mark_attendance', 'create_flashcards']));
  });

  test('ruxsatsiz hujjat ichi AI ga berilmaydi; ruxsat bilan — manba bilan', async () => {
    const id = useStudyDocsStore.getState().addDoc({ title: 'Ma’ruza', subject: 'Fizika', kind: 'text', source: { type: 'text' } });
    await savePages(id, [{ page: 4, label: '4-bet', text: 'Impuls — massa va tezlik ko‘paytmasi.' }]);
    useStudyDocsStore.getState().updateDoc(id, { status: 'tayyor' });
    const denied = await runToolCall('search_study_document', { doc_id: id, query: 'impuls' });
    expect((denied.response as any).error).toMatch(/ruxsat bermagan/);
    useStudyDocsStore.getState().updateDoc(id, { aiConsent: true });
    const r = await runToolCall('search_study_document', { doc_id: id, query: 'impuls nima' });
    expect((r.response as any).excerpts).toEqual([{ source: '4-bet', text: 'Impuls — massa va tezlik ko‘paytmasi.' }]);
    expect(r.untrusted).toBe(true);
  });

  test('davomat: dars kuni tekshiriladi, bekor qilsa avvalgi holat', async () => {
    const monday = '2026-11-23'; // dushanba
    const bad = await runToolCall('mark_attendance', { lesson_id: 'L1', status: 'keldi', date: '2026-11-24' });
    expect((bad.response as any).error).toMatch(/Dushanba/);
    const ok = await runToolCall('mark_attendance', { lesson_id: 'L1', status: 'kelmadi', date: monday });
    expect(useAcademicStore.getState().attendance).toMatchObject([{ subject: 'Fizika', status: 'kelmadi', date: monday }]);
    undoAction(ok.actionId!);
    expect(useAcademicStore.getState().attendance).toHaveLength(0);
  });

  test('baho: chegaradan tashqari rad, to‘g‘risi yoziladi va GPA hisoblanadi', async () => {
    expect(((await runToolCall('add_grade', { subject: 'Fizika', score: 120, max_score: 100 })).response as any).error).toMatch(/0\.\.100/);
    await runToolCall('add_grade', { subject: 'Fizika', score: 90, type: 'oraliq' });
    const sum = (await runToolCall('academic_summary', {})).response as any;
    expect(sum.subjects[0]).toMatchObject({ subject: 'Fizika', percent: 90, grade: '5 (a’lo)' });
    expect(sum.gpa).toBe(5);
  });

  test('hujjat o‘qilgandan keyin kartochka yaratish — tasdiqsiz bo‘lmaydi', async () => {
    const r = await runToolCall('create_flashcards', { title: 'X', cards: [{ front: 'a', back: 'b' }] }, { confirm: no, tainted: true });
    expect((r.response as any).ok).toBe(false);
    expect(useCardsStore.getState().decks).toHaveLength(0);
    const ok = await runToolCall('create_flashcards', { title: 'Fizika', subject: 'Fizika', cards: [{ front: 'Impuls', back: 'p = mv' }] });
    expect(useCardsStore.getState().cards).toHaveLength(1);
    undoAction(ok.actionId!);
    expect(useCardsStore.getState().decks).toHaveLength(0);
  });
});
