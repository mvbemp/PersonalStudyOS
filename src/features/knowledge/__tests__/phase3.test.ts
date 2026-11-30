// 3.0 · BOSQICH 3 TESTLARI: Second Brain — teglar, [[havolalar]], backlinks, nom o'zgarsa havolalar,
// o'xshash va takroriy yozuvlar, birlashtirish, graf, filtr, bazadan savol-javob (manba tekshiruvi).

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { useDocumentsStore } from '@/features/documents/store';
import type { Note } from '@/features/documents/types';
import { askKnowledge, selectKnowledgeChunks, validateKnowledgeSources } from '@/features/knowledge/ask';
import { buildGraph, buildLinkGraph, filterItems, findDuplicates, mergeNotes, parseLinks, parseTags, relatedItems, renameLinks, toItems } from '@/features/knowledge/knowledge';
import type { StudyDoc } from '@/features/studyCenter/types';
import { searchAll } from '@/lib/search';
import { textToPages } from '@/lib/textSearch';

jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));

const note = (o: Partial<Note>): Note => ({ id: o.title ?? 'x', title: 'X', subject: '', body: '', createdAt: 0, updatedAt: 0, ...o });
const doc = (o: Partial<StudyDoc>): StudyDoc => ({ id: 'D', title: 'Hujjat', subject: '', kind: 'pdf', source: {} as never, status: 'tayyor', donePages: 1, charCount: 1, aiConsent: true, qa: [], createdAt: 0, updatedAt: 0, ...o });

describe('Teglar va havolalar', () => {
  test('teglar: #, vergul, takror, kichik harf', () => {
    expect(parseTags('#Fizika, kvant  mexanika; fizika,, ')).toEqual(['fizika', 'kvant mexanika']);
  });

  test('[[havola]] va [[havola|matn]], takrorsiz', () => {
    expect(parseLinks('Qarang: [[Integral]], [[Hosila|hosilalar]] va yana [[integral]]. [[]] [[a\nb]]')).toEqual(['Integral', 'Hosila']);
  });

  test('sarlavha o‘zgarsa havola yangilanadi (alias saqlanadi)', () => {
    expect(renameLinks('[[Integral]] va [[integral|ko‘rinish]], [[Boshqa]]', 'Integral', 'Aniq integral')).toBe('[[Aniq integral]] va [[Aniq integral|ko‘rinish]], [[Boshqa]]');
  });

  test('backlinks, chiquvchi va topilmagan havolalar; hujjatga ham havola qilish mumkin', () => {
    const items = toItems(
      [note({ id: 'A', title: 'Integral', body: '[[Hosila]] ga teskari. [[Mikroiqtisodiyot]] [[Yo‘q yozuv]]' }), note({ id: 'B', title: 'Hosila', body: 'Tezlik. [[integral]]' })],
      [doc({ id: 'D', title: 'Mikroiqtisodiyot' })],
    );
    const g = buildLinkGraph(items);
    expect(g.outgoing.get('n:A')).toEqual(['n:B', 'd:D']);
    expect(g.backlinks.get('n:A')).toEqual(['n:B']);
    expect(g.backlinks.get('d:D')).toEqual(['n:A']);
    expect(g.unresolved.get('n:A')).toEqual(['Yo‘q yozuv']);
  });
});

describe('Store: sarlavha o‘zgarishi boshqa yozuvlardagi havolalarni yangilaydi', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useDocumentsStore.setState({ notes: [], files: [] });
  });

  test('qayta nomlash va sevimli', () => {
    const st = useDocumentsStore.getState();
    const a = st.addNote({ title: 'Integral', subject: '', body: 'asosiy', tags: ['matem'] });
    const b = st.addNote({ title: 'Hosila', subject: '', body: 'Bog‘liq: [[Integral]]' });
    st.updateNote(a, { title: 'Aniq integral' });
    const notes = useDocumentsStore.getState().notes;
    expect(notes.find((n) => n.id === b)!.body).toBe('Bog‘liq: [[Aniq integral]]');
    expect(notes.find((n) => n.id === a)).toMatchObject({ title: 'Aniq integral', tags: ['matem'], body: 'asosiy' });
    st.toggleFavorite(a);
    expect(useDocumentsStore.getState().notes.find((n) => n.id === a)!.favorite).toBe(true);
  });

  test('eski (turi yo‘q) yozuvlar konspekt sifatida ko‘rinadi', () => {
    const [i] = toItems([note({ title: 'Eski' })], []);
    expect(i).toMatchObject({ kind: 'konspekt', tags: [], folder: '', favorite: false });
  });
});

describe('O‘xshash va takroriy', () => {
  const physics = 'Nyuton qonunlari jism massasi tezlanish kuch harakat inersiya';
  const items = toItems(
    [
      note({ id: '1', title: 'Nyuton qonunlari', body: `${physics} birinchi qonun` }),
      note({ id: '2', title: 'Dinamika', body: `${physics} ikkinchi qonun kuch` }),
      note({ id: '3', title: 'Fotosintez', body: 'O‘simlik xlorofill quyosh nuri glyukoza kislorod' }),
      note({ id: '4', title: 'Nyuton qonunlari', body: 'boshqa matn' }),
      note({ id: '5', title: 'Nusxa', body: `${physics} birinchi qonun` }),
    ],
    [],
  );

  test('o‘xshash yozuvlar (fizika ↔ fizika, biologiya emas)', () => {
    const rel = relatedItems(items, 'n:2', 3).map((r) => r.item.id);
    expect(rel).toContain('1');
    expect(rel).not.toContain('3');
  });

  test('takroriy: bir xil sarlavha va deyarli bir xil matn', () => {
    const d = findDuplicates(items);
    expect(d.some((p) => p.reason === 'sarlavha' && [p.a.id, p.b.id].sort().join() === '1,4')).toBe(true);
    expect(d.some((p) => p.reason === 'matn' && [p.a.id, p.b.id].sort().join() === '1,5')).toBe(true);
    expect(d.some((p) => p.a.id === '3' || p.b.id === '3')).toBe(false);
  });

  test('birlashtirish: matn, teglar, sevimli, havolalar', () => {
    const keep = note({ title: 'A', body: 'birinchi', tags: ['x'] });
    const drop = note({ title: 'B', body: 'ikkinchi', tags: ['y', 'x'], favorite: true });
    const m = mergeNotes(keep, drop);
    expect(m.input.body).toContain('birinchi');
    expect(m.input.body).toContain('ikkinchi');
    expect(m.input.tags).toEqual(['x', 'y']);
    expect(m.input.favorite).toBe(true);
    expect(m.relink('qarang [[B]]')).toBe('qarang [[A]]');
    expect(mergeNotes(keep, note({ title: 'C', body: 'birinchi' })).input.body).toBe('birinchi'); // bir xil matn ikki marta yozilmaydi
  });
});

describe('Graf va filtr', () => {
  const items = toItems(
    [
      note({ id: 'A', title: 'Integral', body: '[[Hosila]]', tags: ['matem'], subject: 'Matematika', favorite: true, updatedAt: 5 }),
      note({ id: 'B', title: 'Hosila', body: '', tags: ['matem'], updatedAt: 9 }),
      note({ id: 'C', title: 'G‘oya: ilova', kind: 'goya', body: 'talabalar uchun', folder: 'Loyihalar', updatedAt: 7 }),
    ],
    [doc({ id: 'D', title: 'Analiz', subject: 'Matematika' })],
  );

  test('graf: havola, teg va fan bog‘lanishlari takrorsiz; koordinatalar 0..1', () => {
    const g = buildGraph(items, buildLinkGraph(items));
    expect(g.nodes).toHaveLength(4);
    expect(g.edges.filter((e) => e.kind === 'havola')).toHaveLength(1);
    expect(g.edges.filter((e) => [e.from, e.to].sort().join() === 'n:A,n:B')).toHaveLength(1); // havola + teg — bitta chiziq
    expect(g.edges.some((e) => e.kind === 'fan' && [e.from, e.to].sort().join() === 'd:D,n:A')).toBe(true);
    for (const n of g.nodes) {
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x).toBeLessThanOrEqual(1);
    }
    expect(JSON.stringify(buildGraph(items, buildLinkGraph(items)))).toBe(JSON.stringify(g)); // deterministik
  });

  test('filtr: tur, teg, papka, sevimli, qidiruv (kirill ham); sevimlilar birinchi', () => {
    expect(filterItems(items, {}).map((i) => i.id)[0]).toBe('A');
    expect(filterItems(items, { kind: 'goya' }).map((i) => i.id)).toEqual(['C']);
    expect(filterItems(items, { kind: 'hujjat' }).map((i) => i.id)).toEqual(['D']);
    expect(filterItems(items, { tag: 'matem' }).map((i) => i.id).sort()).toEqual(['A', 'B']);
    expect(filterItems(items, { folder: 'Loyihalar' }).map((i) => i.id)).toEqual(['C']);
    expect(filterItems(items, { favorites: true }).map((i) => i.id)).toEqual(['A']);
    expect(filterItems(items, { query: 'Интеграл' }).map((i) => i.id)).toEqual(['A']);
  });

  test('universal qidiruv teg va papka bo‘yicha ham topadi', () => {
    const data = { lessons: [], tasks: [], transactions: [], files: [], notes: [note({ id: 'C', title: 'G‘oya', folder: 'Loyihalar', tags: ['startap'] })] };
    expect(searchAll('loyihalar', data).map((r) => r.id)).toEqual(['C']);
    expect(searchAll('startap', data).map((r) => r.id)).toEqual(['C']);
  });
});

describe('Bilimlar bazasidan savol-javob', () => {
  const sources = [
    { key: 'n:A', title: 'Integral', pages: textToPages('Integral — hosilaga teskari amal. Aniq integral egri chiziq ostidagi yuzani beradi.') },
    { key: 'n:B', title: 'Fotosintez', pages: textToPages('O‘simliklar quyosh nuri yordamida glyukoza hosil qiladi.') },
    { key: 'd:D', title: 'Analiz darsligi', pages: [{ page: 12, label: '12-bet', text: 'Nyuton–Leybnits formulasi aniq integralni hisoblashga imkon beradi.' }] },
  ];

  test('faqat savolga mos parchalar tanlanadi', () => {
    const chunks = selectKnowledgeChunks(sources, 'aniq integral yuzasi');
    const keys = new Set(chunks.map((c) => c.key));
    expect(keys.has('n:A')).toBe(true);
    expect(keys.has('d:D')).toBe(true);
    expect(keys.has('n:B')).toBe(false);
  });

  test('manba tekshiruvi: berilmagan raqam rad etiladi, iqtibos haqiqiy bo‘lsa saqlanadi', () => {
    const chunks = selectKnowledgeChunks(sources, 'aniq integral');
    const v = validateKnowledgeSources(
      [
        { ref: 1, quote: 'hosilaga teskari amal' },
        { ref: 1 },
        { ref: 99 },
        { ref: 2, quote: 'to‘qilgan iqtibos' },
      ],
      chunks,
    );
    expect(v.map((s) => s.ref)).toEqual([1, 2]);
    expect(v[0].quote).toBe('hosilaga teskari amal');
    expect(v[1].quote).toBeUndefined();
  });

  test('AI so‘rovida faqat tanlangan parchalar, javob manbalari bilan', async () => {
    await SecureStore.setItemAsync('pso.geminiApiKey', 'AQ.TEST-KALIT-0000000000000000000000');
    let body = '';
    (globalThis as any).fetch = jest.fn(async (_url: string, init: any) => {
      body = init.body;
      const text = JSON.stringify({ found: true, answer: 'Aniq integral yuzani beradi [#1].', sources: [{ ref: 1 }, { ref: 7 }] });
      return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }), text: async () => '' } as unknown as Response;
    });
    const chunks = selectKnowledgeChunks(sources, 'aniq integral');
    const r = await askKnowledge('Aniq integral nima?', chunks);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.sources.map((s) => s.ref)).toEqual([1]);
    expect(body).not.toContain('glyukoza'); // mos bo'lmagan yozuv yuborilmadi
  });

  test('mos parcha bo‘lmasa AI chaqirilmaydi', async () => {
    const r = await askKnowledge('savol', []);
    expect(r.ok).toBe(false);
  });
});
