// HUJJATLAR — konspekt (matnli yozuv) va fayl turlari.

export type Note = {
  id: string;
  title: string;
  subject: string; // fan nomi (ixtiyoriy)
  body: string; // konspekt matni
  createdAt: number;
  updatedAt: number;
};

export type NoteInput = Pick<Note, 'title' | 'subject' | 'body'>;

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
