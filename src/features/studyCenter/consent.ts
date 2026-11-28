// AI'GA YUBORISHDAN OLDIN RUXSAT.
// Hujjat har doim foydalanuvchining roziligi bilan yuboriladi. Ruxsat hujjatga saqlanadi
// (keyingi safar qayta so'ralmaydi) va istalgan payt hujjat sahifasida bekor qilinadi.

import { confirmAction } from '@/lib/confirm';
import { useStudyDocsStore } from './stores';
import type { StudyDoc } from './types';

const PRIVACY = 'Bepul tarifda Google yuborilgan matndan o‘z xizmatlarini yaxshilash uchun foydalanishi mumkin. Shaxsiy yoki maxfiy hujjatlarni (pasport, shartnoma, tibbiy ma’lumot) yubormang.';

export async function ensureDocConsent(doc: StudyDoc): Promise<boolean> {
  if (doc.aiConsent) return true;
  const what =
    doc.kind === 'pdf'
      ? `PDF fayl${doc.pageCount ? ` (${doc.pageCount} bet)` : ''} matnni ajratish uchun qismlarga bo‘linib yuboriladi. Keyin savol-javob, konspekt va testlarda faqat kerakli parchalar yuboriladi.`
      : doc.kind === 'image'
        ? 'Rasm matnni o‘qish uchun yuboriladi.'
        : 'Konspekt, savol-javob va test uchun hujjat matni (yoki uning kerakli qismlari) yuboriladi.';
  const ok = await confirmAction({
    title: 'Hujjatni AI ga yuborish',
    message: `«${doc.title}» Google Gemini AI xizmatiga yuboriladi.\n\n${what}\n\n${PRIVACY}\n\nRuxsat berasizmi?`,
    confirmText: 'Ruxsat berish',
  });
  if (ok) useStudyDocsStore.getState().updateDoc(doc.id, { aiConsent: true });
  return ok;
}

// Konspekt yoki bir nechta material — har safar so'raladi
export function confirmSendMaterial(title: string): Promise<boolean> {
  return confirmAction({
    title: 'Materialni AI ga yuborish',
    message: `«${title}» matni (yoki uning qismlari) Google Gemini AI xizmatiga yuboriladi.\n\n${PRIVACY}\n\nDavom etasizmi?`,
    confirmText: 'Yuborish',
  });
}
