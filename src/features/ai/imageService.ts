// CHAT RASMLARI — kamera/galereyadan olish, kichraytirish, saqlash va AI'ga tayyorlash.
//
// Nega kichraytiramiz? Telefon rasmi 3–10 MB bo'ladi. AI uchun 1600 px yetarli —
// matn va formulalar aniq o'qiladi, so'rov esa tez ketadi va bepul limit tejaladi.
//
// Rasm ilovaning doimiy papkasiga (Documents/chat-rasmlar) saqlanadi, chat tarixida
// faqat uning manzili (uri) turadi — xotira to'lib qolmaydi.

import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { createId } from '@/lib/id';

export type ChatImage = {
  uri: string; // telefonda: fayl manzili; brauzerda: data:image/jpeg;base64,...
  width: number;
  height: number;
  mimeType: string;
};

export type PickResult = { ok: true; image: ChatImage } | { ok: false; error?: string }; // error yo'q — bekor qilindi

const MAX_SIDE = 1600; // eng uzun tomoni ko'pi bilan shuncha piksel
const isWeb = Platform.OS === 'web';

function getFolder(): Directory {
  const folder = new Directory(Paths.document, 'chat-rasmlar');
  if (!folder.exists) folder.create({ intermediates: true });
  return folder;
}

export async function pickImage(source: 'camera' | 'library'): Promise<PickResult> {
  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return { ok: false, error: 'Kameraga ruxsat berilmagan. Telefon sozlamalarida ruxsat bering.' };
      }
    }

    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled || !result.assets?.length) return { ok: false };

    const asset = result.assets[0];
    return { ok: true, image: await prepareImage(asset.uri, asset.width, asset.height) };
  } catch {
    return { ok: false, error: 'Rasmni ochib bo‘lmadi. Boshqa rasm tanlab ko‘ring.' };
  }
}

// Bir nechta rasm (masalan, jadvalning 2–3 sahifasi). Kamerada — bitta, galereyada — ko'pi bilan `limit` ta.
export type PickManyResult = { ok: true; images: ChatImage[] } | { ok: false; error?: string };

export async function pickImages(source: 'camera' | 'library', limit = 5): Promise<PickManyResult> {
  if (source === 'camera') {
    const one = await pickImage('camera');
    return one.ok ? { ok: true, images: [one.image] } : one;
  }
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: limit,
      orderedSelection: true,
    });
    if (result.canceled || !result.assets?.length) return { ok: false };
    const images: ChatImage[] = [];
    for (const a of result.assets.slice(0, limit)) images.push(await prepareImage(a.uri, a.width, a.height));
    return { ok: true, images };
  } catch {
    return { ok: false, error: 'Rasmlarni ochib bo‘lmadi. Boshqa rasm tanlab ko‘ring.' };
  }
}

// Kichraytirish → JPEG ga o'tkazish → saqlash
async function prepareImage(uri: string, width: number, height: number): Promise<ChatImage> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) {
    context.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: isWeb });

  if (isWeb) {
    // Brauzerda fayl tizimi yo'q — rasmni matn (data URI) ko'rinishida saqlaymiz
    return { uri: `data:image/jpeg;base64,${saved.base64}`, width: saved.width, height: saved.height, mimeType: 'image/jpeg' };
  }

  const target = new File(getFolder(), `${createId()}.jpg`);
  await new File(saved.uri).copy(target);
  return { uri: target.uri, width: saved.width, height: saved.height, mimeType: 'image/jpeg' };
}

// AI'ga yuborish uchun rasmni base64 matnga aylantiradi. Rasm o'chib ketgan bo'lsa — null.
export async function loadImageBase64(image: ChatImage): Promise<string | null> {
  try {
    if (image.uri.startsWith('data:')) return image.uri.slice(image.uri.indexOf(',') + 1);
    const file = new File(image.uri);
    return file.exists ? await file.base64() : null;
  } catch {
    return null;
  }
}

// "Yangi suhbat" bosilganda barcha chat rasmlarini o'chiramiz
export function deleteAllChatImages(): void {
  if (isWeb) return;
  try {
    const folder = new Directory(Paths.document, 'chat-rasmlar');
    if (folder.exists) folder.delete();
  } catch {
    // e'tiborsiz qoldiramiz
  }
}
