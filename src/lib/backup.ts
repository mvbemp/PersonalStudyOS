// ZAXIRA NUSXA (BACKUP) — ma'lumotlar yo'qolishining oldini olish.
//
//  • createBackup()      — barcha bo'limlarni bitta obyektga yig'adi
//  • exportBackupFile()  — uni .json fayl qilib ulashadi (Telegram, Drive va h.k.)
//  • restoreBackup()     — fayldan tiklaydi (eski versiyadagi zaxira ham migratsiya orqali ishlaydi)
//  • saveAutoSnapshot()  — ommaviy o'chirishdan OLDIN avtomatik nusxa (oxirgisi saqlanadi)
//
// Eslatma: AI suhbati va biriktirilgan fayllarning o'zi (PDF, rasm) zaxiraga kirmaydi —
// faqat ular haqidagi ma'lumot. Fayllarni alohida saqlash kerak.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { useDocumentsStore } from '@/features/documents/store';
import { useFinanceStore } from '@/features/finance/store';
import { useScheduleStore } from '@/features/schedule/store';
import { useSettingsStore } from '@/features/settings/store';
import { useStudyStore } from '@/features/study/store';
import { useFocusStore } from '@/features/focus/store';
import { usePlannerStore } from '@/features/planner/store';
import { useMemoryStore } from '@/features/ai/memory';
import { useAcademicStore, useCardsStore, useExamPrepStore, useQuizStore, useStudyDocsStore } from '@/features/studyCenter/stores';
import { todayISO } from './dates';
import { STORAGE_KEYS } from './storage';

// Zaxiraga kiradigan bo'limlar va ularning store'lari
const SECTIONS = {
  schedule: useScheduleStore,
  study: useStudyStore,
  finance: useFinanceStore,
  documents: useDocumentsStore,
  settings: useSettingsStore,
  planner: usePlannerStore,
  focus: useFocusStore,
  memory: useMemoryStore, // AI xotirasi
  // AI O'quv markazi (hujjat matni fayllarda — zaxiraga kirmaydi, kerak bo'lsa qayta ajratiladi)
  studyDocs: useStudyDocsStore,
  quizzes: useQuizStore,
  flashcards: useCardsStore,
  academic: useAcademicStore,
  examPrep: useExamPrepStore,
} as const;

type SectionKey = keyof typeof SECTIONS;
const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];

export const BACKUP_FORMAT = 1;
const AUTO_SNAPSHOT_KEY = 'pso.avto-zaxira';

export type BackupFile = {
  app: 'PersonalStudyOS';
  format: number;
  createdAt: string;
  reason?: string;
  // Har bir bo'lim xotirada qanday saqlangan bo'lsa, shundayligicha: { version, state }
  sections: Partial<Record<SectionKey, { version: number; state: unknown }>>;
};

export async function createBackup(reason?: string): Promise<BackupFile> {
  const sections: BackupFile['sections'] = {};
  for (const key of SECTION_KEYS) {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS[key]);
    if (!raw) continue;
    try {
      sections[key] = JSON.parse(raw);
    } catch {
      // buzilgan bo'limni o'tkazib yuboramiz (u storage.ts da alohida saqlanadi)
    }
  }
  return { app: 'PersonalStudyOS', format: BACKUP_FORMAT, createdAt: new Date().toISOString(), reason, sections };
}

// Fayl haqiqatan ham bizning zaxiramizmi? Xato bo'lsa — o'zbekcha sabab, aks holda null
export function validateBackup(data: unknown): string | null {
  const b = data as Partial<BackupFile> | null;
  if (!b || typeof b !== 'object' || b.app !== 'PersonalStudyOS') return 'Bu fayl Personal Study OS zaxirasi emas.';
  if (typeof b.format !== 'number' || b.format > BACKUP_FORMAT) {
    return 'Zaxira ilovaning yangiroq versiyasida yaratilgan. Avval ilovani yangilang.';
  }
  if (!b.sections || typeof b.sections !== 'object') return 'Zaxira faylida ma’lumot yo‘q.';
  for (const [key, value] of Object.entries(b.sections)) {
    if (!SECTION_KEYS.includes(key as SectionKey)) continue;
    const v = value as { version?: unknown; state?: unknown };
    if (typeof v?.version !== 'number' || typeof v.state !== 'object' || v.state === null) {
      return `"${key}" bo‘limi buzilgan.`;
    }
  }
  return null;
}

// Zaxiradan tiklash. Oldin joriy holatning avtomatik nusxasi olinadi.
export async function restoreBackup(backup: BackupFile, { snapshot = true } = {}): Promise<void> {
  const problem = validateBackup(backup);
  if (problem) throw new Error(problem);
  if (snapshot) await saveAutoSnapshot('Tiklashdan oldingi holat');

  for (const key of SECTION_KEYS) {
    const section = backup.sections[key];
    if (!section) continue;
    await AsyncStorage.setItem(STORAGE_KEYS[key], JSON.stringify(section));
    // Store qayta o'qiydi — versiya eski bo'lsa, migratsiyalar avtomatik bajariladi
    await SECTIONS[key].persist.rehydrate();
  }
}

// ---------- Avtomatik zaxira ----------

export async function saveAutoSnapshot(reason: string): Promise<void> {
  const backup = await createBackup(reason);
  await AsyncStorage.setItem(AUTO_SNAPSHOT_KEY, JSON.stringify(backup));
}

export async function getAutoSnapshot(): Promise<BackupFile | null> {
  const raw = await AsyncStorage.getItem(AUTO_SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    return validateBackup(data) ? null : (data as BackupFile);
  } catch {
    return null;
  }
}

// ---------- Fayl bilan ishlash ----------

// Zaxirani .json fayl qilib ulashadi (telefonda) yoki yuklab oladi (brauzerda)
export async function exportBackupFile(): Promise<void> {
  const backup = await createBackup('Qo‘lda eksport');
  const text = JSON.stringify(backup, null, 2);
  const fileName = `PersonalStudyOS-zaxira-${todayISO()}.json`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu qurilmada ulashish imkoni yo‘q');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Zaxira nusxani saqlash' });
}

// Foydalanuvchi tanlagan .json faylni o'qiydi. Bekor qilinsa — null.
export async function pickBackupFile(): Promise<BackupFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
  if (result.canceled) return null;
  const uri = result.assets[0].uri;
  const text = Platform.OS === 'web' ? await (await fetch(uri)).text() : await new File(uri).text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Faylni o‘qib bo‘lmadi: bu JSON fayl emas.');
  }
  const problem = validateBackup(data);
  if (problem) throw new Error(problem);
  return data as BackupFile;
}

// Zaxira ichida nechta yozuv borligi (tasdiqlash oynasida ko'rsatish uchun)
export function describeBackup(b: BackupFile): string {
  const count = (key: SectionKey, field: string) => {
    const state = b.sections[key]?.state as Record<string, unknown[]> | undefined;
    return Array.isArray(state?.[field]) ? state![field].length : 0;
  };
  const date = new Date(b.createdAt);
  return [
    `Sana: ${date.toLocaleDateString()} ${date.toTimeString().slice(0, 5)}`,
    `Darslar: ${count('schedule', 'lessons')}`,
    `Vazifalar: ${count('study', 'tasks')}`,
    `Moliya yozuvlari: ${count('finance', 'transactions')}`,
    `Konspektlar: ${count('documents', 'notes')}`,
  ].join('\n');
}
