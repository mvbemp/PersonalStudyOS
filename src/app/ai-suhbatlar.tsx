// SUHBATLAR TARIXI — barcha AI suhbatlari: qidirish, ochish, nomini o'zgartirish, o'chirish.

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { searchConversations, useChatStore, type Conversation } from '@/features/ai/store';
import { confirmAction } from '@/lib/confirm';
import { formatRelativeDate, toISODate } from '@/lib/dates';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';

export default function ConversationsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const router = useRouter();
  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeId);
  const pending = useChatStore((s) => s.pending);
  const openChat = useChatStore((s) => s.openChat);
  const newChat = useChatStore((s) => s.newChat);
  const renameChat = useChatStore((s) => s.renameChat);
  const deleteChat = useChatStore((s) => s.deleteChat);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Conversation | null>(null);
  const [title, setTitle] = useState('');

  const list = useMemo(() => searchConversations(conversations.filter((c) => c.messages.length > 0), query), [conversations, query]);

  const open = (id: string) => {
    openChat(id);
    router.back();
  };

  const remove = async (c: Conversation) => {
    const ok = await confirmAction({ title: 'Suhbatni o‘chirish', message: `«${c.title}» suhbati butunlay o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (ok) deleteChat(c.id);
  };

  const startRename = (c: Conversation) => {
    setTitle(c.title);
    setEditing(c);
  };

  const saveRename = () => {
    if (editing && title.trim()) renameChat(editing.id, title);
    setEditing(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Suhbatlardan qidirish…"
          placeholderTextColor={colors.textMuted + '99'}
          style={styles.searchInput}
          autoCorrect={false}
          accessibilityLabel="Suhbatlardan qidirish"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Tozalash">
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        <Button
          title="Yangi suhbat"
          icon="add"
          disabled={pending}
          onPress={() => {
            newChat();
            router.back();
          }}
          style={{ marginBottom: spacing.md }}
        />
        {list.length === 0 ? (
          <EmptyState icon="chatbubbles-outline" title={query ? 'Hech narsa topilmadi' : 'Hali suhbat yo‘q'} text={query ? 'Boshqa so‘z bilan qidirib ko‘ring' : 'AI bilan suhbatlaringiz shu yerda saqlanadi'} />
        ) : (
          list.map((c) => {
            const last = c.messages[c.messages.length - 1];
            return (
              <View key={c.id} style={[styles.item, c.id === activeId && styles.itemActive]}>
                <Pressable
                  onPress={() => open(c.id)}
                  disabled={pending}
                  style={({ pressed }) => [styles.flex, pressed && { opacity: 0.6 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Suhbat: ${c.title}`}
                >
                  <Text style={styles.title} numberOfLines={1}>
                    {c.title}
                  </Text>
                  <Text style={styles.preview} numberOfLines={1}>
                    {last?.text.replace(/[#*`$|]/g, '').trim() || '…'}
                  </Text>
                  <Text style={styles.meta}>
                    {formatRelativeDate(toISODate(new Date(c.updatedAt)))} · {c.messages.length} ta xabar
                  </Text>
                </Pressable>
                <Pressable onPress={() => startRename(c)} hitSlop={8} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Nomini o‘zgartirish">
                  <Ionicons name="pencil-outline" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable onPress={() => remove(c)} hitSlop={8} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="O‘chirish">
                  <Ionicons name="trash-outline" size={18} color={colors.red} />
                </Pressable>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Nomini o'zgartirish oynasi */}
      <Modal visible={Boolean(editing)} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <View style={styles.dim}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Suhbat nomi</Text>
            <TextInput value={title} onChangeText={setTitle} style={styles.input} maxLength={60} autoFocus selectionColor={colors.blue} onSubmitEditing={saveRename} accessibilityLabel="Suhbat nomi" />
            <View style={styles.dialogButtons}>
              <Button title="Bekor qilish" variant="secondary" onPress={() => setEditing(null)} style={styles.flex} />
              <Button title="Saqlash" onPress={saveRename} disabled={!title.trim()} style={styles.flex} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, margin: spacing.md, marginBottom: 0, paddingHorizontal: spacing.md, minHeight: 44, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, color: colors.text, fontSize: textSize.callout, paddingVertical: 10 },
  list: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.md, paddingRight: spacing.sm, marginBottom: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  itemActive: { borderColor: colors.violet + '88' },
  title: { color: colors.text, fontSize: textSize.callout, fontWeight: '700' },
  preview: { color: colors.textMuted, fontSize: textSize.footnote, marginTop: 2 },
  meta: { color: colors.textMuted, fontSize: textSize.caption2, marginTop: 4 },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dim: { flex: 1, backgroundColor: colors.dim, justifyContent: 'center', padding: spacing.lg },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  dialogTitle: { color: colors.text, fontSize: textSize.title3, fontWeight: '800' },
  input: { color: colors.text, fontSize: textSize.callout, backgroundColor: colors.surfaceLight, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
  dialogButtons: { flexDirection: 'row', gap: spacing.sm },
}));
