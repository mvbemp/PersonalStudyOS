// AUDIO FAYLLAR — yozuvni doimiy papkaga (Documents/audio) ko'chirish, o'qish, o'chirish.
// expo-audio yozuvni kesh papkasiga saqlaydi — tizim uni o'chirib yuborishi mumkin, shuning uchun ko'chiramiz.

import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

function folder(): Directory {
  const d = new Directory(Paths.document, 'audio');
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

export async function persistRecording(tempUri: string, id: string): Promise<{ uri: string; size: number }> {
  if (isWeb) {
    // Brauzerda (faqat sinov) — blob'ni data URI ga aylantiramiz
    const blob = await (await fetch(tempUri)).blob();
    const data: string = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    return { uri: data, size: blob.size };
  }
  const src = new File(tempUri);
  const ext = tempUri.split('.').pop()?.split('?')[0] || 'm4a';
  const target = new File(folder(), `${id}.${ext}`);
  if (target.exists) target.delete();
  src.move(target);
  return { uri: target.uri, size: target.size ?? 0 };
}

export async function readAudioBase64(uri: string): Promise<string | null> {
  try {
    if (uri.startsWith('data:')) return uri.slice(uri.indexOf(',') + 1);
    const f = new File(uri);
    return f.exists ? await f.base64() : null;
  } catch {
    return null;
  }
}

export function deleteLectureFile(uri: string): void {
  if (isWeb || uri.startsWith('data:')) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // fayl allaqachon yo'q
  }
}
