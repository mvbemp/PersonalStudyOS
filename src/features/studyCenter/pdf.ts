// PDF ni bo'laklarga bo'lish (pdf-lib — sof JavaScript, Expo Go'da ishlaydi).
// Nega? Gemini har so'rovda yuborilgan PDF ning HAMMA betlari uchun token hisoblaydi.
// 200 betlik kitobni 8 betdan bo'lib yuborsak, har so'rov kichik va tez bo'ladi,
// xato bo'lsa faqat shu qism qayta yuboriladi, to'xtatilsa — qolgan joyidan davom etadi.

import type { PDFDocument } from 'pdf-lib';

// pdf-lib katta kutubxona — ilova ochilishini sekinlashtirmasligi uchun faqat PDF ochilganda yuklanadi
// (require chaqiruv paytida bajariladi: Metro ham, Jest ham qo'llaydi)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const lib = async (): Promise<typeof import('pdf-lib')> => require('pdf-lib');

export class PdfError extends Error {}

export async function openPdf(base64: string): Promise<PDFDocument> {
  try {
    const { PDFDocument } = await lib();
    return await PDFDocument.load(base64, { updateMetadata: false });
  } catch (e) {
    if (e instanceof Error && /encrypt/i.test(e.message)) throw new PdfError('PDF parol bilan himoyalangan. Himoyasiz nusxasini yuklang.');
    throw new PdfError('PDF faylni ochib bo‘lmadi (buzilgan bo‘lishi mumkin).');
  }
}

// [from, to] betlari (1 dan, ikkalasi ham kiradi) — alohida kichik PDF (base64)
export async function pdfPart(doc: PDFDocument, from: number, to: number): Promise<string> {
  const { PDFDocument } = await lib();
  const part = await PDFDocument.create();
  const indices = Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i);
  const pages = await part.copyPages(doc, indices);
  pages.forEach((p) => part.addPage(p));
  return part.saveAsBase64();
}
