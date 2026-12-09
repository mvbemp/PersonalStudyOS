// KUNDALIK — kunlik yozuv va kayfiyat (1–5), oxirgi 14 kun kayfiyati. Faqat telefonda, AI'ga yuborilmaydi.

import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/ui/Text';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle, useBlockStyles } from '@/components/ui/Blocks';
import { moodTrend } from '@/features/lifeos/life';
import { useLifeStore } from '@/features/lifeos/store';
import { confirmAction } from '@/lib/confirm';
import { formatShortDate, todayISO } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { MIN_TOUCH, makeStyles, radius, spacing, textSize, typography, useColors } from '@/theme';

const MOODS = ['😞', '🙁', '😐', '🙂', '😄'] as const;

export default function JournalScreen() {
  const s = useBlockStyles();
  const styles = useStyles();
  const colors = useColors();
  const { journal, addJournal, deleteJournal } = useLifeStore(useShallow((x) => ({ journal: x.journal, addJournal: x.addJournal, deleteJournal: x.deleteJournal })));
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const today = todayISO();
  const trend = useMemo(() => moodTrend(journal, today, 14), [journal, today]);

  const save = () => {
    if (!addJournal({ date: today, mood, text })) return setError('Bir-ikki gap yozing');
    haptics.success();
    setText('');
    setError(null);
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Card>
        <Text style={s.title}>Bugun qanday o‘tdi?</Text>
        <View style={styles.moods}>
          {MOODS.map((m, i) => {
            const v = (i + 1) as 1 | 2 | 3 | 4 | 5;
            return (
              <Pressable key={m} onPress={() => setMood(v)} style={[styles.mood, mood === v && { borderColor: colors.blue, backgroundColor: colors.blue + '1A' }]} accessibilityRole="radio" accessibilityState={{ selected: mood === v }} accessibilityLabel={`Kayfiyat ${v} / 5`}>
                <Text style={styles.moodText}>{m}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextInput value={text} onChangeText={setText} placeholder="Nimalar bo‘ldi, nimani o‘rgandingiz, nimaga minnatdorsiz…" placeholderTextColor={colors.textMuted} style={styles.input} multiline maxLength={5000} accessibilityLabel="Kundalik yozuvi" />
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title="Saqlash" icon="checkmark" onPress={save} />
      </Card>

      <SectionTitle>Kayfiyat (14 kun)</SectionTitle>
      <Card>
        <View style={styles.chart} accessible accessibilityLabel={`Oxirgi 14 kun kayfiyati: ${trend.map((t) => t.mood ?? '—').join(', ')}`}>
          {trend.map((t) => (
            <View key={t.date} style={styles.col}>
              <View style={[styles.bar, { height: t.mood ? t.mood * 16 : 3, backgroundColor: t.mood ? (t.mood >= 4 ? colors.green : t.mood >= 3 ? colors.amber : colors.red) : colors.border }]} />
            </View>
          ))}
        </View>
      </Card>

      <SectionTitle>Yozuvlar</SectionTitle>
      {journal.slice(0, 30).map((e) => (
        <Card key={e.id}>
          <View style={s.between}>
            <Text style={s.title}>
              {MOODS[e.mood - 1]} {formatShortDate(e.date)}
            </Text>
            <Pressable
              onPress={async () => {
                if (await confirmAction({ title: 'Yozuvni o‘chirish', message: 'Bu kundalik yozuvi o‘chiriladi.', confirmText: 'O‘chirish', destructive: true })) deleteJournal(e.id);
              }}
              style={styles.del}
              accessibilityRole="button"
              accessibilityLabel={`${formatShortDate(e.date)} yozuvini o‘chirish`}
            >
              <Text style={{ color: colors.red }}>✕</Text>
            </Pressable>
          </View>
          <Text style={s.text}>{e.text}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  moods: { flexDirection: 'row', justifyContent: 'space-between' },
  mood: { width: 52, height: 52, borderRadius: radius.full, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  moodText: { fontSize: textSize.title1 },
  input: { ...typography.body, color: colors.text, backgroundColor: colors.surfaceLight, borderRadius: radius.md, padding: spacing.md, minHeight: 110, textAlignVertical: 'top' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 4 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '80%', borderRadius: radius.xs },
  del: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -spacing.sm },
}));
