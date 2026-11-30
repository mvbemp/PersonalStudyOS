// SKANER RASMLARI — kamera/galereya, kesish (tizim muharriri), kichraytirish, aylantirish, saqlash (Documents/skan).
// Perspektivani avtomatik tuzatish Expo Go'da yo'q (ML Kit/VisionKit — development build) — hozircha qo'lda kesish.

import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { createId } from '@/lib/id';
import { MAX_PAGES, type ScanPage } from './scan';

const isWeb = Platform.OS === 'web';
const MAX_SIDE = 2000; // OCR uchun yetarli, fayl kichik

function folder(): Directory {
  const d = new Directory(Paths.document, 'skan');
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

async function save(uri: string, width: number, height: number, rotate = 0): Promise<ScanPage> {
  const ctx = ImageManipulator.manipulate(uri);
  if (rotate) ctx.rotate(rotate);
  const rw = rotate % 180 ? height : width;
  const rh = rotate % 180 ? width : height;
  if (Math.max(rw, rh) > MAX_SIDE) ctx.resize(rw >= rh ? { width: MAX_SIDE } : { height: MAX_SIDE });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: isWeb });
  const id = createId();
  if (isWeb) {
    const data = out.base64 ?? '';
    return { id, uri: `data:image/jpeg;base64,${data}`, width: out.width, height: out.height, bytes: Math.round((data.length * 3) / 4), mimeType: 'image/jpeg' };
  }
  const target = new File(folder(), `${id}.jpg`);
  await new File(out.uri).copy(target);
  return { id, uri: target.uri, width: out.width, height: out.height, bytes: target.size ?? 0, mimeType: 'image/jpeg' };
}

export async function addPages(source: 'camera' | 'library', crop: boolean, already: number): Promise<{ ok: true; pages: ScanPage[] } | { ok: false; error?: string }> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return { ok: false, error: 'Kameraga ruxsat berilmagan. Telefon sozlamalarida ruxsat bering.' };
    }
    const left = MAX_PAGES - already;
    if (left <= 0) return { ok: false, error: `Ko‘pi bilan ${MAX_PAGES} sahifa` };
    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 1,
      ...(source === 'library' && !crop ? { allowsMultipleSelection: true, selectionLimit: left } : { allowsEditing: crop }),
    };
    const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled || !r.assets?.length) return { ok: false };
    const pages: ScanPage[] = [];
    for (const a of r.assets.slice(0, left)) pages.push(await save(a.uri, a.width, a.height));
    return { ok: true, pages };
  } catch {
    return { ok: false, error: 'Rasmni ochib bo‘lmadi. Boshqa rasm tanlab ko‘ring.' };
  }
}

export async function rotatePage(p: ScanPage): Promise<ScanPage> {
  const next = await save(p.uri, p.width, p.height, 90);
  deletePageFile(p);
  return next;
}

export function deletePageFile(p: ScanPage): void {
  if (isWeb || p.uri.startsWith('data:')) return;
  try {
    const f = new File(p.uri);
    if (f.exists) f.delete();
  } catch {
    // yo'q bo'lsa — muammo emas
  }
}

export async function pageBase64(p: ScanPage): Promise<string> {
  if (p.uri.startsWith('data:')) return p.uri.slice(p.uri.indexOf(',') + 1);
  return new File(p.uri).base64();
}

export async function pageBytes(p: ScanPage): Promise<Uint8Array> {
  if (p.uri.startsWith('data:')) {
    const bin = atob(p.uri.slice(p.uri.indexOf(',') + 1));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new File(p.uri).bytes();
}
