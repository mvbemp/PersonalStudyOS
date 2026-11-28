// FAYLLAR BILAN ISHLASH — tanlash, ilova papkasiga nusxalash, ochish, o'chirish.
//
// Nega nusxalaymiz? Tanlangan fayl vaqtinchalik joyda bo'ladi va tizim uni
// istalgan payt o'chirib yuborishi mumkin. Shuning uchun uni ilovaning doimiy
// "Documents/hujjatlar" papkasiga ko'chirib olamiz.
//
// Eslatma: brauzerda (web) fayl tizimi yo'q — bu funksiyalar faqat telefonda ishlaydi.

import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { createId } from '@/lib/id';
import type { StoredFile } from './types';

export const filesSupported = Platform.OS !== 'web';

function getFolder(): Directory {
  const folder = new Directory(Paths.document, 'hujjatlar');
  if (!folder.exists) folder.create({ intermediates: true });
  return folder;
}

// Fayl tanlash oynasini ochadi va tanlangan fayllarni ilovaga saqlaydi.
// Foydalanuvchi bekor qilsa — bo'sh ro'yxat qaytadi.
export async function pickAndStoreFiles(): Promise<StoredFile[]> {
  const result = await DocumentPicker.getDocumentAsync({
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return [];

  const folder = getFolder();
  const stored: StoredFile[] = [];

  for (const asset of result.assets) {
    const id = createId();
    // Nomi bir xil fayllar bir-birini bosib ketmasligi uchun oldiga id qo'shamiz
    const safeName = asset.name.replace(/[\\/:*?"<>|]/g, '_');
    const target = new File(folder, `${id}_${safeName}`);
    await new File(asset.uri).copy(target);

    stored.push({
      id,
      name: asset.name,
      uri: target.uri,
      size: asset.size ?? target.size ?? 0,
      mimeType: asset.mimeType ?? null,
      addedAt: Date.now(),
    });
  }
  return stored;
}

// Faylni ochish: tizimning "Ulashish / Ochish" oynasi chiqadi
// (u yerdan PDF ko'ruvchi, Telegram va h.k. tanlanadi)
export async function openStoredFile(file: StoredFile): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Bu qurilmada fayl ochish imkoni yo‘q');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: file.mimeType ?? undefined,
    dialogTitle: file.name,
  });
}

export function deleteStoredFile(file: StoredFile): void {
  const f = new File(file.uri);
  if (f.exists) f.delete();
}

// Fayl hali ham telefonda bormi? (masalan, ilova qayta o'rnatilgandan keyin yo'qolgan bo'lishi mumkin)
export function storedFileExists(file: StoredFile): boolean {
  if (!filesSupported) return false;
  return new File(file.uri).exists;
}

// 1536000 → "1.5 MB"
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Fayl turiga qarab ikonka
export function fileIcon(name: string): 'document-text-outline' | 'image-outline' | 'easel-outline' | 'grid-outline' | 'document-outline' {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['jpg', 'jpeg', 'png', 'heic', 'gif', 'webp'].includes(ext)) return 'image-outline';
  if (['ppt', 'pptx', 'key'].includes(ext)) return 'easel-outline';
  if (['xls', 'xlsx', 'csv', 'numbers'].includes(ext)) return 'grid-outline';
  if (['pdf', 'doc', 'docx', 'txt', 'rtf', 'pages'].includes(ext)) return 'document-text-outline';
  return 'document-outline';
}
