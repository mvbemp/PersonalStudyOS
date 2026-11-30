// MA'RUZA YOZUVCHISI — turlari.

export const LECTURE_LANGS = [
  { value: 'auto', label: 'Avto' },
  { value: 'uz', label: 'O‘zbek' },
  { value: 'ru', label: 'Rus' },
  { value: 'en', label: 'Ingliz' },
] as const;
export type LectureLang = (typeof LECTURE_LANGS)[number]['value'];

export type Segment = { t: number; text: string }; // t — soniya (yozuv boshidan)
export type Concept = { term: string; definition: string };

export type Lecture = {
  id: string;
  title: string;
  subject: string;
  uri: string; // Documents/audio/<id>.m4a (brauzerda — blob/data, faqat sinov)
  mimeType: string;
  durationSec: number;
  sizeBytes: number;
  language: LectureLang;
  createdAt: number;
  status: 'yozildi' | 'matnga' | 'tayyor' | 'xato';
  error?: string;
  transcript?: Segment[];
  summary?: string;
  concepts?: Concept[];
  formulas?: string[];
  keyPoints?: string[];
  studyDocId?: string; // O'quv markaziga qo'shilgan bo'lsa
};
