// HERO MATERIALLARI → ochish va AI O'quv markaziga qo'shish (konspekt, test, kartochkalar uchun).
//
//   • Telefonda: fayl token bilan yuklab olinadi, ilova papkasiga saqlanadi va O'quv markaziga
//     oddiy hujjat (PDF/DOCX/TXT/rasm) sifatida qo'shiladi — matnni ajratish odatdagidek.
//   • Brauzerda / Telegram Mini App'da fayl tizimi yo'q: DOCX va TXT matni shu yerda ajratilib,
//     "matn" hujjati sifatida qo'shiladi; PDF va rasmlar — faqat telefon ilovasida.
//   • Dars mavzusining tavsifi (matn) har joyda qo'shiladi.

import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { useDocumentsStore } from '@/features/documents/store';
import { checkSize, detectKind, LIMITS } from '@/features/studyCenter/extract';
import { useStudyDocsStore } from '@/features/studyCenter/stores';
import { savePages } from '@/features/studyCenter/textCache';
import { extractDocx } from '@/lib/docx';
import { downloadBlob } from '@/lib/download';
import { createId } from '@/lib/id';
import { isTelegramMobile, openExternal } from '@/lib/telegram';
import { textToPages } from '@/lib/textSearch';
import { absoluteUrl } from './api';
import type { HeroCourseLesson, HeroFile } from './map';
import { downloadHeroFile, heroUniversity } from './sync';

const isWeb = Platform.OS === 'web';
const safeName = (n: string) => n.replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
const MIME: Record<string, string> = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', txt: 'text/plain', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };

// Avval qo'shilganmi? (bir material ikki marta qo'shilmasin)
const tagOf = (id: string) => `hero:${id}`;
function existingDoc(tag: string): string | null {
  return useStudyDocsStore.getState().docs.find((d) => d.tags?.includes(tag))?.id ?? null;
}

export async function openHeroFile(file: HeroFile): Promise<void> {
  if (isWeb) {
    // Telegram telefon ilovasida yuklab olib bo'lmaydi — Hero'ning o'zida ochamiz
    if (isTelegramMobile()) return openExternal(absoluteUrl(heroUniversity(), file.url));
    const bytes = await downloadHeroFile(file.url);
    downloadBlob(new Blob([bytes as BlobPart], { type: MIME[file.ext] ?? 'application/octet-stream' }), safeName(file.name));
    return;
  }
  const bytes = await downloadHeroFile(file.url);
  const f = new File(Paths.cache, safeName(file.name));
  if (f.exists) f.delete();
  f.create();
  f.write(bytes);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu qurilmada fayl ochish imkoni yo‘q');
  await Sharing.shareAsync(f.uri, { mimeType: MIME[file.ext], dialogTitle: file.name });
}

export async function addHeroFileToStudyCenter(file: HeroFile, subject: string): Promise<string> {
  const tag = tagOf(`f:${file.id}`);
  const prev = existingDoc(tag);
  if (prev) return prev;
  const kind = detectKind(file.name, MIME[file.ext] ?? null);
  if (!kind) throw new Error(`«${file.ext || 'noma’lum'}» turidagi faylni O‘quv markazi o‘qiy olmaydi (PDF, DOCX, TXT yoki rasm kerak). «Ochish» dan foydalaning.`);
  if (isWeb && kind !== 'docx' && kind !== 'txt') throw new Error('PDF va rasmlarni O‘quv markaziga faqat telefondagi ilovada qo‘shish mumkin. Bu yerda «Ochish» dan foydalaning.');

  const bytes = await downloadHeroFile(file.url);
  const sizeErr = checkSize(kind, bytes.length);
  if (sizeErr) throw new Error(sizeErr);
  const title = file.name.replace(/\.[^.]+$/, '');
  const docs = useStudyDocsStore.getState();

  if (isWeb) {
    const pages = kind === 'docx' ? extractDocx(bytes) : textToPages(new TextDecoder().decode(bytes));
    const chars = pages.reduce((n, p) => n + p.text.length, 0);
    if (!chars) throw new Error('Fayldan matn topilmadi');
    const id = docs.addDoc({ title, subject, kind: 'text', source: { type: 'text' } });
    await savePages(id, pages);
    docs.updateDoc(id, { status: 'tayyor', donePages: pages.length, charCount: chars, tags: ['hero', tag] });
    return id;
  }

  const folder = new Directory(Paths.document, 'hujjatlar');
  if (!folder.exists) folder.create({ intermediates: true });
  const fid = createId();
  const target = new File(folder, `${fid}_${safeName(file.name)}`);
  target.create();
  target.write(bytes);
  const stored = { id: fid, name: file.name, uri: target.uri, size: bytes.length, mimeType: MIME[file.ext] ?? null, addedAt: Date.now() };
  useDocumentsStore.getState().addFiles([stored]); // "Hujjatlar" bo'limida ham ko'rinsin
  const id = docs.addDoc({ title, subject, kind, source: { type: 'file', uri: stored.uri, name: stored.name, mimeType: stored.mimeType, size: stored.size, fileId: fid } });
  docs.updateDoc(id, { tags: ['hero', tag] });
  return id;
}

// Dars mavzusi tavsifini matn hujjati sifatida qo'shish (Mini App'da ham ishlaydi)
export async function addLessonToStudyCenter(lesson: HeroCourseLesson, subject: string): Promise<string> {
  const tag = tagOf(`l:${lesson.id}`);
  const prev = existingDoc(tag);
  if (prev) return prev;
  const extra = [
    lesson.books.length ? `Adabiyotlar:\n${lesson.books.map((b) => `• ${b}`).join('\n')}` : '',
    lesson.files.length ? `Materiallar: ${lesson.files.map((f) => f.name).join(', ')}` : '',
  ].filter(Boolean);
  const text = [lesson.name, lesson.description, ...extra].filter(Boolean).join('\n\n').trim();
  if (text.length < 50) throw new Error('Bu darsda matn juda kam. Materiallardagi faylni qo‘shing.');
  const clipped = text.slice(0, LIMITS.textMaxChars);
  const pages = textToPages(clipped);
  const docs = useStudyDocsStore.getState();
  const id = docs.addDoc({ title: lesson.name, subject, kind: 'text', source: { type: 'text' } });
  await savePages(id, pages);
  docs.updateDoc(id, { status: 'tayyor', donePages: pages.length, charCount: clipped.length, tags: ['hero', tag] });
  return id;
}
