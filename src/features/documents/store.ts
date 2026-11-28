// HUJJATLAR STORE — konspektlar va saqlangan fayllar ro'yxati.
// (Fayllarning o'zi telefon papkasida, bu yerda faqat ular haqidagi ma'lumot.)

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '@/lib/id';
import { persistOptions } from '@/lib/persist';
import { STORAGE_KEYS } from '@/lib/storage';
import { deleteStoredFile } from './fileService';
import type { Note, NoteInput, StoredFile } from './types';

type DocumentsState = {
  notes: Note[];
  files: StoredFile[];
  addNote: (input: NoteInput) => string;
  updateNote: (id: string, input: NoteInput) => void;
  deleteNote: (id: string) => void;
  addFiles: (files: StoredFile[]) => void;
  deleteFile: (id: string) => void;
  clearAll: () => void;
};

export const useDocumentsStore = create<DocumentsState>()(
  persist(
    (set, get) => ({
      notes: [],
      files: [],

      addNote: (input) => {
        const id = createId();
        set((s) => ({ notes: [...s.notes, { ...input, id, createdAt: Date.now(), updatedAt: Date.now() }] }));
        return id;
      },
      updateNote: (id, input) =>
        set((s) => ({
          notes: s.notes.map((n) => (n.id === id ? { ...n, ...input, updatedAt: Date.now() } : n)),
        })),
      deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      addFiles: (files) => set((s) => ({ files: [...s.files, ...files] })),
      deleteFile: (id) => {
        const file = get().files.find((f) => f.id === id);
        if (file) {
          try {
            deleteStoredFile(file); // telefondagi faylni ham o'chiramiz
          } catch {
            // fayl allaqachon yo'q bo'lsa — muammo emas
          }
        }
        set((s) => ({ files: s.files.filter((f) => f.id !== id) }));
      },

      clearAll: () => {
        for (const file of get().files) {
          try {
            deleteStoredFile(file);
          } catch {
            // e'tiborsiz qoldiramiz
          }
        }
        set({ notes: [], files: [] });
      },
    }),
    persistOptions<DocumentsState>({ name: STORAGE_KEYS.documents, version: 1 }),
  ),
);

export function useNote(id: string | undefined): Note | undefined {
  return useDocumentsStore((s) => (id ? s.notes.find((n) => n.id === id) : undefined));
}
