// SKANDAN PDF — sahifalar (JPEG) A4 ga joylanadi (pdf-lib, telefonda, internetsiz).

import { fitToPage, type ScanPage } from './scan';

export async function buildScanPdf(pages: (Pick<ScanPage, 'width' | 'height'> & { jpeg: Uint8Array })[], title: string): Promise<Uint8Array> {
  // pdf-lib faqat kerak bo'lganda yuklanadi (ilova ochilishini sekinlashtirmaydi)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PDFDocument } = require('pdf-lib') as typeof import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setProducer('Personal Study OS');
  for (const p of pages) {
    const img = await doc.embedJpg(p.jpeg);
    const f = fitToPage(p.width, p.height);
    const page = doc.addPage([f.pageW, f.pageH]);
    page.drawImage(img, { x: f.x, y: f.y, width: f.w, height: f.h });
  }
  return doc.save();
}
