// ZAXIRA NUSXA (BACKUP) VA TIKLASH (RESTORE)
//
//  • createBackup()      — barcha bo'limlar (darslar, vazifalar, moliya, konspektlar, AI suhbatlari...)
//  • exportBackupFile()  — ZIP fayl: ma'lumot + biriktirilgan PDF/rasmlar; ixtiyoriy PAROL bilan shifrlash
//  • pickBackupFile() → openBackup() — faylni o'qish va QAT'IY tekshirish (tiklashdan oldin)
//  • restoreBackup()     — tiklash (oldin joriy holatning avtomatik nusxasi olinadi)
//  • saveAutoSnapshot()  — ommaviy o'chirish va tiklashdan OLDIN avtomatik nusxa
//
// API kalitlari zaxiraga HECH QACHON kirmaydi: ular himoyalangan omborda (SecureStore) va
// zaxiraga faqat ro'yxatdagi bo'limlar olinadi. Format tafsilotlari — backupFormat.ts.

import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { useActionLogStore } from '@/features/ai/actionLog';
import { useMemoryStore } from '@/features/ai/memory';
import { useChatStore } from '@/features/ai/store';
import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { useFocusStore } from '@/features/focus/store';
import { usePlannerStore } from '@/features/planner/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useSettingsStore } from '@/features/settings/store';
import { useAcademicStore, useCardsStore, useExamPrepStore, useQuizStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { useStudyStore } from '@/features/study/store';
import { buildManifest, encrypt, FILE_DIRS, hashHex, isEncrypted, packZip, parseBackup, relinkFileUris, summarize, validateManifest, type FileEntry, type Manifest, type ParsedBackup } from './backupFormat';
import { todayISO } from './dates';
import { useLearningPathStore } from '@/features/learningPath/store';
import { useHealthStore, useLifeStore } from '@/features/lifeos/store';
import { usePrivacyStore } from '@/features/privacy/store';
import { useLectureStore } from '@/features/recorder/store';
import { useProductivityStore } from '@/features/productivity/store';
import { flushPendingWrites, kv, STORAGE_KEYS } from './storage';

// Zaxiraga kiradigan bo'limlar (faqat shular — ro'yxatdan tashqari hech narsa olinmaydi)
const SECTIONS = {
  schedule: useScheduleStore,
  study: useStudyStore,
  finance: useFinanceStore,
  documents: useDocumentsStore,
  settings: useSettingsStore,
  planner: usePlannerStore,
  focus: useFocusStore,
  chat: useChatStore, // AI suhbatlari
  aiLog: useActionLogStore, // AI amallari tarixi
  memory: useMemoryStore, // AI xotirasi
  studyDocs: useStudyDocsStore,
  quizzes: useQuizStore,
  flashcards: useCardsStore,
  academic: useAcademicStore,
  examPrep: useExamPrepStore,
  privacy: usePrivacyStore, // AI ruxsat darajalari va so'rovlar jurnali (3.0)
  productivity: useProductivityStore, // maqsadlar, odatlar, kunlik hisobot sozlamalari (3.0)
  learningPaths: useLearningPathStore, // o'quv yo'l xaritalari (3.0)
  lectures: useLectureStore, // ma'ruza yozuvlari (audio fayllar — files/audio)
  life: useLifeStore, // Life OS
  health: useHealthStore, // sport, suv, uyqu (faqat zaxirada, AI'ga emas)
} as const;

type SectionKey = keyof typeof SECTIONS;
const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];
const AUTO_SNAPSHOT_KEY = 'pso.avto-zaxira';
const MAX_FILES_BYTES = 150 * 1024 * 1024; // fayllar jami 150 MB dan oshsa — fayllarsiz zaxira taklif qilinadi

export { BACKUP_FORMAT } from './backupFormat';
export type BackupFile = Manifest;

// Har bo'limning ilovadagi joriy versiyasi (zaxira yangiroq bo'lsa — rad etiladi)
const knownSections = (): Record<string, number> =>
  Object.fromEntries(SECTION_KEYS.map((k) => [k, SECTIONS[k].persist.getOptions().version ?? 0]));

export async function createBackup(reason?: string, files: FileEntry[] = []): Promise<Manifest> {
  await flushPendingWrites();
  const sections: Manifest['sections'] = {};
  for (const key of SECTION_KEYS) {
    const raw = await kv.getItem(STORAGE_KEYS[key]);
    if (!raw) continue;
    try {
      sections[key] = JSON.parse(raw);
    } catch {
      // buzilgan bo'lim o'tkazib yuboriladi (u storage.ts da alohida saqlangan)
    }
  }
  return buildManifest(sections, { reason, appVersion: Constants.expoConfig?.version, files });
}

export function validateBackup(data: unknown): string | null {
  return validateManifest(data as Manifest, knownSections());
}

// ---------- Fayllar (PDF, rasm, ajratilgan matnlar) ----------

async function collectFiles(): Promise<{ files: Map<string, Uint8Array>; entries: FileEntry[]; skipped: boolean }> {
  const files = new Map<string, Uint8Array>();
  const entries: FileEntry[] = [];
  if (Platform.OS === 'web') return { files, entries, skipped: false };
  let total = 0;
  for (const dir of FILE_DIRS) {
    const d = new Directory(Paths.document, dir);
    if (!d.exists) continue;
    for (const item of d.list()) {
      if (!(item instanceof File)) continue;
      total += item.size ?? 0;
      if (total > MAX_FILES_BYTES) return { files: new Map(), entries: [], skipped: true };
      const bytes = await item.bytes();
      const path = `files/${dir}/${item.name}`;
      files.set(path, bytes);
      entries.push({ path, size: bytes.length, sha256: hashHex(bytes) });
    }
  }
  return { files, entries, skipped: false };
}

// ---------- Eksport ----------

export type ExportOptions = { password?: string; includeFiles?: boolean };

export async function exportBackupFile({ password, includeFiles = true }: ExportOptions = {}): Promise<{ filesSkipped: boolean; size: number }> {
  const collected = includeFiles ? await collectFiles() : { files: new Map<string, Uint8Array>(), entries: [], skipped: false };
  const manifest = await createBackup('Qo‘lda eksport', collected.entries);
  let bytes = packZip(manifest, collected.files);
  if (password) bytes = await encrypt(bytes, password, (n) => Crypto.getRandomBytes(n));
  const fileName = `PersonalStudyOS-zaxira-${todayISO()}${password ? '.psobackup' : '.zip'}`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/octet-stream' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    return { filesSkipped: collected.skipped, size: bytes.length };
  }
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(bytes);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu qurilmada ulashish imkoni yo‘q');
  await Sharing.shareAsync(file.uri, { mimeType: password ? 'application/octet-stream' : 'application/zip', dialogTitle: 'Zaxira nusxani saqlash' });
  return { filesSkipped: collected.skipped, size: bytes.length };
}

// ---------- Import (tekshirish bilan) ----------

export type PickedBackup = { bytes: Uint8Array; encrypted: boolean; name: string };

export async function pickBackupFile(): Promise<PickedBackup | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  // Brauzerda — tanlangan File obyektining o'zidan (URL orqali emas), telefonda — fayl tizimidan
  const bytes =
    Platform.OS === 'web'
      ? new Uint8Array(await (asset.file ? asset.file.arrayBuffer() : (await fetch(asset.uri)).arrayBuffer()))
      : await new File(asset.uri).bytes();
  return { bytes, encrypted: isEncrypted(bytes), name: asset.name };
}

// Tiklashdan OLDIN to'liq tekshiruv: format, versiya, nazorat summasi, fayllar, parol
export function openBackup(bytes: Uint8Array, password?: string): Promise<ParsedBackup> {
  return parseBackup(bytes, { password, knownSections: knownSections() });
}

// ---------- Tiklash ----------

export async function restoreBackup(backup: Manifest | ParsedBackup, { snapshot = true } = {}): Promise<void> {
  const parsed: ParsedBackup = 'manifest' in backup ? backup : { manifest: backup, files: new Map(), encrypted: false };
  const problem = validateManifest(parsed.manifest, knownSections(), parsed.files);
  if (problem) throw new Error(problem);
  if (snapshot) await saveAutoSnapshot('Tiklashdan oldingi holat');

  // 1. Fayllar (avval — ma'lumotdagi havolalar ularga ishora qiladi)
  if (Platform.OS !== 'web') {
    for (const [path, bytes] of parsed.files) {
      const [, dir, name] = path.split('/');
      const d = new Directory(Paths.document, dir);
      if (!d.exists) d.create({ intermediates: true });
      const f = new File(d, name);
      if (f.exists) f.delete();
      f.create();
      f.write(bytes);
    }
  }
  // 2. Bo'limlar — store'lar qayta o'qiydi (eski versiya bo'lsa, migratsiyalar avtomatik)
  await flushPendingWrites();
  for (const key of SECTION_KEYS) {
    const section = parsed.manifest.sections[key];
    if (!section) continue;
    const docUri = Platform.OS === 'web' ? undefined : Paths.document?.uri;
    const json = docUri ? relinkFileUris(JSON.stringify(section), docUri) : JSON.stringify(section);
    await kv.setItem(STORAGE_KEYS[key], json);
    await SECTIONS[key].persist.rehydrate();
  }
}

// ---------- Avtomatik zaxira (faqat ma'lumot, fayllarsiz) ----------

export async function saveAutoSnapshot(reason: string): Promise<void> {
  const backup = await createBackup(reason);
  await kv.setItem(AUTO_SNAPSHOT_KEY, JSON.stringify(backup));
}

export async function getAutoSnapshot(): Promise<Manifest | null> {
  const raw = await kv.getItem(AUTO_SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    return validateBackup(data) ? null : (data as Manifest);
  } catch {
    return null;
  }
}

export const describeBackup = summarize;
