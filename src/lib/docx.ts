// DOCX → MATN (telefonning o'zida, internetsiz, AI'siz).
// DOCX — bu ZIP arxiv; matn "word/document.xml" ichida. fflate (sof JavaScript) bilan ochamiz.
// Bet chegaralari Word saqlagan belgilardan olinadi (taxminiy); bo'lmasa — bo'limlarga bo'linadi.

import { strFromU8, unzipSync } from 'fflate';
import { textToPages, type DocPage } from './textSearch';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
    e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(e[1] === 'x' || e[1] === 'X' ? 2 : 1), e[1] === 'x' || e[1] === 'X' ? 16 : 10)) : (ENTITIES[e] ?? m),
  );

export class DocxError extends Error {}

export function extractDocx(bytes: Uint8Array): DocPage[] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === 'word/document.xml' });
  } catch {
    throw new DocxError('Fayl DOCX emas yoki buzilgan.');
  }
  const xml = files['word/document.xml'];
  if (!xml) throw new DocxError('DOCX ichida matn topilmadi.');
  const doc = strFromU8(xml);

  const pages: string[][] = [[]];
  let hasBreaks = false;
  const paraRe = /<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g;
  for (const para of doc.match(paraRe) ?? []) {
    if (/<w:br [^>]*w:type="page"|<w:lastRenderedPageBreak\/>/.test(para) && pages[pages.length - 1].length > 0) {
      hasBreaks = true;
      pages.push([]);
    }
    let text = '';
    for (const m of para.matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br(?: [^>]*)?\/>/g)) {
      if (m[1] !== undefined) text += decode(m[1]);
      else if (m[0].startsWith('<w:tab')) text += '\t';
      else if (!m[0].includes('type="page"')) text += '\n';
    }
    // Ro'yxat bandi (w:numPr) bo'lsa — belgi qo'yamiz
    if (text.trim()) pages[pages.length - 1].push((/<w:numPr[\s>/]/.test(para) ? '• ' : '') + text.trim());
  }

  const texts = pages.map((p) => p.join('\n')).filter((t) => t.trim());
  if (texts.length === 0) throw new DocxError('DOCX ichida matn yo‘q (faqat rasm bo‘lishi mumkin).');
  if (!hasBreaks) return textToPages(texts.join('\n'));
  return texts.map((text, i) => ({ page: i + 1, label: `${i + 1}-bet (taxminan)`, text }));
}
