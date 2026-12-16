// TELEFON XOTIRASI — barcha bo'limlar ma'lumotni shu orqali saqlaydi.
//
// Ombor (dvigatel):
//   • Telefonda — SQLite (expo-sqlite). Birinchi ishga tushishda eski AsyncStorage ma'lumoti
//     XAVFSIZ ko'chiriladi (avval zaxira, keyin nusxa + tekshiruv; asl ma'lumot o'chirilmaydi).
//   • Brauzerda (sinov) yoki SQLite ochilmasa — AsyncStorage.
//
// Tezlik: store'lar har o'zgarishda yozadi (masalan, AI javobi streaming paytida har bo'lakda).
// Shuning uchun yozuvlar 400 ms kechiktirib, oxirgi holat bitta qilib yoziladi; ilova fonga
// o'tganda hammasi darhol yoziladi.
//
// HIMOYA: saqlangan ma'lumot buzilgan bo'lsa — o'chirilmaydi, "pso.xavfsiz-nusxa.*" ga ko'chiriladi.

import { Directory, File, Paths } from 'expo-file-system';
import { AppState, Platform } from 'react-native';
import type { PersistStorage, StorageValue } from 'zustand/middleware';
import { asyncStorageEngine, openSqliteEngine, type StorageEngine } from './storageEngine';
import { copyAll, migrateToSqlite, type MigrationReport } from './storageMigration';

// Har bir bo'lim o'z kaliti bilan saqlanadi, aralashib ketmaydi
export const STORAGE_KEYS = {
  schedule: 'pso.schedule',
  study: 'pso.study',
  finance: 'pso.finance',
  documents: 'pso.documents',
  chat: 'pso.chat',
  settings: 'pso.settings',
  aiLog: 'pso.ai-log',
  planner: 'pso.planner',
  focus: 'pso.focus',
  memory: 'pso.ai-xotira',
  studyDocs: 'pso.oquv-hujjatlar',
  quizzes: 'pso.testlar',
  flashcards: 'pso.kartochkalar',
  academic: 'pso.akademik',
  examPrep: 'pso.imtihon-tayyorlov',
  privacy: 'pso.maxfiylik',
  productivity: 'pso.samaradorlik',
  learningPaths: 'pso.yol-xaritalari',
  lectures: 'pso.maruzalar',
  life: 'pso.hayot',
  health: 'pso.salomatlik',
  hero: 'pso.hero',
} as const;

export const RESCUE_PREFIX = 'pso.xavfsiz-nusxa.';
const ENGINE_OVERRIDE = 'engine.override'; // 'async' — foydalanuvchi eski omborga qaytgan

// ---------- Dvigatelni tanlash (bir marta) ----------

export type EngineInfo = { engine: StorageEngine; migration: MigrationReport | null; error?: string };
let enginePromise: Promise<EngineInfo> | null = null;

async function saveMigrationBackup(json: string): Promise<string> {
  const dir = new Directory(Paths.document, 'zaxira');
  if (!dir.exists) dir.create({ intermediates: true });
  const f = new File(dir, `migratsiya-oldidan-${Date.now()}.json`);
  f.create();
  f.write(json);
  if (!f.exists || (f.size ?? 0) < json.length) throw new Error('fayl yozilmadi');
  return f.uri;
}

async function selectEngine(): Promise<EngineInfo> {
  if (Platform.OS === 'web') return { engine: asyncStorageEngine, migration: null };
  let sqlite: StorageEngine;
  try {
    sqlite = await openSqliteEngine();
  } catch (e) {
    return { engine: asyncStorageEngine, migration: null, error: `SQLite ochilmadi: ${String(e)}` };
  }
  if ((await sqlite.getMeta!(ENGINE_OVERRIDE)) === 'async') return { engine: asyncStorageEngine, migration: null };
  const migration = await migrateToSqlite({ from: asyncStorageEngine, to: sqlite as Parameters<typeof migrateToSqlite>[0]['to'], saveBackup: saveMigrationBackup });
  // Migratsiya muvaffaqiyatsiz bo'lsa — eski omborda qolamiz (ma'lumot joyida), keyingi safar yana uriniladi
  return migration.status === 'failed' ? { engine: asyncStorageEngine, migration, error: migration.reason } : { engine: sqlite, migration };
}

export function getEngineInfo(): Promise<EngineInfo> {
  enginePromise ??= selectEngine();
  return enginePromise;
}
const engine = async () => (await getEngineInfo()).engine;

// Testlar uchun: dvigatelni almashtirish
export function __setEngineForTests(e: StorageEngine | null) {
  enginePromise = e ? Promise.resolve({ engine: e, migration: null }) : null;
  pending.clear();
}

// ---------- Oddiy kalit-qiymat (darhol yoziladi) ----------

export const kv = {
  getItem: async (key: string) => (pending.has(key) ? pending.get(key)! : (await engine()).getItem(key)),
  setItem: async (key: string, value: string) => (await engine()).setItem(key, value),
  removeItem: async (key: string) => {
    pending.delete(key);
    await (await engine()).removeItem(key);
  },
  getAllKeys: async () => [...new Set([...(await (await engine()).getAllKeys()), ...pending.keys()])],
};

// ---------- Kechiktirilgan yozish (store'lar uchun) ----------

const WRITE_DELAY = 400;
const pending = new Map<string, string>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

async function flushKey(key: string) {
  clearTimeout(timers.get(key));
  timers.delete(key);
  const value = pending.get(key);
  if (value === undefined) return;
  await (await engine()).setItem(key, value);
  if (pending.get(key) === value) pending.delete(key); // shu orada yangisi kelmagan bo'lsa
}

export async function flushPendingWrites(): Promise<void> {
  await Promise.all([...pending.keys()].map(flushKey));
}

// Ilova fonga o'tganda — kutilayotgan yozuvlar darhol saqlanadi
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => {
    if (s !== 'active') void flushPendingWrites();
  });
} else if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => void flushPendingWrites());
}

// Buzilgan yoki o'qib bo'lmaydigan ma'lumotni alohida kalitga ko'chirib qo'yadi
export async function rescueRawValue(key: string, raw: string, reason: string): Promise<void> {
  try {
    await kv.setItem(`${RESCUE_PREFIX}${key}.${Date.now()}`, JSON.stringify({ reason, raw }));
  } catch {
    // xotira to'lgan bo'lsa ham ilova yiqilmasin
  }
}

export const appStorage: PersistStorage<unknown> = {
  getItem: async (name) => {
    const raw = await kv.getItem(name);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as StorageValue<unknown>;
    } catch {
      // Buzilgan JSON: asl matnni saqlab qo'yamiz, ilova esa bo'sh holatdan boshlaydi
      await rescueRawValue(name, raw, 'JSON o‘qilmadi');
      return null;
    }
  },
  setItem: async (name, value) => {
    pending.set(name, JSON.stringify(value));
    clearTimeout(timers.get(name));
    timers.set(name, setTimeout(() => void flushKey(name).catch(() => undefined), WRITE_DELAY));
  },
  removeItem: async (name) => {
    clearTimeout(timers.get(name));
    await kv.removeItem(name);
  },
};

// Saqlab qo'yilgan xavfsiz nusxalar soni (Sozlamalarda ko'rsatish uchun)
export async function listRescuedKeys(): Promise<string[]> {
  return (await kv.getAllKeys()).filter((k) => k.startsWith(RESCUE_PREFIX));
}

// ---------- Diagnostika va orqaga qaytish ----------

export async function storageStats(): Promise<{ engine: string; keys: number; bytes: number; migratedAt: string | null; error?: string }> {
  const info = await getEngineInfo();
  await flushPendingWrites();
  let bytes = 0;
  const keys = (await info.engine.getAllKeys()).filter((k) => k.startsWith('pso.'));
  for (const k of keys) bytes += (await info.engine.getItem(k))?.length ?? 0;
  const migratedAt = info.migration?.status === 'already' ? info.migration.at : info.migration?.status === 'done' ? new Date().toISOString() : null;
  return { engine: info.engine.name, keys: keys.length, bytes, migratedAt, error: info.error };
}

// Favqulodda: SQLite'dagi JORIY ma'lumotni AsyncStorage'ga ko'chirib, eski omborga qaytish.
// Ilovani qayta ishga tushirish kerak bo'ladi.
export async function rollbackToAsyncStorage(): Promise<number> {
  const info = await getEngineInfo();
  if (info.engine.name !== 'sqlite') return 0;
  await flushPendingWrites();
  const n = await copyAll(info.engine, asyncStorageEngine);
  await info.engine.setMeta!(ENGINE_OVERRIDE, 'async');
  return n;
}
