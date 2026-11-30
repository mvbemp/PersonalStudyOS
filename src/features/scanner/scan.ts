// AQLLI SKANER — sof funksiyalar: rasm sifati tekshiruvi, sahifani A4 ga joylash, AI javobi tekshiruvi.

export type ScanPage = { id: string; uri: string; width: number; height: number; bytes: number; mimeType: string };

export const MAX_PAGES = 20;
export const MAX_AI_PAGES = 5; // bitta AI so'rovida ko'pi bilan shuncha sahifa (bepul limit va aniqlik uchun)

// Oddiy sifat tekshiruvi (AI'siz): o'lcham juda kichik yoki fayl juda yengil — xira/qorong'i bo'lishi mumkin
export function qualityWarnings(p: Pick<ScanPage, 'width' | 'height' | 'bytes'>): string[] {
  const w: string[] = [];
  const short = Math.min(p.width, p.height);
  if (short < 700) w.push('Rasm o‘lchami kichik — matn o‘qilmasligi mumkin');
  const bpp = p.bytes / Math.max(1, p.width * p.height);
  if (p.bytes > 0 && bpp < 0.04) w.push('Rasm juda xira yoki bir xil rangda — yorug‘roq joyda qayta oling');
  return w;
}

// A4 (595×842 pt) ga proporsiyani saqlab, 24 pt chegara bilan joylash; yotiq rasm — yotiq sahifa
export function fitToPage(width: number, height: number): { pageW: number; pageH: number; x: number; y: number; w: number; h: number } {
  const landscape = width > height;
  const pageW = landscape ? 842 : 595;
  const pageH = landscape ? 595 : 842;
  const margin = 24;
  const k = Math.min((pageW - margin * 2) / width, (pageH - margin * 2) / height);
  const w = Math.round(width * k);
  const h = Math.round(height * k);
  return { pageW, pageH, x: Math.round((pageW - w) / 2), y: Math.round((pageH - h) / 2), w, h };
}

export const SCAN_MODES = [
  { value: 'yechish', label: 'Masalani yechish', icon: 'calculator-outline' },
  { value: 'tushuntirish', label: 'Bosqichma-bosqich tushuntirish', icon: 'school-outline' },
  { value: 'tekshirish', label: 'Mening yechimimni tekshirish', icon: 'checkmark-done-outline' },
  { value: 'tarjima', label: 'Tarjima qilish', icon: 'language-outline' },
  { value: 'konspekt', label: 'Konspekt yaratish', icon: 'document-text-outline' },
  { value: 'matn', label: 'Matnni olish (OCR)', icon: 'text-outline' },
] as const;
export type ScanMode = (typeof SCAN_MODES)[number]['value'];

export type ScanAnswer = { quality: 'yaxshi' | 'o‘rtacha' | 'yomon' | null; issues: string[]; answer: string; uncertain: string[]; verdict?: 'to‘g‘ri' | 'qisman' | 'noto‘g‘ri' | null };

export function validateScanAnswer(raw: unknown, mode: ScanMode): ScanAnswer | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const answer = typeof r.answer === 'string' ? r.answer.trim().slice(0, 12_000) : '';
  if (!answer) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim().slice(0, 300)).slice(0, 6) : []);
  const q = r.quality;
  const v = r.verdict;
  return {
    quality: q === 'yaxshi' || q === 'o‘rtacha' || q === 'yomon' ? q : null,
    issues: list(r.issues),
    answer,
    uncertain: list(r.uncertain),
    ...(mode === 'tekshirish' ? { verdict: v === 'to‘g‘ri' || v === 'qisman' || v === 'noto‘g‘ri' ? v : null } : {}),
  };
}
