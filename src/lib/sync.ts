// SINXRONIZATSIYA ARXITEKTURASI (kelajak uchun tayyorgarlik — hozir O'CHIQ, login va backend YO'Q).
//
// Ilova "offline-first": hamma ma'lumot telefonda, internet kerak emas. Kelajakda Supabase ulanganda:
//   1. collectLocalChanges(since) — SQLite'dagi kv jadvalidan oxirgi sinxrondan keyingi o'zgarishlar
//      (updated_at, rev) va o'chirilganlar (kv_deleted) olinadi.
//   2. RemoteSync.push() — ular serverga yuboriladi; RemoteSync.pull() — boshqa qurilmalardagi o'zgarishlar olinadi.
//   3. Ziddiyat qoidasi (birinchi bosqich): bo'lim darajasida "oxirgi yozgan yutadi" (updated_at bo'yicha).
//      Keyingi bosqich: har bo'limni alohida jadvallarga ajratib, yozuv darajasida birlashtirish.
// Batafsil reja va Supabase jadval sxemasi — docs/ARCHITECTURE.md.

import { getEngineInfo } from './storage';
import { SECRET_KEYS } from './storageMigration';

export const SYNC_ENABLED = false; // foydalanuvchi roziligisiz hech qachon yoqilmaydi

export type LocalChange = { key: string; value: string | null; updatedAt: number; rev: number; deleted: boolean };

export interface RemoteSync {
  push(deviceId: string, changes: LocalChange[]): Promise<void>;
  pull(deviceId: string, since: number): Promise<LocalChange[]>;
}

// Qurilma identifikatori (ziddiyatlarni ajratish uchun) — SQLite meta jadvalida
export async function getDeviceId(): Promise<string | null> {
  const { engine } = await getEngineInfo();
  if (!engine.getMeta || !engine.setMeta) return null;
  let id = await engine.getMeta('device.id');
  if (!id) {
    id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await engine.setMeta('device.id', id);
  }
  return id;
}

export async function collectLocalChanges(since: number): Promise<LocalChange[]> {
  const { engine } = await getEngineInfo();
  if (!engine.changesSince) return [];
  const changes = await engine.changesSince(since);
  const out: LocalChange[] = [];
  for (const c of changes) {
    if (!c.key.startsWith('pso.') || SECRET_KEYS.has(c.key)) continue;
    out.push({ ...c, value: c.deleted ? null : await engine.getItem(c.key) });
  }
  return out;
}

// Ziddiyat: bo'lim darajasida — yangirog'i yutadi (teng bo'lsa — rev kattasi)
export function resolveConflict(local: LocalChange, remote: LocalChange): LocalChange {
  if (remote.updatedAt !== local.updatedAt) return remote.updatedAt > local.updatedAt ? remote : local;
  return remote.rev > local.rev ? remote : local;
}
