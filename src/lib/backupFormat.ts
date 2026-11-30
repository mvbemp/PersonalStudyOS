// ZAXIRA FAYLI FORMATI (ekransiz, telefon/fayl tizimisiz — to'liq testlanadi).
//
//  Oddiy zaxira   → ZIP: manifest.json (bo'limlar + nazorat summasi) + files/... (PDF, rasm, matnlar)
//  Shifrlangan    → "PSOENC1\n" + sarlavha (JSON) + "\n" + AES-256-GCM shifrlangan ZIP.
//                   Kalit paroldan PBKDF2-SHA256 (120 000 marta) bilan olinadi; tuz (salt) va nonce tasodifiy.
//  Eski (format 1) → .json — tiklash hali ham ishlaydi.
//
// Xavfsizlik: API kalitlari hech qachon kirmaydi (faqat ruxsat etilgan bo'limlar), fayl yo'llari
// faqat ruxsat etilgan papkalar ichida (".." — "zip-slip" hujumi rad etiladi), nazorat summalari tekshiriladi.

import { gcm } from '@noble/ciphers/aes.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';
import { strFromU8, unzipSync, zipSync, type Zippable } from 'fflate';

export const BACKUP_FORMAT = 2;
export const BACKUP_APP = 'PersonalStudyOS';
export const FILE_DIRS = ['hujjatlar', 'chat-rasmlar', 'oquv-matn', 'audio', 'skan'] as const;
export const KDF_ITERATIONS = 120_000;
const MAGIC = 'PSOENC1\n';
const SAFE_PATH = new RegExp(`^files/(${FILE_DIRS.join('|')})/[^/\\\\]+$`);
const FORBIDDEN_TEXT = /pso\.geminiApiKey|x-goog-api-key/; // maxfiy kalit izlari

export type Section = { version: number; state: unknown };
export type FileEntry = { path: string; size: number; sha256: string };
export type Manifest = {
  app: typeof BACKUP_APP;
  format: number;
  createdAt: string;
  reason?: string;
  appVersion?: string;
  sections: Record<string, Section>;
  checksum?: string; // sha256(JSON.stringify(sections))
  files?: FileEntry[];
};
export type ParsedBackup = { manifest: Manifest; files: Map<string, Uint8Array>; encrypted: boolean };

export const hashHex = (b: Uint8Array | string) => bytesToHex(sha256(typeof b === 'string' ? utf8ToBytes(b) : b));

// ---------- base64 (sarlavha uchun kichik yordamchi) ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
  }
  return out;
}
export function fromBase64(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n = (B64.indexOf(clean[i]) << 18) | (B64.indexOf(clean[i + 1]) << 12) | ((B64.indexOf(clean[i + 2]) & 63) << 6) | (B64.indexOf(clean[i + 3]) & 63);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

// ---------- Yaratish ----------

export function buildManifest(sections: Record<string, Section>, opts: { reason?: string; appVersion?: string; files?: FileEntry[]; now?: Date } = {}): Manifest {
  const json = JSON.stringify(sections);
  if (FORBIDDEN_TEXT.test(json)) throw new Error('Zaxirada maxfiy kalit izi topildi — eksport to‘xtatildi.');
  return { app: BACKUP_APP, format: BACKUP_FORMAT, createdAt: (opts.now ?? new Date()).toISOString(), reason: opts.reason, appVersion: opts.appVersion, sections, checksum: hashHex(json), files: opts.files ?? [] };
}

export function packZip(manifest: Manifest, files: Map<string, Uint8Array>): Uint8Array {
  const zip: Zippable = { 'manifest.json': [utf8ToBytes(JSON.stringify(manifest)), { level: 6 }] };
  for (const [path, bytes] of files) zip[path] = [bytes, { level: 0 }]; // PDF/JPEG allaqachon siqilgan
  return zipSync(zip);
}

export async function encrypt(data: Uint8Array, password: string, random: (n: number) => Uint8Array, iterations = KDF_ITERATIONS): Promise<Uint8Array> {
  if (password.length < 8) throw new Error('Parol kamida 8 belgi bo‘lsin.');
  const salt = random(16);
  const nonce = random(12);
  const key = await pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: iterations, dkLen: 32 });
  const header = utf8ToBytes(`${MAGIC}${JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: iterations, salt: toBase64(salt), nonce: toBase64(nonce), cipher: 'AES-256-GCM' })}\n`);
  const sealed = gcm(key, nonce, header).encrypt(data); // sarlavha ham himoyalangan (AAD)
  const out = new Uint8Array(header.length + sealed.length);
  out.set(header);
  out.set(sealed, header.length);
  return out;
}

export const isEncrypted = (bytes: Uint8Array) => strFromU8(bytes.slice(0, MAGIC.length)) === MAGIC;

async function decrypt(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const end = bytes.indexOf(10, MAGIC.length); // sarlavha oxiri "\n"
  if (end < 0) throw new Error('Shifrlangan fayl buzilgan.');
  const headerBytes = bytes.slice(0, end + 1);
  let h: { v: number; iter: number; salt: string; nonce: string };
  try {
    h = JSON.parse(strFromU8(headerBytes.slice(MAGIC.length, end)));
  } catch {
    throw new Error('Shifrlangan fayl buzilgan.');
  }
  if (h.v !== 1 || !Number.isInteger(h.iter) || h.iter < 10_000 || h.iter > 5_000_000) throw new Error('Noma’lum shifrlash formati.');
  const key = await pbkdf2Async(sha256, utf8ToBytes(password), fromBase64(h.salt), { c: h.iter, dkLen: 32 });
  try {
    return gcm(key, fromBase64(h.nonce), headerBytes).decrypt(bytes.slice(end + 1));
  } catch {
    throw new Error('Parol noto‘g‘ri yoki fayl buzilgan.');
  }
}

// ---------- O'qish va TEKSHIRISH ----------

export type ParseOptions = { password?: string; knownSections: Record<string, number> }; // bo'lim → ilovadagi joriy versiya

export async function parseBackup(bytes: Uint8Array, opts: ParseOptions): Promise<ParsedBackup> {
  let encrypted = false;
  let data = bytes;
  if (isEncrypted(bytes)) {
    if (!opts.password) throw new Error('PAROL_KERAK');
    data = await decrypt(bytes, opts.password);
    encrypted = true;
  }
  // ZIP ("PK") yoki eski JSON
  let manifest: Manifest;
  const files = new Map<string, Uint8Array>();
  if (data[0] === 0x50 && data[1] === 0x4b) {
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(data);
    } catch {
      throw new Error('Zaxira arxivi buzilgan.');
    }
    if (!entries['manifest.json']) throw new Error('Bu fayl Personal Study OS zaxirasi emas.');
    try {
      manifest = JSON.parse(strFromU8(entries['manifest.json']));
    } catch {
      throw new Error('Zaxira ma’lumoti buzilgan.');
    }
    for (const [path, b] of Object.entries(entries)) {
      if (path === 'manifest.json' || path.endsWith('/')) continue;
      if (!SAFE_PATH.test(path)) throw new Error(`Ruxsat etilmagan fayl yo‘li: ${path}`);
      files.set(path, b);
    }
  } else {
    try {
      manifest = JSON.parse(strFromU8(data));
    } catch {
      throw new Error('Faylni o‘qib bo‘lmadi: bu Personal Study OS zaxirasi emas.');
    }
  }
  const problem = validateManifest(manifest, opts.knownSections, files);
  if (problem) throw new Error(problem);
  return { manifest, files, encrypted };
}

export function validateManifest(m: Manifest, known: Record<string, number>, files: Map<string, Uint8Array> = new Map()): string | null {
  if (!m || typeof m !== 'object' || m.app !== BACKUP_APP) return 'Bu fayl Personal Study OS zaxirasi emas.';
  if (typeof m.format !== 'number' || m.format > BACKUP_FORMAT) return 'Zaxira ilovaning yangiroq versiyasida yaratilgan. Avval ilovani yangilang.';
  if (!m.sections || typeof m.sections !== 'object') return 'Zaxira faylida ma’lumot yo‘q.';
  if (m.format >= 2 && m.checksum !== hashHex(JSON.stringify(m.sections))) return 'Zaxira ma’lumoti o‘zgartirilgan yoki buzilgan (nazorat summasi mos emas).';
  if (FORBIDDEN_TEXT.test(JSON.stringify(m.sections))) return 'Zaxirada ruxsat etilmagan ma’lumot bor.';
  for (const [key, value] of Object.entries(m.sections)) {
    if (!(key in known)) continue; // noma'lum bo'lim — e'tiborsiz (tiklanmaydi)
    const v = value as Partial<Section>;
    if (typeof v?.version !== 'number' || typeof v.state !== 'object' || v.state === null) return `"${key}" bo‘limi buzilgan.`;
    if (v.version > known[key]) return `"${key}" bo‘limi ilovaning yangiroq versiyasidan. Avval ilovani yangilang.`;
  }
  for (const f of m.files ?? []) {
    if (!SAFE_PATH.test(f.path)) return `Ruxsat etilmagan fayl yo‘li: ${f.path}`;
    const b = files.get(f.path);
    if (!b) return `Zaxirada fayl yetishmaydi: ${f.path.split('/').pop()}`;
    if (b.length !== f.size || hashHex(b) !== f.sha256) return `Fayl buzilgan: ${f.path.split('/').pop()}`;
  }
  return null;
}

// Yangi telefonda papka manzili boshqacha — fayl havolalarini joriy Documents papkasiga moslash
export function relinkFileUris(json: string, documentDirUri: string): string {
  const base = documentDirUri.endsWith('/') ? documentDirUri : `${documentDirUri}/`;
  return json.replace(new RegExp(`file:\\/\\/[^"]*?\\/(${FILE_DIRS.join('|')})\\/`, 'g'), (_m, dir: string) => `${base}${dir}/`);
}

export function summarize(m: Manifest): string {
  const count = (key: string, field: string) => {
    const state = m.sections[key]?.state as Record<string, unknown> | undefined;
    const v = state?.[field];
    return Array.isArray(v) ? v.length : 0;
  };
  const d = new Date(m.createdAt);
  return [
    `Sana: ${d.toLocaleDateString()} ${d.toTimeString().slice(0, 5)}`,
    `Darslar: ${count('schedule', 'lessons')}`,
    `Vazifalar: ${count('study', 'tasks')}`,
    `Moliya yozuvlari: ${count('finance', 'transactions')}`,
    `Konspektlar: ${count('documents', 'notes')}`,
    `AI suhbatlari: ${count('chat', 'conversations')}`,
    `Kartochkalar: ${count('flashcards', 'cards')}`,
    `Biriktirilgan fayllar: ${m.files?.length ?? 0}`,
  ].join('\n');
}
