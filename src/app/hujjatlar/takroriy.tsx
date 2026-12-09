// TAKRORIY YOZUVLAR — bir xil sarlavhali yoki matni deyarli bir xil konspektlar.
// «Birlashtirish»: ikkinchi yozuv matni birinchisiga qo'shiladi, teglar birlashadi,
// [[havolalar]] birinchisiga yo'naltiriladi, ikkinchisi (tasdiq bilan) o'chiriladi.

import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Card, useBlockStyles } from '@/components/ui/Blocks';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDocumentsStore } from '@/features/documents/store';
import { findDuplicates, mergeNotes, toItems } from '@/features/knowledge/knowledge';
import { confirmAction } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';

export default function DuplicatesScreen() {
  const s = useBlockStyles();
  const router = useRouter();
  const notes = useDocumentsStore((x) => x.notes);
  const pairs = useMemo(() => findDuplicates(toItems(notes, [])), [notes]);

  const merge = async (keepId: string, dropId: string) => {
    const keep = notes.find((n) => n.id === keepId);
    const drop = notes.find((n) => n.id === dropId);
    if (!keep || !drop) return;
    const ok = await confirmAction({
      title: 'Yozuvlarni birlashtirish',
      message: `«${drop.title}» matni «${keep.title}» oxiriga qo‘shiladi va «${drop.title}» o‘chiriladi. Unga qilingan [[havolalar]] «${keep.title}»ga o‘tadi.`,
      confirmText: 'Birlashtirish',
      destructive: true,
    });
    if (!ok) return;
    const store = useDocumentsStore.getState();
    const merged = mergeNotes(keep, drop);
    store.updateNote(keep.id, merged.input);
    // [[eski sarlavha]] → [[asosiy sarlavha]] (boshqa yozuvlarda)
    for (const n of useDocumentsStore.getState().notes) {
      if (n.id === drop.id || n.id === keep.id) continue;
      const body = merged.relink(n.body);
      if (body !== n.body) store.updateNote(n.id, { body });
    }
    store.deleteNote(drop.id);
    haptics.success();
  };

  if (pairs.length === 0) {
    return (
      <View style={s.container}>
        <EmptyState icon="checkmark-done-outline" title="Takroriy yozuv yo‘q" text="Bir xil sarlavhali yoki matni deyarli bir xil konspektlar shu yerda ko‘rinadi" />
      </View>
    );
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <Text style={s.muted}>Yozuvlar telefonda solishtiriladi (AI’siz). Birlashtirishdan oldin ikkalasini ochib ko‘ring.</Text>
      {pairs.map(({ a, b, reason, score }) => (
        <Card key={`${a.key}|${b.key}`}>
          <Text style={s.title}>{reason === 'sarlavha' ? 'Bir xil sarlavha' : `Matn ${Math.round(score * 100)}% bir xil`}</Text>
          <Text style={s.text} onPress={() => router.push({ pathname: '/hujjatlar/konspekt', params: { id: a.id } })} accessibilityRole="link">
            1. {a.title}
          </Text>
          <Text style={s.text} onPress={() => router.push({ pathname: '/hujjatlar/konspekt', params: { id: b.id } })} accessibilityRole="link">
            2. {b.title}
          </Text>
          <View style={s.row}>
            <View style={s.flex}>
              <Button title="1-ga birlashtirish" variant="secondary" icon="git-merge-outline" onPress={() => merge(a.id, b.id)} />
            </View>
            <View style={s.flex}>
              <Button title="2-ga birlashtirish" variant="secondary" icon="git-merge-outline" onPress={() => merge(b.id, a.id)} />
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
