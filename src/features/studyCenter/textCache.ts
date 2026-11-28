// AJRATILGAN MATN XOTIRASI.
// Katta hujjat matni (yuzlab bet) AsyncStorage'ga sig'maydi: Android'da bitta yozuv ~2 MB,
// umumiy hajm ~6 MB bilan cheklangan. Shuning uchun har hujjat matni alohida JSON fayl
// bo'lib ilova papkasida (Documents/oquv-matn) saqlanadi. Brauzerda (faqat sinov) — AsyncStorage.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import type { DocPage } from '@/lib/textSearch';

const isWeb = Platform.OS === 'web';
const webKey = (id: string) => `pso.oquv-matn.${id}`;

function folder(): Directory {
  const d = new Directory(Paths.document, 'oquv-matn');
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

export async function savePages(docId: string, pages: DocPage[]): Promise<void> {
  const json = JSON.stringify(pages);
  if (isWeb) return AsyncStorage.setItem(webKey(docId), json);
  const f = new File(folder(), `${docId}.json`);
  if (!f.exists) f.create();
  f.write(json);
}

export async function loadPages(docId: string): Promise<DocPage[]> {
  try {
    if (isWeb) return JSON.parse((await AsyncStorage.getItem(webKey(docId))) ?? '[]');
    const f = new File(folder(), `${docId}.json`);
    return f.exists ? JSON.parse(await f.text()) : [];
  } catch {
    return [];
  }
}

export async function deletePages(docId: string): Promise<void> {
  try {
    if (isWeb) return AsyncStorage.removeItem(webKey(docId));
    const f = new File(folder(), `${docId}.json`);
    if (f.exists) f.delete();
  } catch {
    // e'tiborsiz
  }
}
