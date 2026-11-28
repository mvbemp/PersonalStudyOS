// HUJJATLAR — ikki bo'lim: "Konspektlar" (matnli yozuvlar) va "Fayllar" (PDF, rasm, Word...).
// Tepada qidiruv: nom, fan yoki matn bo'yicha.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ChipSelect } from '@/components/form/ChipSelect';
import { EmptyState } from '@/components/ui/EmptyState';
import { FLOATING_BUTTON_SPACE, FloatingButton } from '@/components/ui/Button';
import { makeStyles, radius, spacing, useColors } from '@/theme';
import {
  fileIcon,
  filesSupported,
  formatFileSize,
  openStoredFile,
  pickAndStoreFiles,
  storedFileExists,
} from '@/features/documents/fileService';
import { useDocumentsStore } from '@/features/documents/store';
import type { StoredFile } from '@/features/documents/types';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, toISODate } from '@/lib/dates';

type Tab = 'konspekt' | 'fayl';

function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

export default function DocumentsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const notes = useDocumentsStore((s) => s.notes);
  const files = useDocumentsStore((s) => s.files);
  const addFiles = useDocumentsStore((s) => s.addFiles);
  const deleteFile = useDocumentsStore((s) => s.deleteFile);

  const [tab, setTab] = useState<Tab>('konspekt');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const visibleNotes = useMemo(
    () =>
      [...notes]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .filter((n) => !q || `${n.title} ${n.subject} ${n.body}`.toLowerCase().includes(q)),
    [notes, q],
  );
  const visibleFiles = useMemo(
    () =>
      [...files]
        .sort((a, b) => b.addedAt - a.addedAt)
        .filter((f) => !q || f.name.toLowerCase().includes(q)),
    [files, q],
  );

  const handleAddFiles = async () => {
    if (!filesSupported) {
      showMessage('Faqat telefonda', 'Fayl qo‘shish telefondagi ilovada ishlaydi.');
      return;
    }
    try {
      setBusy(true);
      const stored = await pickAndStoreFiles();
      if (stored.length) addFiles(stored);
    } catch {
      showMessage('Xatolik', 'Faylni saqlab bo‘lmadi. Qaytadan urinib ko‘ring.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenFile = async (file: StoredFile) => {
    if (!storedFileExists(file)) {
      showMessage('Fayl topilmadi', 'Bu fayl telefonda yo‘q. Uni ro‘yxatdan o‘chirib, qayta qo‘shing.');
      return;
    }
    try {
      await openStoredFile(file);
    } catch {
      showMessage('Xatolik', 'Faylni ochib bo‘lmadi.');
    }
  };

  const handleDeleteFile = async (file: StoredFile) => {
    const ok = await confirmAction({
      title: 'Faylni o‘chirish',
      message: `"${file.name}" telefondan o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (ok) deleteFile(file.id);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: FLOATING_BUTTON_SPACE }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Qidirish..."
            placeholderTextColor={colors.textMuted + '99'}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Tozalash">
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.tabs}>
          <ChipSelect
            options={[
              { value: 'konspekt', label: `Konspektlar (${notes.length})` },
              { value: 'fayl', label: `Fayllar (${files.length})` },
            ]}
            value={tab}
            onChange={setTab}
            equalWidth
          />
        </View>

        {tab === 'konspekt' ? (
          visibleNotes.length === 0 ? (
            <EmptyState
              icon="create-outline"
              title={q ? 'Hech narsa topilmadi' : 'Konspekt yo‘q'}
              text={q ? undefined : 'Dars davomida muhim fikrlarni yozib boring'}
            />
          ) : (
            visibleNotes.map((note) => (
              <Pressable
                key={note.id}
                onPress={() => router.push({ pathname: '/hujjatlar/konspekt', params: { id: note.id } })}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.75 }]}
              >
                <Text style={styles.noteTitle} numberOfLines={1}>
                  {note.title}
                </Text>
                {note.body ? (
                  <Text style={styles.notePreview} numberOfLines={2}>
                    {note.body}
                  </Text>
                ) : null}
                <Text style={styles.meta}>
                  {[note.subject, formatShortDate(toISODate(new Date(note.updatedAt)))]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Pressable>
            ))
          )
        ) : (
          <>
            {!filesSupported && (
              <View style={styles.notice}>
                <Ionicons name="phone-portrait-outline" size={16} color={colors.amber} />
                <Text style={styles.noticeText}>Fayllar faqat telefondagi ilovada ishlaydi.</Text>
              </View>
            )}
            {visibleFiles.length === 0 ? (
              <EmptyState
                icon="folder-open-outline"
                title={q ? 'Hech narsa topilmadi' : 'Fayl yo‘q'}
                text={q ? undefined : 'PDF, rasm, Word yoki taqdimot fayllarini saqlab qo‘ying'}
              />
            ) : (
              visibleFiles.map((file) => (
                <Pressable
                  key={file.id}
                  onPress={() => handleOpenFile(file)}
                  style={({ pressed }) => [styles.card, styles.fileRow, pressed && { opacity: 0.75 }]}
                >
                  <View style={styles.fileIcon}>
                    <Ionicons name={fileIcon(file.name)} size={22} color={colors.amber} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.noteTitle} numberOfLines={1}>
                      {file.name}
                    </Text>
                    <Text style={styles.meta}>
                      {formatFileSize(file.size)} · {formatShortDate(toISODate(new Date(file.addedAt)))}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleDeleteFile(file)}
                    hitSlop={10}
                    accessibilityLabel={`${file.name} faylini o‘chirish`}
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.red} />
                  </Pressable>
                </Pressable>
              ))
            )}
          </>
        )}
      </ScrollView>

      {tab === 'konspekt' ? (
        <FloatingButton title="Konspekt yozish" icon="create-outline" onPress={() => router.push('/hujjatlar/konspekt')} />
      ) : (
        <FloatingButton title={busy ? 'Saqlanmoqda...' : 'Fayl qo‘shish'} icon="attach" onPress={handleAddFiles} />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 12 },
  tabs: { marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  noteTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  notePreview: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.amber + '26',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.amber + '1A',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  noticeText: { color: colors.amber, fontSize: 13, flex: 1 },
}));
