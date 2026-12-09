// AI XOTIRASI — AI siz haqingizda nimani eslab qolgani: ko'rish, qo'shish, tahrirlash, o'chirish.

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { MEMORY_KINDS, MEMORY_MAX_ITEMS, MEMORY_TEXT_MAX, useMemoryStore, type MemoryItem, type MemoryKind } from '@/features/ai/memory';
import { confirmAction } from '@/lib/confirm';
import { showError } from '@/lib/dialog';
import { makeStyles, radius, spacing, textSize, useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

export default function AiMemoryScreen() {
  const styles = useStyles();
  const colors = useColors();
  const { enabled, items, add, update, remove, clear } = useMemoryStore(useShallow((s) => ({ enabled: s.enabled, items: s.items, add: s.add, update: s.update, remove: s.remove, clear: s.clear })));
  const [editing, setEditing] = useState<MemoryItem | null>(null);
  const [kind, setKind] = useState<MemoryKind>('fan');
  const [text, setText] = useState('');

  const reset = () => {
    setEditing(null);
    setText('');
    setKind('fan');
  };

  const save = () => {
    if (!text.trim()) return;
    if (editing) update(editing.id, kind, text);
    else {
      const res = add(kind, text);
      if (!res.ok) return showError(res.error ?? 'Saqlanmadi', 'Xotira');
    }
    reset();
  };

  const startEdit = (item: MemoryItem) => {
    setEditing(item);
    setKind(item.kind);
    setText(item.text);
  };

  const removeItem = async (item: MemoryItem) => {
    const ok = await confirmAction({ title: 'O‘chirish', message: `«${item.text}» xotiradan o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true });
    if (ok) {
      remove(item.id);
      if (editing?.id === item.id) reset();
    }
  };

  const clearAll = async () => {
    const ok = await confirmAction({ title: 'Xotirani tozalash', message: 'AI eslab qolgan barcha yozuvlar o‘chiriladi.', confirmText: 'Tozalash', destructive: true });
    if (ok) {
      clear();
      reset();
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!enabled && (
          <View style={styles.notice}>
            <Ionicons name="information-circle-outline" size={18} color={colors.amber} />
            <Text style={styles.noticeText}>Xotira o‘chirilgan: AI bu yozuvlarni ko‘rmaydi va yangisini saqlamaydi. Yoqish — AI sozlamalarida.</Text>
          </View>
        )}

        {items.length === 0 ? (
          <EmptyState icon="bookmark-outline" title="Hali hech narsa eslab qolinmagan" text="Masalan: «Matematikadan imtihonga tayyorlanyapman» yoki «Misollar bilan tushuntirsa yaxshi tushunaman»" />
        ) : (
          MEMORY_KINDS.map((k) => {
            const group = items.filter((i) => i.kind === k.value);
            if (group.length === 0) return null;
            return (
              <View key={k.value}>
                <Text style={styles.section}>{k.label}</Text>
                <View style={styles.card}>
                  {group.map((item, idx) => (
                    <View key={item.id} style={[styles.row, idx < group.length - 1 && styles.rowBorder]}>
                      <Text style={styles.itemText} selectable>
                        {item.text}
                      </Text>
                      <Pressable onPress={() => startEdit(item)} hitSlop={8} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Tahrirlash">
                        <Ionicons name="pencil-outline" size={18} color={colors.textMuted} />
                      </Pressable>
                      <Pressable onPress={() => removeItem(item)} hitSlop={8} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="O‘chirish">
                        <Ionicons name="trash-outline" size={18} color={colors.red} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            );
          })
        )}

        {/* Qo'shish / tahrirlash */}
        <Text style={styles.section}>{editing ? 'Tahrirlash' : 'Qo‘lda qo‘shish'}</Text>
        <View style={styles.card}>
          <View style={styles.chips}>
            {MEMORY_KINDS.map((k) => (
              <Pressable key={k.value} onPress={() => setKind(k.value)} style={[styles.chip, kind === k.value && styles.chipActive]} accessibilityRole="radio" accessibilityState={{ selected: kind === k.value }}>
                <Text style={[styles.chipText, kind === k.value && styles.chipTextActive]}>{k.label}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Qisqa, bitta gap"
            placeholderTextColor={colors.textMuted + '99'}
            style={styles.input}
            maxLength={MEMORY_TEXT_MAX}
            multiline
            selectionColor={colors.blue}
            accessibilityLabel="Xotira matni"
          />
          <View style={styles.buttons}>
            {editing && <Button title="Bekor qilish" variant="secondary" onPress={reset} style={styles.flex} />}
            <Button title={editing ? 'Saqlash' : 'Qo‘shish'} onPress={save} disabled={!text.trim()} style={styles.flex} />
          </View>
        </View>
        <Text style={styles.hint}>
          {items.length} / {MEMORY_MAX_ITEMS} ta yozuv. Faqat shu telefonda saqlanadi; AI’ga savolga aloqador yozuvlargina yuboriladi. Parol va hujjat raqamlarini yozmang.
        </Text>
        {items.length > 0 && <Button title="Hammasini o‘chirish" variant="danger" icon="trash-outline" onPress={clearAll} style={{ marginTop: spacing.md }} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl * 2 },
  flex: { flex: 1 },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.amber + '1A', marginBottom: spacing.sm },
  noticeText: { flex: 1, color: colors.text, fontSize: textSize.footnote, lineHeight: 19 },
  section: { color: colors.textMuted, fontSize: textSize.footnote, fontWeight: '600', marginTop: spacing.md, marginBottom: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: spacing.sm },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  itemText: { flex: 1, color: colors.text, fontSize: textSize.callout, lineHeight: 21, paddingVertical: spacing.sm },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.violet + '26', borderColor: colors.violet },
  chipText: { color: colors.textMuted, fontSize: textSize.footnote, fontWeight: '600' },
  chipTextActive: { color: colors.text },
  input: { color: colors.text, fontSize: textSize.callout, minHeight: 64, backgroundColor: colors.surfaceLight, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, textAlignVertical: 'top' },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  hint: { color: colors.textMuted, fontSize: textSize.caption, lineHeight: 17, marginTop: spacing.sm, paddingHorizontal: spacing.xs },
}));
