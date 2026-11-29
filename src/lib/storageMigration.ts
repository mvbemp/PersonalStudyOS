// ASYNCSTORAGE → SQLITE MIGRATSIYASI (xavfsiz, bosqichma-bosqich)
//
//  1. Avval ZAXIRA: barcha "pso.*" yozuvlari bitta faylga saqlanadi. Zaxira saqlanmasa — migratsiya YO'Q.
//  2. Har bir yozuv SQLite'ga NUSXALANADI va darhol qayta o'qib solishtiriladi (belgima-belgi).
//  3. Bitta farq ham chiqsa — SQLite'ga yozilganlar o'chiriladi, ilova AsyncStorage'da qolaveradi.
//  4. Hammasi to'g'ri bo'lsa — "bajarildi" belgisi qo'yiladi. ASL MA'LUMOT AsyncStorage'da O'CHIRILMAYDI
//     (orqaga qaytish uchun). Keyingi ishga tushishlarda migratsiya qayta bajarilmaydi.

import type { MetaEngine, StorageEngine } from './storageEngine';

export const MIGRATION_FLAG = 'migration.asyncstorage_to_sqlite.v1';
export const SECRET_KEYS = new Set(['pso.geminiApiKey']); // maxfiy kalitlar hech qachon ko'chirilmaydi/zaxiralanmaydi

export type MigrationReport =
  | { status: 'already'; at: string }
  | { status: 'done'; keys: number; bytes: number; backupPath: string }
  | { status: 'empty' }
  | { status: 'failed'; reason: string };

type Deps = {
  from: StorageEngine;
  to: MetaEngine;
  saveBackup: (json: string) => Promise<string>; // zaxira faylini yozadi, manzilini qaytaradi
  now?: () => number;
};

export async function migrateToSqlite({ from, to, saveBackup, now = Date.now }: Deps): Promise<MigrationReport> {
  const done = await to.getMeta(MIGRATION_FLAG);
  if (done) return { status: 'already', at: done };

  const keys = (await from.getAllKeys()).filter((k) => k.startsWith('pso.') && !SECRET_KEYS.has(k)).sort();
  if (keys.length === 0) {
    await to.setMeta(MIGRATION_FLAG, new Date(now()).toISOString()); // yangi o'rnatish — ko'chiradigan narsa yo'q
    return { status: 'empty' };
  }

  // 1. Zaxira
  const snapshot: Record<string, string> = {};
  for (const k of keys) {
    const v = await from.getItem(k);
    if (v !== null) snapshot[k] = v;
  }
  let backupPath: string;
  try {
    backupPath = await saveBackup(JSON.stringify({ app: 'PersonalStudyOS', kind: 'migratsiya-oldidan', createdAt: new Date(now()).toISOString(), data: snapshot }));
  } catch (e) {
    await to.setMeta('migration.last_error', `zaxira: ${String(e)}`);
    return { status: 'failed', reason: 'Zaxira nusxani saqlab bo‘lmadi — migratsiya bajarilmadi.' };
  }

  // 2–3. Nusxalash va tekshirish
  const copied: string[] = [];
  let bytes = 0;
  try {
    for (const [k, v] of Object.entries(snapshot)) {
      await to.setItem(k, v);
      copied.push(k);
      const back = await to.getItem(k);
      if (back !== v) throw new Error(`"${k}" tekshiruvdan o‘tmadi`);
      bytes += v.length;
    }
  } catch (e) {
    for (const k of copied) await to.removeItem(k).catch(() => undefined);
    const reason = e instanceof Error ? e.message : String(e);
    await to.setMeta('migration.last_error', reason);
    return { status: 'failed', reason };
  }

  // 4. Belgi
  await to.setMeta(MIGRATION_FLAG, new Date(now()).toISOString());
  await to.setMeta('migration.keys', String(copied.length));
  await to.setMeta('migration.backup', backupPath);
  return { status: 'done', keys: copied.length, bytes, backupPath };
}

// Orqaga qaytish: SQLite'dagi joriy ma'lumotni AsyncStorage'ga ko'chiradi (yangi yozuvlar ham saqlanadi)
export async function copyAll(from: StorageEngine, to: StorageEngine): Promise<number> {
  let n = 0;
  for (const k of await from.getAllKeys()) {
    if (!k.startsWith('pso.') || SECRET_KEYS.has(k)) continue;
    const v = await from.getItem(k);
    if (v === null) continue;
    await to.setItem(k, v);
    if ((await to.getItem(k)) !== v) throw new Error(`"${k}" ko‘chmadi`);
    n++;
  }
  return n;
}
