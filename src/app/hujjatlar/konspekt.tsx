// KONSPEKT YOZISH / TAHRIRLASH.
//   /hujjatlar/konspekt        → yangi konspekt
//   /hujjatlar/konspekt?id=abc → mavjudini tahrirlash

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { makeStyles, radius, spacing, useColors } from '@/theme';
import { useDocumentsStore, useNote } from '@/features/documents/store';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import { closeScreen } from '@/lib/navigation';

export default function NoteScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useNote(id);

  const addNote = useDocumentsStore((s) => s.addNote);
  const updateNote = useDocumentsStore((s) => s.updateNote);
  const deleteNote = useDocumentsStore((s) => s.deleteNote);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [subject, setSubject] = useState(existing?.subject ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    const input = { title: title.trim(), subject: subject.trim(), body: body.trim() };
    if (!input.title) {
      setError('Sarlavha kiriting');
      haptics.error();
      return;
    }
    if (existing) updateNote(existing.id, input);
    else addNote(input);
    haptics.success();
    closeScreen(router, '/hujjatlar');
  };

  const handleDelete = async () => {
    if (!existing) return;
    const ok = await confirmAction({
      title: 'Konspektni o‘chirish',
      message: `"${existing.title}" o‘chiriladi.`,
      confirmText: 'O‘chirish',
    });
    if (ok) {
      closeScreen(router, '/hujjatlar');
      deleteNote(existing.id);
    }
  };

  if (id && !existing) {
    return (
      <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ title: 'Topilmadi' }} />
        <Text style={styles.muted}>Bu konspekt topilmadi yoki o‘chirilgan.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Konspekt' : 'Yangi konspekt' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Sarlavha"
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            setError(null);
          }}
          placeholder="Masalan, 3-ma’ruza: Integrallar"
          autoFocus={!existing}
        />
        <TextField
          label="Fan"
          optional
          value={subject}
          onChangeText={setSubject}
          placeholder="Masalan, Oliy matematika"
        />
        <TextField
          label="Matn"
          value={body}
          onChangeText={setBody}
          placeholder="Konspekt matnini shu yerga yozing..."
          multiline
          style={styles.body}
        />

        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={18} color={colors.red} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button title="Saqlash" onPress={handleSave} />
        {existing && (
          <Button
            title="Konspektni o‘chirish"
            icon="trash-outline"
            variant="danger"
            onPress={handleDelete}
            style={{ marginTop: spacing.md }}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.textMuted, fontSize: 15 },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  body: { minHeight: 260, textAlignVertical: 'top', lineHeight: 22 },
  errorBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.red + '1A',
    borderWidth: 1,
    borderColor: colors.red + '55',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { flex: 1, color: colors.red, fontSize: 14 },
}));
