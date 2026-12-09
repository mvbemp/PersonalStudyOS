// KARTOCHKALAR TO'PLAMI — progress, kartochkalarni ko'rish/tahrirlash/o'chirish, qo'lda qo'shish.

import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/form/TextField';
import { Button } from '@/components/ui/Button';
import { Card, ProgressBar, SectionTitle, Stat, useStudyStyles } from '@/features/studyCenter/components/ui';
import { deckProgress } from '@/features/studyCenter/stats';
import { useCardsStore } from '@/features/studyCenter/stores';
import type { Flashcard } from '@/features/studyCenter/types';
import { formatShortDate, todayISO } from '@/lib/dates';
import { confirmAction } from '@/lib/confirm';
import { closeScreen } from '@/lib/navigation';
import { cardLevel } from '@/lib/srs';
import { spacing, useColors } from '@/theme';
import { useShallow } from 'zustand/react/shallow';

const LEVEL_LABEL = { yangi: 'Yangi', organilmoqda: 'O‘rganilmoqda', ozlashtirilgan: 'O‘zlashtirilgan' } as const;

export default function DeckScreen() {
  const s = useStudyStyles();
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const deck = useCardsStore((x) => x.decks.find((d) => d.id === id));
  const allCards = useCardsStore((x) => x.cards);
  const { addCards, updateCard, deleteCard, deleteDeck } = useCardsStore(useShallow((s) => ({ addCards: s.addCards, updateCard: s.updateCard, deleteCard: s.deleteCard, deleteDeck: s.deleteDeck })));
  const cards = useMemo(() => allCards.filter((c) => c.deckId === id), [allCards, id]);
  const p = deckProgress(cards, todayISO());
  const [editing, setEditing] = useState<Flashcard | 'new' | null>(null);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  if (!deck) return <Text style={[s.muted, { padding: spacing.lg }]}>To‘plam topilmadi.</Text>;

  const startEdit = (c: Flashcard | 'new') => {
    setEditing(c);
    setFront(c === 'new' ? '' : c.front);
    setBack(c === 'new' ? '' : c.back);
  };
  const save = () => {
    if (!front.trim() || !back.trim()) return;
    if (editing === 'new') addCards(deck.id, [{ front, back }]);
    else if (editing) updateCard(editing.id, { front: front.trim(), back: back.trim() });
    setEditing(null);
  };
  const removeDeck = async () => {
    if (!(await confirmAction({ title: 'To‘plamni o‘chirish', message: `«${deck.title}» va ${cards.length} ta kartochka o‘chiriladi.`, confirmText: 'O‘chirish', destructive: true }))) return;
    deleteDeck(deck.id);
    closeScreen(router, '/oquv-markazi/kartochkalar');
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: deck.title }} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Card style={{ flexDirection: 'row' }}>
          <Stat value={String(p.yangi)} label="yangi" tone="blue" />
          <Stat value={String(p.organilmoqda)} label="o‘rganilmoqda" tone="amber" />
          <Stat value={String(p.ozlashtirilgan)} label="o‘zlashtirilgan" tone="green" />
        </Card>
        <ProgressBar percent={p.percent} tone="green" />
        <View style={s.wrap}>
          <Button title={p.due ? `Takrorlash (${p.due})` : 'Hammasini ko‘rib chiqish'} icon="repeat" onPress={() => router.push({ pathname: '/oquv-markazi/takrorlash', params: { deck: deck.id, ...(p.due ? {} : { all: '1' }) } })} disabled={!cards.length} style={s.flex} />
          <Button title="Qo‘shish" icon="add" variant="secondary" onPress={() => startEdit('new')} style={s.flex} />
        </View>

        {editing && (
          <Card>
            <TextField label="Old tomoni (savol)" value={front} onChangeText={setFront} multiline maxLength={200} />
            <TextField label="Orqa tomoni (javob)" value={back} onChangeText={setBack} multiline maxLength={500} />
            <View style={s.wrap}>
              <Button title="Bekor qilish" variant="secondary" onPress={() => setEditing(null)} style={s.flex} />
              <Button title="Saqlash" onPress={save} disabled={!front.trim() || !back.trim()} style={s.flex} />
            </View>
          </Card>
        )}

        <SectionTitle>Kartochkalar ({cards.length})</SectionTitle>
        {cards.map((c) => (
          <Card key={c.id}>
            <View style={s.between}>
              <Text style={[s.title, s.flex]}>{c.front}</Text>
              <Pressable onPress={() => startEdit(c)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Tahrirlash">
                <Ionicons name="pencil-outline" size={18} color={colors.textMuted} />
              </Pressable>
              <Pressable onPress={() => deleteCard(c.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Kartochkani o‘chirish">
                <Ionicons name="trash-outline" size={18} color={colors.red} />
              </Pressable>
            </View>
            <Text style={s.text}>{c.back}</Text>
            <Text style={s.muted}>
              {[c.topic, LEVEL_LABEL[cardLevel(c.srs)], c.srs.reviewed ? `keyingi: ${formatShortDate(c.srs.due)}` : null, c.page ? `manba #${c.page}` : null].filter(Boolean).join(' · ')}
            </Text>
          </Card>
        ))}
        <Button title="To‘plamni o‘chirish" icon="trash-outline" variant="danger" onPress={removeDeck} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
