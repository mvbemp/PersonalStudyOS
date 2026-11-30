// 3.0 · BOSQICH 1 TESTLARI: Maxfiylik markazi (agent darajalari, jurnal), qidiruv 2.0,
// shaxsiylashtirish (sozlamalar v6 migratsiyasi, Bosh sahifa tartibi, aksent kontrasti, shrift).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { runAgent } from '@/features/ai/agent';
import { useActionLogStore } from '@/features/ai/actionLog';
import { getToolDeclarations, runToolCall, toolLevel } from '@/features/ai/tools';
import { useFinanceStore } from '@/features/finance/store';
import { DEFAULT_LEVELS, usePrivacyStore } from '@/features/privacy/store';
import { useScheduleStore } from '@/features/schedule/store';
import { aiStylePrompt, DEFAULT_HOME_LAYOUT, moveCard, resolveHomeOrder, toggleCard, visibleHomeCards, type HomeLayout } from '@/features/settings/personalization';
import { SETTINGS_MIGRATIONS, useSettingsStore } from '@/features/settings/store';
import { runMigrations } from '@/lib/persist';
import { buildSearchIndex, pushHistory, querySearch, searchAll, type SearchData } from '@/lib/search';
import { foldUz } from '@/lib/textNormalize';
import { ACCENTS, darkColors, lightColors, scaleFonts, withAccent } from '@/theme';

jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));

const yes = jest.fn(async (_o: { message: string }) => true);

beforeEach(async () => {
  yes.mockClear();
  await AsyncStorage.clear();
  usePrivacyStore.setState({ agentLevels: { ...DEFAULT_LEVELS }, requestLog: [] });
  useActionLogStore.setState({ entries: [] });
  useFinanceStore.setState({ transactions: [], aiConsent: false });
  useScheduleStore.setState({ lessons: [{ id: 'L1', day: 1, start: '08:30', end: '09:50', subject: 'Fizika', room: '', teacher: '', type: 'Ma’ruza' }] });
});

// ---------- Maxfiylik markazi ----------

describe('AI agent ruxsat darajalari', () => {
  test('har amal to‘g‘ri darajaga tegishli', () => {
    expect(toolLevel('list_lessons')).toBe('read');
    expect(toolLevel('add_task')).toBe('create');
    expect(toolLevel('update_lesson')).toBe('edit');
    expect(toolLevel('complete_task')).toBe('edit');
    expect(toolLevel('delete_task')).toBe('delete');
    expect(toolLevel('add_transaction')).toBe('finance');
    expect(toolLevel('finance_report')).toBe('finance');
  });

  test('o‘chiq darajadagi amallar modelga umuman berilmaydi', () => {
    const all = getToolDeclarations({ memoryEnabled: false }).map((t) => t.name);
    expect(all).toContain('delete_lesson');
    const noDelete = getToolDeclarations({ memoryEnabled: false, levels: { ...DEFAULT_LEVELS, delete: false, finance: false } }).map((t) => t.name);
    expect(noDelete).not.toContain('delete_lesson');
    expect(noDelete).not.toContain('add_transaction');
    expect(noDelete).toContain('add_lesson');
    expect(noDelete).toContain('list_lessons');
  });

  test('model baribir chaqirsa — rad etiladi, ma’lumot o‘zgarmaydi, tarixga yoziladi', async () => {
    usePrivacyStore.getState().setAgentLevel('delete', false);
    const r = await runToolCall('delete_lesson', { lesson_id: 'L1' }, yes);
    expect((r.response as { ok: boolean }).ok).toBe(false);
    expect(yes).not.toHaveBeenCalled();
    expect(useScheduleStore.getState().lessons).toHaveLength(1);
    expect(useActionLogStore.getState().entries[0]).toMatchObject({ tool: 'delete_lesson', status: 'rad etildi' });
  });

  test('o‘chirish har doim tasdiq so‘raydi', async () => {
    await runToolCall('delete_lesson', { lesson_id: 'L1' }, yes);
    expect(yes).toHaveBeenCalledTimes(1);
    expect(useScheduleStore.getState().lessons).toHaveLength(0);
  });
});

describe('AI so‘rovlari jurnali', () => {
  test('chat so‘rovi jurnalga matnsiz yoziladi, o‘qilgan ma’lumot turi bilan', async () => {
    const replies = [
      { candidates: [{ content: { role: 'model', parts: [{ functionCall: { name: 'list_lessons', args: {}, id: 'a' } }] }, finishReason: 'STOP' }] },
      { candidates: [{ content: { role: 'model', parts: [{ text: 'Ertaga Fizika bor.' }] }, finishReason: 'STOP' }] },
    ];
    (globalThis as any).fetch = jest.fn(async () => {
      const body = `data: ${JSON.stringify(replies.shift())}\r\n\r\n`;
      return { ok: true, status: 200, json: async () => ({}), text: async () => body } as unknown as Response;
    });
    const r = await runAgent({ history: [{ role: 'user', text: 'Maxfiy savol matni' }], apiKeyOverride: 'AQ.TEST-KALIT-0000000000000000000000', confirm: yes });
    expect(r.ok).toBe(true);
    const [entry] = usePrivacyStore.getState().requestLog;
    expect(entry.feature).toBe('AI chat');
    expect(entry.data).toContain('Dars jadvali');
    expect(entry.ok).toBe(true);
    expect(JSON.stringify(entry)).not.toContain('Maxfiy savol');
  });

  test('jurnal 50 ta yozuv bilan cheklangan', () => {
    for (let i = 0; i < 60; i++) usePrivacyStore.getState().logRequest({ feature: `f${i}`, data: [], ok: true });
    const log = usePrivacyStore.getState().requestLog;
    expect(log).toHaveLength(50);
    expect(log[0].feature).toBe('f59');
  });
});

// ---------- Qidiruv 2.0 ----------

describe('O‘zbekcha matnni buklash', () => {
  test('apostrof shakllari, kirill va x/h bir xil', () => {
    expect(foldUz('Toshkent')).toBe(foldUz('Тошкент'));
    expect(foldUz("toshkent'")).toBe(foldUz('Toshkent'));
    expect(foldUz('O‘zbekiston')).toBe(foldUz('ozbekiston'));
    expect(foldUz('Ўзбекистон')).toBe(foldUz("O'zbekiston"));
    expect(foldUz('xona')).toBe(foldUz('hona'));
    expect(foldUz('G‘alaba')).toBe(foldUz('Ғалаба'));
    expect(foldUz('shahar')).toContain('sh'); // "sh" buzilmaydi
    expect(foldUz('choy')).toBe('choy');
  });
});

const data: SearchData = {
  lessons: [{ id: 'L', day: 1, start: '08:30', end: '09:50', subject: 'Toshkent tarixi', room: '401', teacher: 'Hamidova', type: 'Seminar' }],
  tasks: [{ id: 'T', title: 'Referat', kind: 'vazifa', subject: 'Falsafa', dueDate: '2026-11-20', priority: 'orta', note: '', done: false, createdAt: 0, completedAt: null }],
  transactions: [],
  notes: [],
  files: [],
  events: [{ id: 'E', title: 'Kutubxona', date: '2026-11-29', start: '14:00', end: '15:00', note: '', repeat: 'none' as never, reminder: null, source: 'user', createdAt: 0, updatedAt: 0 }],
  chats: [
    {
      id: 'C',
      title: 'Integral savoli',
      createdAt: 0,
      updatedAt: new Date('2026-11-28T10:00:00').getTime(),
      messages: [
        { id: 'm1', role: 'user', text: 'Bo‘laklab integrallash qanday?', createdAt: 0 },
        { id: 'm2', role: 'assistant', text: 'u·dv formulasi…', createdAt: 0 },
      ],
    },
  ],
  studyDocs: [
    { id: 'D', title: 'Mikroiqtisodiyot', subject: 'Iqtisod', kind: 'pdf', source: {} as never, status: 'tayyor', donePages: 3, charCount: 10, aiConsent: false, qa: [], createdAt: 0, updatedAt: 0, concepts: [{ term: 'Elastiklik', definition: '' }] },
  ],
  goals: [{ id: 'G', title: 'Noutbuk', target: 5_000_000, deadline: null, contributions: [], createdAt: 0 }],
  debts: [{ id: 'B', direction: 'berdim', person: 'Sardor', amount: 100_000, date: '2026-11-01', dueDate: null, note: '', payments: [], createdAt: 0 }],
};

describe('Universal qidiruv 2.0', () => {
  test('kirill yoki x/h bilan yozilsa ham topadi', () => {
    expect(searchAll('Тошкент', data).map((r) => r.id)).toEqual(['L']);
    expect(searchAll('xamidova', data).map((r) => r.id)).toEqual(['L']);
  });

  test('yangi bo‘limlar: suhbat (xabar ichidan), hujjat atamasi, kalendar, maqsad, qarz', () => {
    expect(searchAll('integrallash', data)[0]).toMatchObject({ kind: 'suhbat', id: 'C', href: { pathname: '/ai', params: { suhbat: 'C' } } });
    expect(searchAll('elastiklik', data)[0]).toMatchObject({ kind: 'hujjat', href: { pathname: '/oquv-markazi/hujjat', params: { id: 'D' } } });
    expect(searchAll('kutubxona', data)[0]).toMatchObject({ kind: 'reja', href: { pathname: '/rejalar/reja', params: { id: 'E' } } });
    expect(searchAll('noutbuk', data)[0].kind).toBe('maqsad');
    expect(searchAll('sardor', data)[0].kind).toBe('qarz');
  });

  test('bir nechta so‘z — hammasi bo‘lishi kerak (tartib muhim emas)', () => {
    expect(searchAll('tarixi toshkent', data).map((r) => r.id)).toEqual(['L']);
    expect(searchAll('toshkent falsafa', data)).toEqual([]);
  });

  test('bo‘lim va sana filtri', () => {
    const index = buildSearchIndex(data);
    expect(querySearch(index, 'a', {})).toEqual([]);
    expect(querySearch(index, 'referat', { kinds: ['suhbat'] })).toEqual([]);
    expect(querySearch(index, 'referat', { kinds: ['vazifa'] })).toHaveLength(1);
    // 30-noyabrdan oxirgi 7 kun: 20-noyabrdagi vazifa kirmaydi, 29-noyabrdagi reja kiradi; sanasizlar (dars) kirmaydi
    expect(querySearch(index, 'referat', { range: 'week', today: '2026-11-30' })).toEqual([]);
    expect(querySearch(index, 'kutubxona', { range: 'week', today: '2026-11-30' })).toHaveLength(1);
    expect(querySearch(index, 'toshkent', { range: 'week', today: '2026-11-30' })).toEqual([]);
    expect(querySearch(index, 'referat', { range: 'month', today: '2026-11-30' })).toHaveLength(1);
  });

  test('qidiruv tarixi: yangisi boshida, takrorsiz, ko‘pi bilan 10 ta', () => {
    let h: string[] = [];
    for (let i = 0; i < 12; i++) h = pushHistory(h, `so‘z ${i}`);
    expect(h).toHaveLength(10);
    expect(h[0]).toBe('so‘z 11');
    h = pushHistory(h, "so'z 5");
    expect(h[0]).toBe("so'z 5");
    expect(h.filter((x) => foldUz(x) === foldUz('so‘z 5'))).toHaveLength(1);
    expect(pushHistory(h, ' a ')).toBe(h);
  });
});

// ---------- Shaxsiylashtirish ----------

describe('Sozlamalar v5 → v6', () => {
  test('eski sozlamalar saqlanadi, yangilari odatiy qiymat bilan', () => {
    const old = { name: 'Ali', aiLanguage: 'uz', biometricLock: true, themeMode: 'dark', reminders: { enabled: true }, aiModel: 'gemini-x' };
    const s = runMigrations(old, 5, 6, SETTINGS_MIGRATIONS) as Record<string, unknown>;
    expect(s).toMatchObject(old);
    expect(s).toMatchObject({ accent: 'kok', fontScale: 1, aiName: 'AI yordamchi', aiAvatar: 'robot', aiLength: 'odatiy', aiTone: 'dostona', searchHistory: [] });
    expect(s.home).toEqual(DEFAULT_HOME_LAYOUT);
  });

  test('store v6 da ishga tushadi', () => {
    expect(useSettingsStore.persist.getOptions().version).toBe(6);
    expect(useSettingsStore.getState().accent).toBe('kok');
  });
});

describe('Bosh sahifa kartochkalari', () => {
  test('tartiblash va yashirish', () => {
    let l: HomeLayout = DEFAULT_HOME_LAYOUT;
    l = moveCard(l, 'ai', -1);
    expect(resolveHomeOrder(l).slice(-2)).toEqual(['ai', 'studyCenter']);
    l = moveCard(l, 'progress', -1); // birinchisini yuqoriga — o'zgarmaydi
    expect(resolveHomeOrder(l)[0]).toBe('progress');
    l = toggleCard(l, 'exam');
    expect(visibleHomeCards(l)).not.toContain('exam');
    l = toggleCard(l, 'exam');
    expect(visibleHomeCards(l)).toContain('exam');
  });

  test('noma’lum va takroriy kartochkalar tashlanadi', () => {
    const order = resolveHomeOrder({ order: ['tasks', 'eski-kartochka' as never, 'tasks'], hidden: [] });
    expect(order).not.toContain('eski-kartochka');
    expect(new Set(order).size).toBe(order.length);
    expect(order).toHaveLength(DEFAULT_HOME_LAYOUT.order.length);
  });

  test('foydalanuvchi tartibi saqlanadi, yangi kartochka standart qo‘shnisi yoniga qo‘shiladi', () => {
    // 3.0 Bosqich 1 dagi saqlangan tartib (briefing va habits hali yo'q edi), AI birinchiga ko'chirilgan
    const saved = ['ai', 'progress', 'exam', 'schedule', 'tasks', 'studyCenter'] as never[];
    const order = resolveHomeOrder({ order: saved, hidden: [] });
    expect(order.filter((id) => (saved as string[]).includes(id))).toEqual(saved);
    expect(order[0]).toBe('briefing'); // standartda birinchi — boshiga
    expect(order.indexOf('habits')).toBe(order.indexOf('tasks') + 1);
  });
});

describe('AI uslubi', () => {
  test('odatiy holatda tizim ko‘rsatmasi o‘zgarmaydi', () => {
    expect(aiStylePrompt('AI yordamchi', 'odatiy', 'dostona')).toBe('');
  });
  test('nom, qisqa javob va rasmiy uslub qo‘shiladi', () => {
    const p = aiStylePrompt('Ustoz', 'qisqa', 'rasmiy');
    expect(p).toContain('Ustoz');
    expect(p).toContain('qisqa');
    expect(p).toContain('rasmiy');
  });
});

describe('Aksent ranglar va shrift o‘lchami', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };

  test.each(ACCENTS.map((a) => [a.label, a.id] as const))('%s: ikkala rejimda kontrast yetarli', (_label, id) => {
    for (const [scheme, base] of [['dark', darkColors], ['light', lightColors]] as const) {
      const c = withAccent(base, scheme, id);
      expect(contrast(c.blue, c.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(c.violet, c.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(c.onAccent, c.blue)).toBeGreaterThanOrEqual(3);
    }
  });

  test('shrift faqat fontSize va lineHeight da ko‘payadi', () => {
    const s = scaleFonts({ a: { fontSize: 16, lineHeight: 20, padding: 8 }, b: { color: 'red' } }, 1.3);
    expect(s.a).toEqual({ fontSize: 20.8, lineHeight: 26, padding: 8 });
    expect(s.b).toEqual({ color: 'red' });
    const same = { a: { fontSize: 16 } };
    expect(scaleFonts(same, 1)).toBe(same);
  });
});
