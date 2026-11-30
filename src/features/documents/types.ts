// HUJJATLAR — konspekt (matnli yozuv) va fayl turlari.

// Bilimlar bazasidagi yozuv turlari (3.0). Eski yozuvlarda tur yo'q — "konspekt" hisoblanadi.
export const NOTE_KINDS = [
  { value: 'konspekt', label: 'Konspekt', icon: 'document-text-outline', tone: 'amber' },
  { value: 'goya', label: 'G‘oya', icon: 'bulb-outline', tone: 'violet' },
  { value: 'qayd', label: 'Qayd', icon: 'create-outline', tone: 'cyan' },
  { value: 'kitob', label: 'Kitob', icon: 'book-outline', tone: 'green' },
  { value: 'havola', label: 'Havola', icon: 'link-outline', tone: 'blue' },
] as const;
export type NoteKind = (typeof NOTE_KINDS)[number]['value'];

export type Note = {
  id: string;
  title: string;
  subject: string; // fan nomi (ixtiyoriy)
  body: string; // konspekt matni ([[Sarlavha]] — boshqa yozuvga havola)
  createdAt: number;
  updatedAt: number;
  // 3.0 — ixtiyoriy (eski yozuvlarda yo'q, ko'chirish shart emas)
  kind?: NoteKind;
  tags?: string[];
  folder?: string;
  favorite?: boolean;
  url?: string; // havola yoki kitob manzili
};

export type NoteInput = Pick<Note, 'title' | 'subject' | 'body'> & Partial<Pick<Note, 'kind' | 'tags' | 'folder' | 'favorite' | 'url'>>;

// Ilovaga saqlangan fayl haqida ma'lumot.
// Faylning o'zi telefon xotirasidagi ilova papkasida turadi (uri — uning manzili).
export type StoredFile = {
  id: string;
  name: string; // asl nomi, masalan "Falsafa_maruza.pdf"
  uri: string; // ilova papkasidagi manzil
  size: number; // baytlarda
  mimeType: string | null;
  addedAt: number;
};
