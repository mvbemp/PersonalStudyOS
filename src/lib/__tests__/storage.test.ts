// SAQLASH TIZIMI 2.0 TESTLARI: AsyncStorage → SQLite migratsiyasi (zaxira, nusxa, tekshiruv,
// orqaga qaytish), kechiktirilgan yozish, zaxira formati (ZIP, shifrlash, tekshirish, zip-slip).

/// <reference types="node" />
import { randomBytes } from 'crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { strToU8, zipSync } from 'fflate';
import { useChatStore } from '@/features/ai/store';
import { useStudyStore } from '@/features/study/store';
import { createBackup } from '@/lib/backup';
import { buildManifest, encrypt, hashHex, packZip, parseBackup, relinkFileUris, validateManifest } from '@/lib/backupFormat';
import { __setEngineForTests, appStorage, flushPendingWrites, kv } from '@/lib/storage';
import { memoryEngine } from '@/lib/storageEngine';
import { copyAll, migrateToSqlite, MIGRATION_FLAG } from '@/lib/storageMigration';

jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Directory: jest.fn(), Paths: {} }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: {}, SaveFormat: { JPEG: 'jpeg' } }));

const random = (n: number) => new Uint8Array(randomBytes(n));
const known = { schedule: 1, study: 2, finance: 2, chat: 3 };

beforeEach(async () => {
  await flushPendingWrites();
  __setEngineForTests(null);
  await AsyncStorage.clear();
});

describe('AsyncStorage → SQLite migratsiyasi', () => {
  const old = { 'pso.schedule': '{"version":1,"state":{"lessons":[1]}}', 'pso.finance': '{"version":2,"state":{"transactions":[{"amount":25000}]}}', 'pso.geminiApiKey': 'AIza-MAXFIY', 'boshqa.ilova': 'x' };

  test('avval zaxira, keyin nusxa + tekshiruv; asl ma’lumot o‘chirilmaydi; maxfiy kalit ko‘chmaydi', async () => {
    const from = memoryEngine(old);
    const to = memoryEngine();
    const backups: string[] = [];
    const r = await migrateToSqlite({ from, to, saveBackup: async (j) => (backups.push(j), 'file:///zaxira.json') });
    expect(r).toMatchObject({ status: 'done', keys: 2, backupPath: 'file:///zaxira.json' });
    expect(to.data.get('pso.finance')).toBe(old['pso.finance']);
    expect(to.data.has('pso.geminiApiKey')).toBe(false);
    expect(backups[0]).not.toContain('AIza-MAXFIY');
    expect(JSON.parse(backups[0]).data['pso.schedule']).toBe(old['pso.schedule']);
    expect(from.data.size).toBe(4); // asl joyida
    expect(to.meta.get(MIGRATION_FLAG)).toBeTruthy();
    // Ikkinchi ishga tushish — qayta ko'chirilmaydi (yangi ma'lumot ustidan yozilmaydi)
    to.data.set('pso.finance', 'YANGI');
    expect((await migrateToSqlite({ from, to, saveBackup: async () => 'x' })).status).toBe('already');
    expect(to.data.get('pso.finance')).toBe('YANGI');
  });

  test('tekshiruvda farq chiqsa — hammasi qaytariladi, ilova eski omborda qoladi', async () => {
    const from = memoryEngine(old);
    const to = memoryEngine();
    const broken = { ...to, setItem: async (k: string, v: string) => void to.data.set(k, k === 'pso.schedule' ? v.slice(0, 5) : v) };
    const r = await migrateToSqlite({ from, to: broken, saveBackup: async () => 'x' });
    expect(r.status).toBe('failed');
    expect(to.data.size).toBe(0); // yarim nusxa qolmadi
    expect(to.meta.get(MIGRATION_FLAG)).toBeUndefined(); // keyingi safar yana uriniladi
    expect(from.data.get('pso.finance')).toBe(old['pso.finance']);
  });

  test('zaxira saqlanmasa — migratsiya boshlanmaydi', async () => {
    const to = memoryEngine();
    const r = await migrateToSqlite({ from: memoryEngine(old), to, saveBackup: async () => Promise.reject(new Error('disk to‘la')) });
    expect(r).toMatchObject({ status: 'failed' });
    expect(to.data.size).toBe(0);
  });

  test('orqaga qaytish: joriy (yangi) ma’lumot eski omborga ko‘chadi', async () => {
    const sqlite = memoryEngine({ 'pso.study': 'yangi', 'pso.geminiApiKey': 'x' });
    const async = memoryEngine({ 'pso.study': 'eski' });
    expect(await copyAll(sqlite, async)).toBe(1);
    expect(async.data.get('pso.study')).toBe('yangi');
    expect(async.data.has('pso.geminiApiKey')).toBe(false);
  });
});

describe('Kechiktirilgan yozish', () => {
  test('ketma-ket o‘zgarishlar bitta yozuvga birlashadi, o‘qish doim eng yangisini beradi', async () => {
    const engine = memoryEngine();
    const spy = jest.spyOn(engine, 'setItem');
    __setEngineForTests(engine);
    for (let i = 0; i < 50; i++) await appStorage.setItem('pso.test', { state: { n: i }, version: 1 });
    expect(spy).not.toHaveBeenCalled();
    expect(await appStorage.getItem('pso.test')).toEqual({ state: { n: 49 }, version: 1 });
    await flushPendingWrites();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(engine.data.get('pso.test')).toBe('{"state":{"n":49},"version":1}');
  });
});

describe('Zaxira formati', () => {
  const sections = { study: { version: 2, state: { tasks: [{ title: 'Referat' }] } } };
  const pdf = strToU8('%PDF-1.4 test');

  test('ZIP: ma’lumot + fayllar, to‘liq tekshiruv bilan qaytadi', async () => {
    const files = new Map([['files/hujjatlar/a.pdf', pdf]]);
    const m = buildManifest(sections, { files: [{ path: 'files/hujjatlar/a.pdf', size: pdf.length, sha256: hashHex(pdf) }] });
    const parsed = await parseBackup(packZip(m, files), { knownSections: known });
    expect(parsed.manifest.sections).toEqual(sections);
    expect(new TextDecoder().decode(parsed.files.get('files/hujjatlar/a.pdf'))).toBe('%PDF-1.4 test');
  });

  test('shifrlash: to‘g‘ri parol ochadi, noto‘g‘ri — tushunarli xato', async () => {
    const zip = packZip(buildManifest(sections), new Map());
    const enc = await encrypt(zip, 'maxfiy-parol-123', random, 10_000);
    expect(new TextDecoder().decode(enc)).not.toContain('Referat');
    await expect(parseBackup(enc, { knownSections: known })).rejects.toThrow('PAROL_KERAK');
    await expect(parseBackup(enc, { knownSections: known, password: 'xato-parol-000' })).rejects.toThrow(/Parol noto‘g‘ri/);
    const ok = await parseBackup(enc, { knownSections: known, password: 'maxfiy-parol-123' });
    expect(ok.encrypted).toBe(true);
    expect(ok.manifest.sections).toEqual(sections);
    await expect(encrypt(zip, '123', random)).rejects.toThrow(/8 belgi/);
  });

  test('o‘zgartirilgan ma’lumot, buzilgan fayl, zip-slip va yangiroq versiya rad etiladi', async () => {
    const m = buildManifest(sections);
    expect(validateManifest({ ...m, sections: { study: { version: 2, state: { tasks: [] } } } }, known)).toMatch(/nazorat summasi/);
    expect(validateManifest(buildManifest({ study: { version: 9, state: {} } }), known)).toMatch(/yangiroq/);
    const bad = buildManifest(sections, { files: [{ path: 'files/hujjatlar/a.pdf', size: pdf.length, sha256: 'xx' }] });
    await expect(parseBackup(packZip(bad, new Map([['files/hujjatlar/a.pdf', pdf]])), { knownSections: known })).rejects.toThrow(/buzilgan/);
    const slip = zipSync({ 'manifest.json': strToU8(JSON.stringify(m)), '../../evil.js': strToU8('x') });
    await expect(parseBackup(slip, { knownSections: known })).rejects.toThrow(/Ruxsat etilmagan fayl yo‘li/);
    await expect(parseBackup(strToU8('salom'), { knownSections: known })).rejects.toThrow(/zaxirasi emas/);
  });

  test('eski (format 1) .json zaxira hali ham tiklanadi', async () => {
    const legacy = strToU8(JSON.stringify({ app: 'PersonalStudyOS', format: 1, createdAt: '2026-11-28T00:00:00Z', sections }));
    expect((await parseBackup(legacy, { knownSections: known })).manifest.sections).toEqual(sections);
  });

  test('maxfiy kalit izi bo‘lsa — eksport to‘xtaydi', () => {
    expect(() => buildManifest({ settings: { version: 1, state: { k: 'pso.geminiApiKey' } } })).toThrow(/maxfiy/);
  });

  test('yangi telefonda fayl havolalari yangi papkaga moslanadi', () => {
    const json = '{"uri":"file:///var/mobile/OLD-ID/Documents/hujjatlar/a.pdf","x":"file:///other/b.txt"}';
    expect(relinkFileUris(json, 'file:///data/NEW/files/')).toBe('{"uri":"file:///data/NEW/files/hujjatlar/a.pdf","x":"file:///other/b.txt"}');
  });

  test('zaxiraga AI suhbatlari kiradi, API kalit kirmaydi', async () => {
    await AsyncStorage.setItem('pso.geminiApiKey', 'AIzaSy-MAXFIY-KALIT');
    useChatStore.setState({ conversations: [{ id: 'c', title: 'Integral', createdAt: 1, updatedAt: 1, messages: [] }], activeId: 'c' });
    useStudyStore.getState().addTask({ title: 'Referat', subject: '', dueDate: null, priority: 'orta', note: '' });
    const b = await createBackup();
    expect(JSON.stringify(b.sections.chat)).toContain('Integral');
    expect(JSON.stringify(b)).not.toContain('MAXFIY');
    expect(await kv.getItem('pso.geminiApiKey')).toBe('AIzaSy-MAXFIY-KALIT'); // kalit joyida qoladi
  });
});

describe('Sinxronizatsiyaga tayyorlik', () => {
  test('ziddiyat: yangirog‘i yutadi, teng bo‘lsa — rev kattasi', () => {
    const { resolveConflict, SYNC_ENABLED } = jest.requireActual<typeof import('@/lib/sync')>('@/lib/sync');
    const a = { key: 'pso.study', value: 'A', updatedAt: 10, rev: 3, deleted: false };
    const b = { key: 'pso.study', value: 'B', updatedAt: 20, rev: 1, deleted: false };
    expect(resolveConflict(a, b).value).toBe('B');
    expect(resolveConflict({ ...a, updatedAt: 20 }, b).value).toBe('A');
    expect(SYNC_ENABLED).toBe(false); // backend yoqilmagan
  });
});
