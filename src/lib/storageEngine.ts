// SAQLASH DVIGATELLARI — "kalit → matn" ombori uchun yagona interfeys.
//
//  • sqlite       — telefonda asosiy ombor (expo-sqlite, Expo Go'da bor). AsyncStorage'ning
//                   Android'dagi ~6 MB chegarasi yo'q, yozuvlar tranzaksiyada.
//  • asyncstorage — brauzerda (sinov uchun) va SQLite ochilmasa — zaxira yo'l.
//
// SQLite jadvali Supabase bilan kelajakdagi sinxronizatsiyaga tayyor: har yozuvda
// updated_at (vaqt) va rev (o'zgarish raqami), o'chirilganlar uchun "tombstone" jadvali.

import AsyncStorage from '@react-native-async-storage/async-storage';

export type StorageEngine = {
  name: 'sqlite' | 'asyncstorage' | 'xotira';
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<string[]>;
  // Sinxronizatsiya uchun (faqat sqlite): ma'lum vaqtdan keyingi o'zgarishlar
  changesSince?(since: number): Promise<{ key: string; updatedAt: number; rev: number; deleted: boolean }[]>;
  getMeta?(key: string): Promise<string | null>;
  setMeta?(key: string, value: string): Promise<void>;
};

export const asyncStorageEngine: StorageEngine = {
  name: 'asyncstorage',
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
  getAllKeys: async () => [...(await AsyncStorage.getAllKeys())],
};

// Testlar uchun: oddiy xotiradagi dvigatel
export type MetaEngine = StorageEngine & Required<Pick<StorageEngine, 'getMeta' | 'setMeta'>>;

export function memoryEngine(initial: Record<string, string> = {}): MetaEngine & { data: Map<string, string>; meta: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  const meta = new Map<string, string>();
  return {
    name: 'xotira',
    data,
    meta,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
    removeItem: async (k) => void data.delete(k),
    getAllKeys: async () => [...data.keys()],
    getMeta: async (k) => meta.get(k) ?? null,
    setMeta: async (k, v) => void meta.set(k, v),
  };
}

const SCHEMA = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS kv (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  rev INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS kv_deleted (
  key TEXT PRIMARY KEY NOT NULL,
  deleted_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);`;

export const DB_NAME = 'personal-study-os.db';

// SQLite dvigatelini ochadi. Ochib bo'lmasa (masalan, test muhitida) — xato tashlaydi.
export async function openSqliteEngine(): Promise<StorageEngine> {
  const SQLite = await import('expo-sqlite');
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(SCHEMA);
  return {
    name: 'sqlite',
    getItem: async (key) => (await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]))?.value ?? null,
    setItem: async (key, value) => {
      const now = Date.now();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          'INSERT INTO kv (key, value, updated_at, rev) VALUES (?, ?, ?, 1) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, rev = kv.rev + 1',
          [key, value, now],
        );
        await db.runAsync('DELETE FROM kv_deleted WHERE key = ?', [key]);
      });
    },
    removeItem: async (key) => {
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM kv WHERE key = ?', [key]);
        await db.runAsync('INSERT OR REPLACE INTO kv_deleted (key, deleted_at) VALUES (?, ?)', [key, Date.now()]);
      });
    },
    getAllKeys: async () => (await db.getAllAsync<{ key: string }>('SELECT key FROM kv')).map((r) => r.key),
    changesSince: async (since) => {
      const changed = await db.getAllAsync<{ key: string; updated_at: number; rev: number }>('SELECT key, updated_at, rev FROM kv WHERE updated_at > ?', [since]);
      const deleted = await db.getAllAsync<{ key: string; deleted_at: number }>('SELECT key, deleted_at FROM kv_deleted WHERE deleted_at > ?', [since]);
      return [...changed.map((r) => ({ key: r.key, updatedAt: r.updated_at, rev: r.rev, deleted: false })), ...deleted.map((r) => ({ key: r.key, updatedAt: r.deleted_at, rev: 0, deleted: true }))];
    },
    getMeta: async (key) => (await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]))?.value ?? null,
    setMeta: async (key, value) => {
      await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, value]);
    },
  };
}
